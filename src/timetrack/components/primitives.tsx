"use client"

/**
 * Small presentational atoms shared by the time-tracking screens.
 * Styled with the project's theme tokens (card / border / primary / muted).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react"
import { createPortal } from "react-dom"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { NO_PROJECT_COLOR } from "../config"
import { IconCheck, IconClose, IconNext, IconPrev } from "../icons"
import { addDays, dateKey, formatDayHeader, formatDayWords } from "../timetrackFormatService"
import type { IsoDate } from "../types"

/**
 * Icon-only controls need a 44px target on phones; 32px is fine with a mouse.
 * Apply to every button whose content is just an icon.
 */
export const touchTarget = "flex size-11 shrink-0 items-center justify-center sm:size-8"

/** Menu/option rows: comfortable on a phone, compact on a pointer device */
export const touchRow = "min-h-11 sm:min-h-0 sm:py-1.5"

/**
 * A PLANNED ENTRY IS STRIPED (Q2): it has not happened, and is in no total
 * until it does (`isPlanned`). Grey diagonal stripes over whatever colour the
 * row or block already has, so it reads the same in the light and dark themes
 * and keeps its project colour in the calendar.
 */
export const plannedStripes = {
  backgroundImage: "repeating-linear-gradient(135deg, transparent 0 6px, rgba(127, 127, 127, 0.18) 6px 12px)",
}

// ---------------------------------------------------------------------------
// Popover / dropdown
// ---------------------------------------------------------------------------

/** how long after the finger lifts a browser may still send the tap's click */
const TAP_SETTLE_MS = 400

/**
 * ONLY THE LEFTOVER SECOND TAP OF A DOUBLE TAP IS EATEN (time-log fixes, y1-r6-01).
 *
 * The first tap on Done or Start closes the sheet and the second lands on whatever sits
 * at the same spot, often a row's round play button: a timer he never chose. For a moment
 * after a tap closes a sheet (or an Undo bar, via `arm`), a CLICK that lands within a thumb's
 * width of that tap is taken. A click anywhere else, or later, goes through, and so does a
 * press that is not a click yet (a held finger making a block): an earlier version put a
 * clear layer over the whole screen for 350 ms and ate those too.
 *
 * Give it the sheet's `open`, or call `arm()` from a button that goes away on its tap.
 * Call it once per screen. A click with no pointer (the keyboard's Enter) never arms it.
 */
const LEFTOVER_TAP_MS = 350
const LEFTOVER_TAP_REACH_PX = 40
/** the closing tap must be this fresh, or something else closed the sheet */
const CLOSING_TAP_MAX_AGE_MS = 500

export function useLeftoverTapGuard(open = false): { arm: () => void } {
  const lastTap = useRef<{ x: number; y: number; at: number } | null>(null)
  const armed = useRef<{ x: number; y: number; until: number } | null>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const now = performance.now()
      const spot = armed.current
      if (spot && now < spot.until && Math.hypot(event.clientX - spot.x, event.clientY - spot.y) <= LEFTOVER_TAP_REACH_PX) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
      // a click without a pointer (Enter on a button) has detail 0: nothing to aim a leftover tap at
      lastTap.current = event.detail > 0 ? { x: event.clientX, y: event.clientY, at: now } : null
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [])

  const arm = useCallback(() => {
    const now = performance.now()
    const tap = lastTap.current
    if (!tap || now - tap.at > CLOSING_TAP_MAX_AGE_MS) return
    armed.current = { x: tap.x, y: tap.y, until: now + LEFTOVER_TAP_MS }
  }, [])

  const was = useRef(open)
  // before the browser paints, or a second tap 60 ms after the first could still get through
  useLayoutEffect(() => {
    if (was.current && !open) arm()
    was.current = open
  }, [open, arm])

  return { arm }
}

/**
 * `extra` is for a panel that lives outside the wrapper in the DOM — a
 * portalled popover. Without it, clicking inside your own panel counts as a
 * click outside and closes it.
 *
 * POINTERDOWN, NOT MOUSEDOWN. iOS Safari only synthesises mouse events for
 * taps on elements it considers interactive — a link, a button, anything with
 * a click handler or `cursor: pointer`. Tapping the page background, a heading
 * or an entry's text is none of those, so `mousedown` never arrived and the
 * open menu simply stayed open. `pointerdown` is dispatched for every tap on
 * every engine, and fires at the same point in the sequence, so nothing else
 * about the behaviour changes.
 *
 * `when: "tapped"` waits until the tap is over. For a panel drawn in the page's flow (the
 * phone sheet's @ list) closing it moves everything below it. Closed as the finger went
 * down on the sheet's Start, or as it lifted, the button was no longer under the finger
 * when the browser made a click of the tap, and the click hit the dim area instead
 * (time-log fixes, y3-r6-01). So it closes on the click, or, where a touch browser sends
 * none (a tap on plain text), a moment after the finger lifts.
 */
