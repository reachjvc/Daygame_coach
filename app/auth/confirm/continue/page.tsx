import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthShell } from "@/components/AuthShell"
import { Button } from "@/components/ui/button"
import { CONFIRM_FORM_FIELDS, confirmTokenType, failurePath } from "@/src/shared/confirmLink"

// Carries a one-time token in its address: keep it out of what other sites are told. Not "no-referrer": that makes the browser send "Origin: null" with the form, which the route refuses.
export const metadata: Metadata = { title: "Continue", referrer: "same-origin", robots: { index: false } }

const WORDS = {
  email: { title: "Confirm your email", line: "One tap and your email is confirmed." },
  recovery: { title: "Set a new password", line: "One tap, then you choose your new password." },
} as const

/**
 * WHERE A TOKEN LINK FROM AN EMAIL LANDS (/auth/confirm sends it here).
 *
 * Opening this page checks nothing and uses nothing up. Some mail programs
 * open every link in a mail before the person sees it, and a link that checked
 * itself on a visit was spent by then. The check is the button: a plain form
 * posting to /auth/confirm, so it works with no script, in the phone app's
 * browser and in a mail app's. The same page opens in the app (the Android
 * App Link is /auth/confirm, which lands here).
 */
// The names are written out (not a Record) so the junk-URL sweep (tests/e2e/sweep/junk-params.spec.ts) can derive them. Keep them equal to CONFIRM_FORM_FIELDS.
export default async function ConfirmContinuePage({ searchParams }: { searchParams: Promise<{ token_hash?: string | string[]; type?: string | string[]; redirect_to?: string | string[]; next?: string | string[] }> }) {
  const params = await searchParams
  const field = (name: keyof typeof params) => (typeof params[name] === "string" ? (params[name] as string) : undefined)
  const type = confirmTokenType(field("type") ?? null)
  // Typed by hand or cut off: nothing to continue with. Say so where a failed link says it.
  if (!field("token_hash") || !type) redirect(failurePath(field("token_hash") ? "link_not_supported" : "missing_code", type === "recovery"))

  const words = WORDS[type === "recovery" ? "recovery" : "email"]
  return (
    <AuthShell title={words.title} description={words.line}>
      <form method="post" action="/auth/confirm" className="flex flex-col gap-4" data-testid="confirm-form">
        {CONFIRM_FORM_FIELDS.map((name) => {
          const value = field(name)
          return value === undefined ? null : <input key={name} type="hidden" name={name} value={value} />
        })}
        <Button type="submit" size="lg" className="w-full" data-testid="confirm-continue">
          Continue
        </Button>
      </form>
    </AuthShell>
  )
}
