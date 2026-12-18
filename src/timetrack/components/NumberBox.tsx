"use client"

import { useState } from "react"

import { Input } from "@/components/ui/input"
import { clampSetting } from "../timetrackFormatService"

/**
 * A NUMBER BOX THAT LETS YOU CLEAR IT.
 *
 * The settings boxes wrote a clamped number on every keystroke, so the moment the box was empty it
 * refilled with its smallest value: typing 45 over an old number gave 145, 15 gave 115, 18 gave 018
 * (Time Log fixes, v3-r3-03). Here the text is held while typing and the number is written when it
 * is inside the range; leaving the box (or Enter) pulls anything else into the range, or puts the
 * old number back when the box is empty. The allowed range is written under the box.
 */
export function NumberBox({
  value,
  min,
  max,
  onCommit,
  className,
  ariaLabel,
  showRange = true,
}: {
  value: number
  min: number
  max: number
  onCommit: (value: number) => void
  className?: string
  ariaLabel?: string
  showRange?: boolean
}) {
  // what is typed, while the box is being edited; null when it just shows the saved number
  const [draft, setDraft] = useState<string | null>(null)

  const settle = () => {
    if (draft === null) return
    if (draft.trim() !== "") onCommit(clampSetting(draft, min, max, value))
    setDraft(null)
  }

  return (
    <>
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        aria-label={ariaLabel}
        className={className}
        value={draft ?? String(value)}
        onChange={(event) => {
          const text = event.target.value
          setDraft(text)
          // a number already inside the range is saved at once; an empty or half-typed one waits
          const typed = Number(text)
          if (text.trim() !== "" && Number.isInteger(typed) && typed >= min && typed <= max) onCommit(typed)
        }}
        onBlur={settle}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
      />
      {showRange && (
        <span className="block text-xs text-muted-foreground" data-testid="tt-number-range">
          {min} to {max}
        </span>
      )}
    </>
  )
}