export function useClickOutside<T extends HTMLElement>(
  onOutside: () => void,
  extra?: RefObject<HTMLElement | null>,
  when: "down" | "tapped" = "down",
) {
  const ref = useRef<T | null>(null)
  // kept in a ref so an inline callback does not re-register the listener
  const latest = useRef(onOutside)
  latest.current = onOutside
  useEffect(() => {
    const handler = (event: PointerEvent) => {
      const target = event.target as Node
      if (!ref.current) return
      if (ref.current.contains(target)) return
      if (extra?.current?.contains(target)) return
      latest.current()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") latest.current()
    }
    if (when === "tapped") {
      let later: ReturnType<typeof setTimeout> | undefined
      const lifted = (event: PointerEvent) => {
        clearTimeout(later)
        later = setTimeout(() => handler(event), TAP_SETTLE_MS)
      }
      const clicked = (event: MouseEvent) => {
        clearTimeout(later)
        handler(event as unknown as PointerEvent)
      }
      document.addEventListener("pointerup", lifted)
      document.addEventListener("click", clicked)
      document.addEventListener("keydown", escape)
      return () => {
        clearTimeout(later)
        document.removeEventListener("pointerup", lifted)
        document.removeEventListener("click", clicked)
        document.removeEventListener("keydown", escape)
      }
    }
    document.addEventListener("pointerdown", handler)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", handler)
      document.removeEventListener("keydown", escape)
    }
  }, [extra, when])
  return ref
}

/**
 * Popover panels are rendered into <body> and positioned with `fixed`, because
 * almost every card that holds a trigger clips its own overflow: the day card
 * in the entry list, the calendar grid, the report tables, the modal body, the
 * horizontal scrollers. An `absolute` panel inside one of those is cut off at
 * the card edge — which is what hid the tag list whenever the picker was opened
 * on a row near the bottom of its day.
 */
const PANEL_GAP = 4
const PANEL_MARGIN = 12
/** Less room than this below the trigger and the panel opens upwards instead */
const PANEL_MIN_SPACE = 160

/**
 * How much of the bottom of the screen is already spoken for.
 *
 * A phone shows a fixed navigation bar across the bottom. A panel measured only
 * against the window ran underneath it, and the last items — Delete, on the
 * entry menu — were drawn under the bar, so tapping one tapped the bar instead.
 * Nothing looked broken; the tap just went somewhere else.
 *
 * The shell publishes the height it occupies as a CSS variable, and every panel
 * measures against that instead of the raw window.
 */
function bottomInset(): number {
  if (typeof document === "undefined") return 0
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--panel-bottom-inset")
  const value = Number.parseFloat(raw)
  return Number.isFinite(value) ? value : 0
}

/**
 * The band of the screen a panel may actually occupy, in the coordinates
 * `getBoundingClientRect` speaks — which are the LAYOUT viewport's.
 *
 * Those two are not the same thing once the on-screen keyboard is up. On iOS
 * the layout viewport does not shrink at all: `clientHeight` still reports the
 * whole phone, so a panel placed "below the trigger, with room to spare" was
 * placed into space the keyboard was already covering. The visual viewport is
 * the part you can see, and it is the only thing that knows.
 *
 * The tracker's own bottom bar is subtracted as well, but only where it is
 * visible: when the keyboard covers it, its height is not space to reclaim
 * from twice.
 *
 * Horizontal is deliberately left on the layout viewport. The only thing that
 * moves it is a pinch-zoom, which would need `offsetLeft` handling in the
 * clamp below, and is not a case this was able to be tested against.
 */
export function usableBand(): { top: number; bottom: number } {
  const layoutBottom = document.documentElement.clientHeight
  const visual = typeof window === "undefined" ? null : window.visualViewport
  const top = visual ? visual.offsetTop : 0
  const visibleBottom = visual ? visual.offsetTop + visual.height : layoutBottom
  return { top, bottom: Math.min(visibleBottom, layoutBottom - bottomInset()) }
}

export type PanelPosition = {
  left: number
  top?: number
  bottom?: number
  maxHeight: number
  /** so a panel asked to match its trigger can be sized without measuring twice */
  anchorWidth: number
}

function samePosition(a: PanelPosition | null, b: PanelPosition) {
  return (
    !!a &&
    a.left === b.left &&
    a.top === b.top &&
    a.bottom === b.bottom &&
    a.maxHeight === b.maxHeight &&
    a.anchorWidth === b.anchorWidth
  )
}

