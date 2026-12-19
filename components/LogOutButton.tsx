"use client"

/**
 * LOG OUT, WITHOUT SILENTLY LOSING WHAT HAS NOT BEEN SAVED.
 *
 * Log Out removes everything the time tracker kept in this browser
 * (`forgetOfflineCopies`), which is right for a browser the next person may
 * use — and was a silent loss for a change made in a basement with no signal:
 * a Stop that had not reached the account yet was simply gone. So when
 * something is still waiting, Log Out first tries to send it, the way the
 * tracker would, for a few seconds at most. What still could not go is named,
 * and only "Log out anyway" throws it away. "Stay signed in" keeps everything.
 *
 * The audit's answers waiting for signal are counted and sent the same way
 * (`sendWaitingAudit`): they were wiped with no word (alpha test fast-audit-01).
 * So are its deletes: one still inside its Undo time is sent (he is leaving,
 * and the dialog says so), and one the server refused is named like a refused
 * answer (review of 81f325e9).
 *
 * The header and the phone's More sheet each draw their own button; this owns
 * what pressing it does.
 */

import { useCallback, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { createPortal } from "react-dom"

import { signOut } from "@/src/db/signOutRequest"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { unsentAuditChanges, unsentAuditDeletes } from "@/src/audit/auditQueue"
import { forgetSessionInThisBrowser } from "@/src/db/authCookies"
import { forgetThisDevice } from "@/src/notifications/pushClient"
import { clearTimerNotice } from "@/src/native/clearTimerNotice"
import { sendWaitingAudit, type AuditSendOutcome } from "@/src/audit/sendWaitingAudit"
import { flushPlanPage, unsentPlanChanges } from "@/src/goals/planFlush"
import { forgetOfflineCopies } from "@/src/shared/offlineCopies"
import { SendTrackerChanges } from "@/src/timetrack/components/SendTrackerChanges"
import { sendTrackerChangesNow, unsentTrackerChanges, unsentTrackerWords } from "@/src/timetrack/hooks/useTimetrackSync"

/** How long Log Out waits for waiting changes to go before it asks */
export const SEND_BEFORE_LOG_OUT_MS = 5_000
const LOOK_EVERY_MS = 250

type Phase =
  | { kind: "idle" }
  | { kind: "sending" }
  | {
      kind: "asking"
      left: number
      refused: AuditSendOutcome["refused"]
      notDeleted: AuditSendOutcome["notDeleted"]
      undoSent: number
      /** Deletes not sent yet: named, since logging out keeps those answers (alpha p9-deletes-04) */
      deletes: ReturnType<typeof unsentAuditDeletes>
      /** The tracker's waiting changes by name: a lost Stop leaves the timer running on the account */
      named: string[]
    }
  | { kind: "leaving" }
  /** Signed out here; the front page may not load (no signal), so this page says so itself */
  | { kind: "left" }

const clock = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function LogOutButton({ children }: { children: (press: { onClick: () => void; busy: boolean }) => ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" })
  /** No tracker is mounted in this tab, so a sender of its own is */
  const [ownSender, setOwnSender] = useState(false)
  const stranger = useRef(false)
  /** The audit queue here is another account's (409): not the person's who is logging out */
  const auditStranger = useRef(false)
  const auditSending = useRef(false)
  /** Audit answers the account refused for good, with its reason: named, and dropped only by "Log out anyway" */
  const auditRefused = useRef<AuditSendOutcome["refused"]>([])
  /** Audit deletes the account refused: named the same way */
  const auditNotDeleted = useRef<AuditSendOutcome["notDeleted"]>([])
  /** Deletes sent while still inside their Undo time */
  const auditUndoSent = useRef(0)
  const auditFinal = useRef(false)
  const [, startTransition] = useTransition()

  /**
   * LOGGING OUT ENDS THE SESSION ON THIS PHONE, SIGNAL OR NOT (alpha test
   * p9-offline-01). It wiped the copies first and then asked the server, so
   * with no signal the ask failed, a crash page said everything was safe, and
   * the phone was still signed in when signal came back. Now: what needs the
   * session goes first (its push address, the server's sign-out, a few seconds
   * at most), then the session's cookies leave this browser whatever the
   * network did, and only then is anything wiped.
   */
  const leave = useCallback(() => {
    setOwnSender(false)
    setPhase({ kind: "leaving" })
    startTransition(async () => {
      // The plan page holds edits for a few seconds before sending. Sign-out
      // comes next and a send after it is refused, so it goes first.
      await Promise.race([flushPlanPage(), new Promise((done) => setTimeout(done, SEND_BEFORE_LOG_OUT_MS))])
      await forgetThisDevice()
      await Promise.race([signOut().catch(() => null), new Promise((done) => setTimeout(done, SEND_BEFORE_LOG_OUT_MS))])
      // The phone app's lock-screen timer is this person's: it must not outlive the session. After sign-out, so
      // the signed-in page's own 15 s check cannot put it back up while sign-out waits.
      await clearTimerNotice()
      forgetSessionInThisBrowser()
      await forgetOfflineCopies({ deviceForgotten: true })
      window.location.replace("/")
      // With no signal the front page cannot load, and Safari keeps this page
      // drawn, his day included (alpha p10-deletes-03): it is covered and says so.
      setPhase({ kind: "left" })
    })
  }, [])

  const onStranger = useCallback(() => {
    // the copy here is another account's: nothing of the person logging out is waiting
    stranger.current = true
  }, [])

  /** One audit send at a time; tried again while Log Out waits, as signal may return */
  const sendAudit = useCallback(() => {
    // Everything left was refused for good: sending it again changes nothing.
    if (auditSending.current || auditStranger.current || auditFinal.current || unsentAuditChanges() === 0) return
    auditSending.current = true
    void sendWaitingAudit()
      .then((result) => {
        if (result.status === "stranger") auditStranger.current = true
        auditRefused.current = result.refused
        auditNotDeleted.current = result.notDeleted
        auditUndoSent.current += result.undoSent
        if (result.status === "refused") auditFinal.current = true
      })
      .catch(() => {})
      .finally(() => {
        auditSending.current = false
      })
  }, [])

  const unsent = useCallback(
    () => (stranger.current ? 0 : unsentTrackerChanges()) + (auditStranger.current ? 0 : unsentAuditChanges()) + unsentPlanChanges(),
    [],
  )

  const onClick = useCallback(() => {
    if (phase.kind !== "idle") return
    stranger.current = false
    auditStranger.current = false
    auditRefused.current = []
    auditNotDeleted.current = []
    auditUndoSent.current = 0
    auditFinal.current = false
    // Ask the open plan page to send what it holds; the loop below waits for it.
    void flushPlanPage()
    if (unsent() === 0) {
      leave()
      return
    }
    setPhase({ kind: "sending" })
    if (unsentTrackerChanges() > 0 && !sendTrackerChangesNow()) setOwnSender(true)
    sendAudit()
    const started = Date.now()
    const look = () => {
      const left = unsent()
      if (left === 0) {
        setOwnSender(false)
        leave()
        return
      }
      const refused = auditFinal.current ? auditRefused.current : []
      const notDeleted = auditFinal.current ? auditNotDeleted.current : []
      const named = refused.length + notDeleted.length
      // Nothing left that waiting could send: ask now rather than wait out the seconds.
      if (Date.now() - started >= SEND_BEFORE_LOG_OUT_MS || (named > 0 && left <= named)) {
        const deletes = auditStranger.current ? [] : unsentAuditDeletes()
        const named = stranger.current ? [] : unsentTrackerWords()
        setPhase({ kind: "asking", left, refused, notDeleted, undoSent: auditUndoSent.current, deletes, named })
        return
      }
      sendAudit()
      setTimeout(look, LOOK_EVERY_MS)
    }
    setTimeout(look, LOOK_EVERY_MS)
  }, [phase.kind, leave, sendAudit, unsent])

  const stay = useCallback(() => {
    setOwnSender(false)
    setPhase({ kind: "idle" })
  }, [])

  /**
   * THE PAGE UNDER IT IS GONE FOR EVERYONE, NOT ONLY THE EYE (alpha
   * p10-retest-04). The panel covered the page, but Tab went from its button
   * into the page (the account's email, his day's buttons) and a screen
   * reader read them out. Everything else in the body is made inert, hidden
   * from screen readers and not drawn; the way out takes the focus.
   */
  const panelRef = useRef<HTMLDivElement>(null)
  const signedOut = phase.kind === "left"
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!signedOut || !panel) return
    const covered: HTMLElement[] = []
    for (const el of Array.from(document.body.children)) {
      if (el === panel || !(el instanceof HTMLElement)) continue
      el.setAttribute("inert", "")
      el.setAttribute("aria-hidden", "true")
      el.style.setProperty("display", "none", "important")
      covered.push(el)
    }
    panel.querySelector("button")?.focus()
    return () => {
      for (const el of covered) {
        el.removeAttribute("inert")
        el.removeAttribute("aria-hidden")
        el.style.removeProperty("display")
      }
    }
  }, [signedOut])

  const refused = phase.kind === "asking" ? phase.refused : []
  const notDeleted = phase.kind === "asking" ? phase.notDeleted : []
  const undoSent = phase.kind === "asking" ? phase.undoSent : 0
  const deletes = phase.kind === "asking" ? phase.deletes : []
  const named = phase.kind === "asking" ? phase.named : []
  const left = phase.kind === "asking" ? Math.max(0, phase.left - refused.length - notDeleted.length - deletes.length) : 0
  // a delete left behind loses nothing: the answer stays
  const lost = left + refused.length
  return (
    <>
      {children({ onClick, busy: phase.kind === "sending" || phase.kind === "leaving" || phase.kind === "left" })}
      {phase.kind === "left" &&
        createPortal(
          <div
            ref={panelRef}
            role="status"
            data-testid="log-out-signed-out"
            className="fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-3 bg-background p-6 text-center"
          >
            <p className="text-lg font-semibold">Signed out on this device</p>
            {/* a full page load, not an app move: this page holds nothing of the session now */}
            <button type="button" onClick={() => window.location.replace("/")} className="min-h-11 text-sm underline">
              Go to the front page
            </button>
          </div>,
          document.body,
        )}
      {ownSender && <SendTrackerChanges onStranger={onStranger} />}
      <Dialog open={phase.kind === "asking"} onOpenChange={(open) => !open && stay()}>
        <DialogContent className="sm:max-w-md" data-testid="log-out-unsent">
          <DialogTitle>Not saved to your account yet</DialogTitle>
          <DialogDescription>
            {left > 0 && (
              <>
                {left === 1 ? "1 change hasn't" : `${left} changes haven't`} reached your account yet, probably because there is
                no signal.{" "}
              </>
            )}
            {refused.length > 0 && (
              <>
                {refused.length === 1 ? "1 audit answer can't be saved:" : `${refused.length} audit answers can't be saved:`}
              </>
            )}
            {notDeleted.length > 0 && (
              <>
                {" "}
                {notDeleted.length === 1 ? "1 audit answer can't be deleted:" : `${notDeleted.length} audit answers can't be deleted:`}
              </>
            )}
            {undoSent > 0 && (
              <>
                {" "}
                {undoSent === 1 ? "1 delete you could still undo was sent," : `${undoSent} deletes you could still undo were sent,`} as you are
                logging out.
              </>
            )}
          </DialogDescription>
          {named.length > 0 && (
            <ul className="space-y-0.5 text-sm" data-testid="log-out-unsent-named">
              {named.map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          )}
          {refused.length > 0 && (
            <ul className="space-y-0.5 text-sm" data-testid="log-out-not-kept">
              {refused.map(({ answer, reason, stored }) => (
                <li key={answer.id} data-testid="log-out-not-kept-item">
                  {clock(answer.slotAt)} · {answer.activity}: {reason}.
                  {/* both answers, so he knows what he would lose (alpha slow-pass-06); the audit page offers Keep that one / Use mine */}
                  {stored !== undefined && (
                    <span className="block text-muted-foreground">
                      Yours: E {answer.energy} · G {answer.growth}.{" "}
                      {stored ? `On the other device: ${stored.activity} · E ${stored.energy} · G ${stored.growth}.` : "Deleted on the other device."} Stay
                      signed in to choose on the audit page.
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {notDeleted.length > 0 && (
            <ul className="space-y-0.5 text-sm" data-testid="log-out-not-deleted">
              {notDeleted.map(({ id, slotAt, activity, reason, stored }) => (
                <li key={id} data-testid="log-out-not-deleted-item">
                  {slotAt ? `${clock(slotAt)} · ` : ""}
                  {activity ? `Delete ${activity}` : "A delete"}: {reason}.
                  {stored && (
                    <span className="block text-muted-foreground">
                      Now on the other device: {stored.activity} · E {stored.energy} · G {stored.growth}. Stay signed in to choose on the audit page.
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {deletes.length > 0 && (
            <ul className="space-y-0.5 text-sm" data-testid="log-out-delete-waiting">
              {deletes.map(({ id, slotAt, activity }) => (
                <li key={id} data-testid="log-out-delete-waiting-item">
                  {slotAt ? `${clock(slotAt)} · ` : ""}
                  {activity ?? "An answer"}: delete not sent; logging out keeps this answer.
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-foreground">{lost > 0 ? `Log out anyway and lose ${lost === 1 ? "it" : "them"}?` : "Log out anyway?"}</p>
          <DialogFooter>
            <Button variant="outline" onClick={stay} data-testid="log-out-stay">
              Stay signed in
            </Button>
            <Button variant="destructive" onClick={leave} data-testid="log-out-anyway">
              Log out anyway
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
