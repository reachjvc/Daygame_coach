"use client"

import { SITE_WORDING } from "@/src/shared/consentWordings"

/**
 * THE BOX A PERSON TICKS TO LET THE SITE KEEP WHAT THEY ENTER
 * (Plans/save-with-consent.md). Starts empty, every time: a ticked-for-you box
 * is no yes under EU law. The words are SITE_WORDING, exactly; the database
 * keeps the same words under its id. Used by the sign-up page and the one-time
 * ask for accounts made before the box existed.
 */
export function ConsentTick({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed" data-testid="consent-tick">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-primary"
        data-testid="consent-tick-input"
      />
      <span>{SITE_WORDING.text}</span>
    </label>
  )
}