/**
 * Viewport coordinates for a panel anchored under `anchorRef`, recomputed while
 * it is open so scrolling any ancestor keeps it attached to its trigger.
 * `null` until the panel has been measured once — pass `open` as false until
 * the panel is actually in the DOM, or there is nothing to measure against.
 */
export function usePanelPosition(
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  open: boolean,
  {
    align = "left",
    matchAnchorWidth = false,
    onDetached,
  }: {
    align?: "left" | "right"
    /** the panel is as wide as its trigger (a select), not its own content */
    matchAnchorWidth?: boolean
    /** the trigger has scrolled out of sight, so the panel is pointing at nothing */
    onDetached?: () => void
  } = {},
): PanelPosition | null {
  const [position, setPosition] = useState<PanelPosition | null>(null)
  const detachedRef = useRef(onDetached)
  detachedRef.current = onDetached

  const place = useCallback(() => {
    const anchor = anchorRef.current
    const panel = panelRef.current
    if (!anchor || !panel) return
    const rect = anchor.getBoundingClientRect()
    // clientWidth/Height, not innerWidth/Height: those include the scrollbar,
    // and a right-aligned panel would sit partly underneath it
    const viewportWidth = document.documentElement.clientWidth
    // the band that is on screen, not the window's: fixed chrome sits below it
    // and the on-screen keyboard sits below that
    const band = usableBand()

    const width = matchAnchorWidth ? rect.width : panel.getBoundingClientRect().width
    const wanted = align === "right" ? rect.right - width : rect.left
    const furthestLeft = Math.max(PANEL_MARGIN, viewportWidth - PANEL_MARGIN - width)
    const left = Math.min(Math.max(PANEL_MARGIN, wanted), furthestLeft)

    const below = band.bottom - rect.bottom - PANEL_GAP - PANEL_MARGIN
    const above = rect.top - band.top - PANEL_GAP - PANEL_MARGIN
    const base = { left, anchorWidth: rect.width }

    // Prefer below; flip up when below is too cramped. When neither side has
    // room — a short window, a trigger in the middle of it — the panel covers
    // the trigger rather than running off the screen, where nothing could
    // scroll it back: a `fixed` panel is outside every scroll container.
    const next: PanelPosition =
      below >= PANEL_MIN_SPACE
        ? { ...base, top: rect.bottom + PANEL_GAP, maxHeight: below }
        : above >= PANEL_MIN_SPACE
          ? {
              ...base,
              bottom: document.documentElement.clientHeight - rect.top + PANEL_GAP,
              maxHeight: above,
            }
          : {
              ...base,
              top: band.top + PANEL_MARGIN,
              maxHeight: Math.max(0, band.bottom - band.top - PANEL_MARGIN * 2),
            }
    setPosition((previous) => (samePosition(previous, next) ? previous : next))
  }, [align, anchorRef, matchAnchorWidth, panelRef])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    place()
    const reposition = () => place()
    window.addEventListener("resize", reposition)
    // capture: a scroll inside any ancestor moves the trigger too
    window.addEventListener("scroll", reposition, true)
    // The on-screen keyboard opening is neither of those on iOS: the layout
    // viewport never changes, so `resize` never fires. It is a visual-viewport
    // event, and the panel has to move rather than be left under the keyboard.
    window.visualViewport?.addEventListener("resize", reposition)
    window.visualViewport?.addEventListener("scroll", reposition)

    // A panel that has left its trigger behind points at nothing. Scrolled out
    // of the window, out of the modal body, out of a table's scroller — an
    // observer covers all three, because it clips against every ancestor;
    // hand-checking the viewport would only have caught the first.
    const anchor = anchorRef.current
    const watcher =
      typeof IntersectionObserver === "undefined" || !anchor
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => !entry.isIntersecting)) detachedRef.current?.()
            },
            { threshold: 0 },
          )
    if (anchor) watcher?.observe(anchor)

    return () => {
      window.removeEventListener("resize", reposition)
      window.removeEventListener("scroll", reposition, true)
      window.visualViewport?.removeEventListener("resize", reposition)
      window.visualViewport?.removeEventListener("scroll", reposition)
      watcher?.disconnect()
    }
  }, [anchorRef, open, place])

  return position
}

/**
 * Inline styles for a panel placed by usePanelPosition. Until it has been
 * measured it is transparent rather than `visibility: hidden` — a hidden
 * element refuses focus, and the browser applies a panel's `autoFocus` in the
 * same commit, so hiding it left every picker's search box unfocused. The
 * measurement runs in a layout effect, so this frame is never painted.
 */
