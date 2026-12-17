"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConsentTick } from "@/components/ConsentTick"
import { LogOutButton } from "@/components/LogOutButton"
import { Button } from "@/components/ui/button"
import { SITE_WORDING } from "@/src/shared/consentWordings"

/**
 * The one-time ask (ConsentGate.tsx): the box from the sign-up page, and a way
 * out for someone who does not want to say yes.
 */
export function ConsentAsk() {
  const router = useRouter()
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function go() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wording: SITE_WORDING.id }),
      })
      if (!res.ok) throw new Error(String(res.status))
      router.refresh()
    } catch {
      setError("Could not save your choice. Try again.")
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center gap-5 px-4 py-10" data-testid="consent-ask">
      <h1 className="text-2xl font-semibold leading-tight">One thing before you go on</h1>
      <p className="text-muted-foreground leading-relaxed">
        The tools here keep what you enter in your account. We ask before we do. Tick the box to carry on.
      </p>
      <ConsentTick checked={agreed} onChange={setAgreed} />
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button className="w-full" disabled={!agreed || busy} onClick={go} data-testid="consent-ask-continue">
        {busy ? "Saving…" : "Continue"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Rather not?{" "}
        <LogOutButton>
          {({ onClick, busy: leaving }) => (
            <button type="button" onClick={onClick} disabled={leaving} className="min-h-11 underline underline-offset-4">
              Log out
            </button>
          )}
        </LogOutButton>
        {" "}and email us to delete your account.
      </p>
    </main>
  )
}
