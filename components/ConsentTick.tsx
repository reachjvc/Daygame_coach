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
      {/* The box looks 20px, but the part a thumb can hit is 44px (the site's tap rule): the real checkbox fills the
          44px square, invisible, and the drawn box sits in its middle. */}
      <span className="relative -m-3 flex size-11 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer absolute inset-0 m-0 size-11 cursor-pointer appearance-none rounded-lg"
          data-testid="consent-tick-input"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none flex size-5 items-center justify-center rounded border-2 border-muted-foreground text-primary-foreground peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-checked:[&>svg]:block"
        >
          <svg viewBox="0 0 24 24" className="hidden size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
      <span>{SITE_WORDING.text}</span>
    </label>
  )
}