export function panelStyle(position: PanelPosition | null, matchAnchorWidth = false) {
  return {
    left: position?.left ?? 0,
    top: position?.top,
    bottom: position?.bottom,
    maxHeight: position?.maxHeight,
    width: matchAnchorWidth ? position?.anchorWidth : undefined,
    opacity: position ? undefined : 0,
    pointerEvents: position ? undefined : ("none" as const),
  }
}

interface DropdownProps {
  trigger: (open: boolean) => ReactNode
  children: (close: () => void) => ReactNode
  align?: "left" | "right"
  width?: string
  className?: string
  panelClassName?: string
  openOnMount?: boolean
  onOpenChange?: (open: boolean) => void
  /** Panel is exactly as wide as its trigger — for a select, where `width` cannot say so */
  matchAnchorWidth?: boolean
  /** Required when the trigger is icon-only, so it has an accessible name */
  ariaLabel?: string
}

export function Dropdown({
  trigger,
  children,
  align = "left",
  width = "w-72",
  className,
  panelClassName,
  openOnMount = false,
  onOpenChange,
  matchAnchorWidth = false,
  ariaLabel,
}: DropdownProps) {
  const [open, setOpen] = useState(openOnMount)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  // `onOpenChange` must not run inside a setOpen updater: React invokes updaters
  // more than once, so the picker's reset would fire repeatedly and mid-render
  const openRef = useRef(open)
  openRef.current = open
  const close = useCallback(() => {
    if (!openRef.current) return
    setOpen(false)
    onOpenChange?.(false)
  }, [onOpenChange])
  const ref = useClickOutside<HTMLDivElement>(close, panelRef)
  // createPortal needs document, which does not exist during server rendering
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // `mounted`, not just `open`: with openOnMount the panel is not in the DOM on
  // the first render, and a measure that finds no panel would never be retried
  const position = usePanelPosition(ref, panelRef, open && mounted, {
    align,
    matchAnchorWidth,
    onDetached: close,
  })
  // the panel is no longer a descendant of the trigger, so the link a screen
  // reader would otherwise infer from nesting has to be stated
  const panelId = useId()

  // Tab order follows the DOM, and the panel now lives at the end of <body>,
  // so a keyboard user tabbing on from the trigger would sail straight past it.
  // Move focus in when it opens (unless an autoFocus field already took it) and
  // hand it back to the trigger when it closes.
  useEffect(() => {
    if (!open || !mounted) return
    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) {
      panel
        .querySelector<HTMLElement>(
          'input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        ?.focus()
    }
    return () => {
      // the panel left with the focus still inside it
      if (document.activeElement === document.body) triggerRef.current?.focus()
    }
  }, [open, mounted])

  const toggle = () => {
    const next = !open
    setOpen(next)
    onOpenChange?.(next)
  }

  const panel = () => (
    <div
      ref={panelRef}
      id={panelId}
      data-dropdown-panel=""
      style={panelStyle(position, matchAnchorWidth)}
      className={cn(
        // Clamp to the viewport so a fixed panel width cannot cause
        // horizontal scrolling on a phone
        "fixed z-[9650] max-w-[calc(100vw-1.5rem)] overflow-y-auto overflow-x-hidden overscroll-contain rounded-md border border-border bg-card shadow-xl",
        // `w-full` would mean the whole viewport once the panel is portalled
        matchAnchorWidth ? undefined : width,
        panelClassName,
      )}
    >
      {children(close)}
    </div>
  )

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? panelId : undefined}
        className="w-full text-left"
      >
        {trigger(open)}
      </button>
      {open && mounted && createPortal(panel(), document.body)}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------

const FOCUSABLE =
  'input:not([disabled]):not([type="hidden"]), button:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

/**
 * The controls Tab can reach inside `root`, in order. A control hidden by layout (the
 * other breakpoint's copy, a collapsed section) is skipped where the browser can say
 * so; `checkVisibility` is missing only where nothing is laid out at all.
 */
function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest("[hidden], [inert]") && (typeof el.checkVisibility !== "function" || el.checkVisibility()),
  )
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", escape)
    return () => document.removeEventListener("keydown", escape)
  }, [onClose])

  /**
   * A DIALOG KEEPS THE KEYBOARD: FOCUS GOES IN, STAYS IN, AND GOES BACK.
   *
   * This said `role="dialog" aria-modal="true"` and did none of what that promises. A
   * browser round with the entry sheet open pressed Tab 40 times and every press landed
   * on the list rows behind it (heavy-user audit of 2026-11-04, D12); closing it left
   * focus on nothing. Radix's Dialog in `components/ui` would trap focus, but it also
   * treats the pickers' panels — portalled to the end of `<body>`, outside the dialog —
   * as "outside", closes on a click in them and pulls focus back out of their search
   * boxes. So the four duties are done here, with those panels allowed:
   *
   *   open   focus the first control inside, unless something inside already has it
   *   Tab    wraps at the last control, Shift+Tab at the first
   *   stray  focus that lands behind the dialog is brought back in
   *   close  focus returns to whatever had it when the dialog opened
   *
   * WHO OPENED IT is read twice. The sheet opens from an item in an entry's ⋮ menu, and
   * that menu closes in the same render: its item is gone by the time any effect runs,
   * and the menu then hands focus back to its own ⋮ button — in an effect React runs
   * AFTER this one (measured: a microtask was still too early). So the opener is read on
   * the next task, once the menu has done that, and the element focused while this
   * first rendered stands in when something inside the dialog took focus itself
   * (an `autoFocus` field).
   */
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const [focusedAtRender] = useState(() => (typeof document === "undefined" ? null : document.activeElement))
  useEffect(() => {
    const dialog = dialogRef.current
    let opener: HTMLElement | null = null
    let open = true

    const keepInside = (event: FocusEvent) => {
      const target = event.target as Node | null
      if (!dialog || !target || dialog.contains(target)) return
      // a picker opened from inside the dialog lives at the end of <body>
      if (target instanceof Element && target.closest("[data-dropdown-panel]")) return
      // only the dialog on top keeps focus: a second one opened over this one has it
      const modals = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
      if (modals[modals.length - 1] !== dialog) return
      ;(focusableIn(dialog)[0] ?? dialog).focus()
    }

    const takeFocus = window.setTimeout(() => {
      if (!open || !dialog) return
      const outside = (el: Element | null): el is HTMLElement =>
        el instanceof HTMLElement && el !== document.body && el.isConnected && !dialog.contains(el)
      const active = document.activeElement
      opener = outside(active) ? active : outside(focusedAtRender) ? focusedAtRender : null
      if (!dialog.contains(active)) (focusableIn(dialog)[0] ?? dialog).focus()
      document.addEventListener("focusin", keepInside)
    }, 0)
    return () => {
      open = false
      window.clearTimeout(takeFocus)
      document.removeEventListener("focusin", keepInside)
      if (opener && opener.isConnected) opener.focus()
    }
  }, [focusedAtRender])

  const wrapTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // a field that took the Tab for itself (accepting a suggestion) keeps it
    if (event.key !== "Tab" || event.defaultPrevented || !dialogRef.current) return
    // a dialog opened inside this one wraps its own Tab
    if (event.target instanceof Element && event.target.closest('[role="dialog"]') !== dialogRef.current) return
    const controls = focusableIn(dialogRef.current)
    if (controls.length === 0) {
      event.preventDefault()
      return
    }
    const first = controls[0]
    const last = controls[controls.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === dialogRef.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    // a dialog to assistive tech, and to the tracker's shortcuts, which pause while one is open
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={wrapTab}
      className="fixed inset-0 z-[9600] flex items-stretch justify-center overflow-y-auto bg-black/60 outline-none sm:items-start sm:p-8"
    >
      <div
        className={cn(
          // Full-screen sheet on a phone, centred dialog on a pointer device
          "flex max-h-none w-full flex-col bg-card shadow-2xl sm:max-h-[85vh] sm:rounded-lg sm:border sm:border-border",
          wide ? "sm:max-w-4xl" : "sm:max-w-lg",
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={cn(touchTarget, "rounded text-muted-foreground hover:bg-secondary hover:text-foreground")}
          >
            <IconClose className="size-5 sm:size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer && (
          <div className="flex shrink-0 justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">{footer}</div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1", className)}>
      {/* block, so a narrow input still sits below its label rather than beside it */}
      <span className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

/**
 * A date with a day back and a day forward beside it, and the day named in words.
 *
 * "That was yesterday" was a trip through the browser's calendar, and the box
 * reads `21/10/2026`, which leaves you to work out whether that is yesterday.
 * The arrows make it one tap and the caption says which day it is.
 *
 * The arrows report through `onStep` at once. The box reports typing through
 * `onChange` and is finished on `onBlur`: a date box changes value on every
 * digit of the year, so whoever writes a record from it waits for the blur.
 */
export function DayPicker({
  value,
  onChange,
  onStep,
  onBlur,
  todayKey = dateKey(new Date()),
}: {
  value: IsoDate
  onChange: (day: IsoDate) => void
  onStep: (day: IsoDate) => void
  onBlur?: () => void
  todayKey?: IsoDate
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={() => onStep(addDays(value, -1))}
        aria-label="One day earlier"
        title="One day earlier"
        className={cn(touchTarget, "rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}
      >
        <IconPrev className="size-5 sm:size-4" />
      </button>
      {/*
        THE DAY IN WORDS, as the day headers write it ("Wed, 4 Nov"). The browser's
        own date control wrote "11/04/2026" on an American browser, beside
        "Yesterday" and 24-hour times (findability checks, 2026-11-05). The control
        still lies on top, unseen, so a click or tap opens the browser's picker and
        typing still works.
      */}
      <span className="relative inline-flex h-11 w-[150px] items-center justify-center rounded-md border border-input bg-transparent text-sm sm:h-8 sm:w-[140px]">
        {formatDayWords(value, todayKey)}
        <Input
          type="date"
          value={value}
          // "" is a half-typed date, not a date: see `dateKey`
          onChange={(event) => event.target.value && onChange(event.target.value)}
          onClick={(event) => {
            try {
              event.currentTarget.showPicker?.()
            } catch {
              // not every browser lets a click open it; the control is focused either way
            }
          }}
          onBlur={onBlur}
          aria-label="Date"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </span>
      <button
        type="button"
        onClick={() => onStep(addDays(value, 1))}
        aria-label="One day later"
        title="One day later"
        className={cn(touchTarget, "rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}
      >
        <IconNext className="size-5 sm:size-4" />
      </button>
      {/* Today or Yesterday beside it; any other day is already said in the box */}
      {formatDayHeader(value, todayKey) !== formatDayWords(value, todayKey) && (
        <span className="px-1 text-xs text-muted-foreground">{formatDayHeader(value, todayKey)}</span>
      )}
    </div>
  )
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  size = "default",
}: {
  value: T
  options: { id: T; label: string }[]
  onChange: (value: T) => void
  size?: "default" | "sm"
}) {
  /**
   * KEEP THE SELECTED OPTION ON SCREEN.
   *
   * This strip scrolls when its options do not fit — five Settings tabs do not
   * fit in 390px — and nothing brought the selected one back into view. So
   * tapping "Data" changed the page while the only marker of WHICH tab you are
   * on sat off the right edge, which is the one thing a tab strip is for.
   */
  const strip = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const active = strip.current?.querySelector<HTMLElement>("[data-active='true']")
    active?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [value])

  return (
    // max-w-full + overflow lets a long set of options scroll rather than
    // widening the page on a phone
    <div ref={strip} className="-mx-3 max-w-[calc(100%+1.5rem)] overflow-x-auto px-3 sm:mx-0 sm:max-w-full sm:px-0">
      <div className="inline-flex rounded-md border border-border bg-secondary/40 p-0.5">
        {options.map((option) => (
          <button
            key={String(option.id)}
            type="button"
            data-active={value === option.id}
            onClick={() => onChange(option.id)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded px-3 font-medium transition-colors",
              // 44px on a phone whichever size this is: a segmented control is
              // a row of small targets sitting right next to each other, which
              // is the easiest thing in a UI to mis-tap. Desktop keeps the
              // compact heights.
              size === "sm" ? "h-11 text-xs sm:h-7" : "h-11 text-sm sm:h-8",
              value === option.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-sm">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {/*
        * THE TARGET IS 44px; THE SWITCH STILL LOOKS LIKE A SWITCH.
        *
        * The button used to BE the track — 44 wide but 24 tall, so every toggle
        * in Settings was a control you had to aim at vertically. Making the
        * track 44px tall would just be a fat pill, so the button is the target
        * and the track is drawn inside it.
        */}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="flex size-11 shrink-0 items-center justify-center sm:mt-0.5 sm:h-5 sm:w-9"
      >
        <span
          className={cn(
            "relative block h-6 w-11 rounded-full transition-colors sm:h-5 sm:w-9",
            checked ? "bg-primary" : "bg-border",
          )}
        >
          {/*
            * `left-0.5` is load-bearing. Without an explicit `left`, an absolutely
            * positioned box sits at its STATIC position — and a <button> inherits
            * `text-align: center` from the user-agent sheet, which puts that
            * static position at the centre of the track. The offsets here were
            * written for a static position of zero, so the knob rendered 22px
            * out: hanging off the right edge when on, and sitting at the right
            * when OFF, which reads as on. Pinning `left` removes the dependence.
            */}
          <span
            className={cn(
              "absolute left-0.5 top-0.5 size-5 rounded-full bg-background transition-transform sm:size-4",
              checked ? "translate-x-[20px] sm:translate-x-[16px]" : "translate-x-0",
            )}
          />
        </span>
      </button>
    </div>
  )
}

export function CheckOption({
  label,
  checked,
  onClick,
  color,
  meta,
  checkbox,
}: {
  label: string
  checked: boolean
  onClick: () => void
  color?: string | null
  meta?: string
  /** said as a checkbox, ticked or not (the tag picker's rows, as in Toggl Track) */
  checkbox?: boolean
}) {
  return (
    <button
      type="button"
      role={checkbox ? "checkbox" : undefined}
      aria-checked={checkbox ? checked : undefined}
      onClick={onClick}
      className={cn("flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-secondary/60", touchRow)}
    >
      <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", checked ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
        {checked && <IconCheck className="size-3" />}
      </span>
      {color !== undefined && <ColorDot color={color} />}
      <span className="flex-1 truncate">{label}</span>
      {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Visual bits
// ---------------------------------------------------------------------------

export function ColorDot({ color, size = 8 }: { color?: string | null; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{ backgroundColor: color ?? NO_PROJECT_COLOR, width: size, height: size }}
    />
  )
}

export function ProgressBar({
  value,
  max,
  color,
  height = 6,
}: {
  value: number
  max: number
  color?: string
  height?: number
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const over = max > 0 && value > max
  return (
    <div className="w-full overflow-hidden rounded-full bg-secondary" style={{ height }}>
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, backgroundColor: over ? "var(--destructive)" : color ?? "var(--primary)" }}
      />
    </div>
  )
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-center">
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-md text-xs text-muted-foreground">{hint}</p>}
      {action}
    </div>
  )
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string
  description?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-card", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-4 py-3 sm:gap-3">
          <div className="min-w-0 flex-1">
            {title && <h3 className="text-sm font-semibold">{title}</h3>}
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function StatTile({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string
  value: string
  sub?: string
  tone?: "default" | "positive" | "negative"
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2.5 sm:px-4 sm:py-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">{label}</p>
      <p
        className={cn(
          "mt-1 text-lg font-semibold tabular-nums sm:text-xl",
          tone === "positive" && "text-[#2da608]",
          tone === "negative" && "text-destructive",
        )}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Charts (inline SVG — no external chart dependency)
// ---------------------------------------------------------------------------

export interface BarDatum {
  key: string
  label: string
  total: number
  segments: { key: string; label: string; color: string | null; value: number }[]
}

export function StackedBarChart({
  data,
  formatValue,
  height = 180,
}: {
  data: BarDatum[]
  formatValue: (value: number) => string
  height?: number
}) {
  const max = Math.max(1, ...data.map((d) => d.total))
  const [hover, setHover] = useState<string | null>(null)

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex min-w-full items-end gap-1" style={{ height }}>
        {data.map((datum) => {
          // Reserve room for the value label above and the period label below
          const barHeight = (datum.total / max) * (height - 48)
          const segments = datum.segments.length > 0 ? datum.segments : [{ key: "all", label: datum.label, color: null, value: datum.total }]
          return (
            <div
              key={datum.key}
              className="group flex min-w-[18px] flex-1 flex-col items-center justify-end gap-1"
              onMouseEnter={() => setHover(datum.key)}
              onMouseLeave={() => setHover(null)}
            >
              <span className={cn("text-[10px] tabular-nums text-muted-foreground", datum.total === 0 && "opacity-0")}>
                {formatValue(datum.total)}
              </span>
              <div className="relative flex w-full flex-col justify-end" style={{ height: barHeight }}>
                {segments.map((segment) => (
                  <div
                    key={segment.key}
                    title={`${segment.label}: ${formatValue(segment.value)}`}
                    style={{
                      height: `${datum.total > 0 ? (segment.value / datum.total) * 100 : 0}%`,
                      backgroundColor: segment.color ?? "var(--primary)",
                      opacity: hover && hover !== datum.key ? 0.6 : 1,
                    }}
                    className="w-full first:rounded-t"
                  />
                ))}
                {datum.total === 0 && <div className="h-[2px] w-full rounded bg-border" />}
              </div>
              <span className="w-full truncate text-center text-[10px] text-muted-foreground">{datum.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function DonutChart({
  slices,
  formatValue,
  size = 180,
  hideTotal = false,
  onPick,
}: {
  slices: { key: string; label: string; color: string | null; value: number }[]
  formatValue: (value: number) => string
  size?: number
  /** the phone's short report says the total once, above (Plans/time-log-phone.md 6.2) */
  hideTotal?: boolean
  /** a row tapped: the phone opens Detailed on it (6.2) */
  onPick?: (key: string) => void
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const radius = size / 2 - 10
  const circumference = 2 * Math.PI * radius
  let offset = 0

  if (total === 0) {
    return <p className="py-8 text-center text-xs text-muted-foreground">Nothing tracked in this range</p>
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:flex-wrap sm:gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="max-w-full shrink-0">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {slices.map((slice) => {
            const fraction = slice.value / total
            const dash = fraction * circumference
            const element = (
              <circle
                key={slice.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color ?? "var(--primary)"}
                strokeWidth={16}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            )
            offset += dash
            return element
          })}
        </g>
        {!hideTotal && (
          <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-sm font-semibold">
            {formatValue(total)}
          </text>
        )}
      </svg>
      <ul className="w-full flex-1 space-y-1 sm:min-w-[160px]">
        {/* every one: the list stopped at eight with no line for the rest, and for a month of 41 projects covered 35% of the time (heavy-history audit, Phase 8) */}
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-2 text-xs">
            {onPick ? (
              <button type="button" onClick={() => onPick(slice.key)} className="flex min-h-11 w-full items-center gap-2 text-left">
                <ColorDot color={slice.color} />
                <span className="flex-1 truncate">{slice.label}</span>
                <span className="tabular-nums text-muted-foreground">{formatValue(slice.value)}</span>
                <span className="w-10 text-right tabular-nums text-muted-foreground">{Math.round((slice.value / total) * 100)}%</span>
                <span aria-hidden className="text-muted-foreground">›</span>
              </button>
            ) : (
              <>
                <ColorDot color={slice.color} />
                <span className="flex-1 truncate">{slice.label}</span>
                <span className="tabular-nums text-muted-foreground">{formatValue(slice.value)}</span>
                <span className="w-10 text-right tabular-nums text-muted-foreground">
                  {Math.round((slice.value / total) * 100)}%
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Cumulative line chart with a dashed forecast tail (project dashboard) */
export function BurnUpChart({
  actual,
  forecast,
  target,
  formatValue,
  height = 200,
}: {
  actual: { date: string; seconds: number }[]
  forecast: { date: string; seconds: number }[]
  target: number | null
  formatValue: (value: number) => string
  height?: number
}) {
  // Measure the container so the SVG draws in real pixels — a stretched viewBox
  // would scale the axis labels along with the geometry
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    const element = containerRef.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width ?? 0
      if (measured > 0) setWidth(measured)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const points = [...actual, ...forecast]
  if (points.length === 0) return <p className="py-8 text-center text-xs text-muted-foreground">Nothing tracked yet</p>

  const max = Math.max(target ?? 0, ...points.map((p) => p.seconds), 1)
  const xStep = points.length > 1 ? width / (points.length - 1) : width
  const toY = (value: number) => height - 24 - (value / max) * (height - 40)
  const path = (list: { seconds: number }[], startIndex: number) =>
    list.map((p, i) => `${i === 0 ? "M" : "L"} ${(startIndex + i) * xStep} ${toY(p.seconds)}`).join(" ")

  const targetY = target ? toY(target) : null

  return (
    <div ref={containerRef} className="w-full">
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Burn-up chart">
      {targetY !== null && (
        <>
          <line x1={0} x2={width} y1={targetY} y2={targetY} stroke="var(--destructive)" strokeWidth={1} strokeDasharray="4 4" />
          <text x={4} y={targetY - 4} className="fill-muted-foreground text-[10px]">
            estimate {formatValue(target!)}
          </text>
        </>
      )}
      <path d={path(actual, 0)} fill="none" stroke="var(--primary)" strokeWidth={2} />
      {forecast.length > 0 && actual.length > 0 && (
        <path
          d={`M ${(actual.length - 1) * xStep} ${toY(actual.at(-1)!.seconds)} ${forecast
            .map((p, i) => `L ${(actual.length + i) * xStep} ${toY(p.seconds)}`)
            .join(" ")}`}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2}
          strokeDasharray="5 4"
          opacity={0.6}
        />
      )}
      <line x1={0} x2={width} y1={height - 24} y2={height - 24} stroke="var(--border)" strokeWidth={1} />
      <text x={0} y={height - 8} className="fill-muted-foreground text-[10px]">
        {points[0]?.date}
      </text>
      <text x={width} y={height - 8} textAnchor="end" className="fill-muted-foreground text-[10px]">
        {points.at(-1)?.date}
      </text>
    </svg>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export function ConfirmButton({
  label,
  confirmLabel = "Confirm",
  onConfirm,
  variant = "ghost",
  size = "sm",
  children,
  ariaLabel,
}: {
  label?: string
  confirmLabel?: string
  onConfirm: () => void
  variant?: "ghost" | "outline" | "destructive"
  size?: "sm" | "icon-sm"
  children?: ReactNode
  /**
   * Required when the button is only an icon, so a screen reader can say what it
   * deletes ("Delete project Website"). Once armed it reads its `confirmLabel`.
   */
  ariaLabel?: string
}) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(timer)
  }, [armed])

  return (
    <Button
      variant={armed ? "destructive" : variant}
      size={size}
      aria-label={armed ? undefined : ariaLabel}
      onClick={() => {
        if (armed) {
          onConfirm()
          setArmed(false)
        } else {
          setArmed(true)
        }
      }}
    >
      {armed ? confirmLabel : children ?? label}
    </Button>
  )
}

