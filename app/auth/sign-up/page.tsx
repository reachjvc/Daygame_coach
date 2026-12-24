"use client"

import type React from "react"

import { createBrowserSupabaseClient } from "@/src/db"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/PasswordInput"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { checkPassword, isWeakPasswordError } from "@/src/shared/passwordRules"
import { isAlreadyRegistered, mailExistingAccount } from "@/src/shared/existingAccount"
import { AGE_LINE, SITE_WORDING } from "@/src/shared/consentWordings"
import { AuthShell } from "@/components/AuthShell"
import { ConsentTick } from "@/components/ConsentTick"

export default function SignUpPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  // Starts empty: the person ticks it themselves (Plans/save-with-consent.md).
  const [agreed, setAgreed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agreed) return
    const supabase = createBrowserSupabaseClient()
    setIsLoading(true)
    setError(null)

    // Same rules the server enforces, checked here so the user is not told
    // after a round-trip. src/shared/passwordRules.ts owns the wording.
    const weak = checkPassword(password)
    if (weak) {
      setError(weak)
      setIsLoading(false)
      return
    }

    // Must land on /auth/confirm: the link carries a one-time code that has
    // to be exchanged for a session before any protected page will load.
    const confirmUrl = `${window.location.origin}/auth/confirm?next=/redirect`
    const checkEmail = () => router.push(`/auth/sign-up-success?email=${encodeURIComponent(email)}`)

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: confirmUrl,
          data: {
            /**
             * THE ZONE THE BROWSER ALREADY KNOWS, sent once at signup.
             *
             * Without it every new account starts on UTC and stays there until
             * somebody finds Settings — so a session logged at half eleven at
             * night in Copenhagen is filed as tomorrow's, and the week strip
             * shows a day that has not happened yet.
             *
             * `handle_new_user` checks it against the database's own list of
             * zones before storing it, because this value is whatever the
             * client sent.
             */
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            /**
             * THE TICKED BOX. `handle_new_user` records a yes to these exact
             * words (consent_wordings) for the new account; an unknown id is
             * ignored, and the account is asked again on its first page.
             */
            consent: SITE_WORDING.id,
          },
        },
      })
      if (error) throw error
      // A known email comes back as a stand-in user with no identities: the
      // owner gets an email instead of a message here (src/shared/existingAccount.ts).
      if (data.user && (data.user.identities ?? []).length === 0) await mailExistingAccount(supabase, email, confirmUrl)
      checkEmail()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "An error occurred"
      if (isWeakPasswordError(message)) {
        // Never show Supabase's version of this: it prints the alphabet.
        setError(checkPassword(password) ?? "Choose a longer password with a capital letter and a number.")
        return
      }
      if (isAlreadyRegistered(message)) {
        // The same screen a new address gets; the email says the rest.
        await mailExistingAccount(supabase, email, confirmUrl)
        checkEmail()
        return
      }
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      description="Just your email and a password."
      tagline
      switcher={{ current: "sign-up" }}
    >
      <form onSubmit={handleSignUp} data-testid="signup-form">
        <div className="flex flex-col gap-5 [@media(max-height:820px)]:gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              data-testid="signup-email-input"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              testId="signup-password-input"
            />
            {password.length > 0 && checkPassword(password) && (
              <p
                className="text-sm text-muted-foreground"
                data-testid="signup-password-hint"
              >
                {checkPassword(password)}
              </p>
            )}
          </div>
          <ConsentTick checked={agreed} onChange={setAgreed} />
          {error && <p className="text-sm text-red-500" data-testid="signup-error-message">{error}</p>}
          <Button type="submit" className="w-full" disabled={isLoading || !agreed} data-testid="signup-submit-button">
            {isLoading ? "Creating account..." : "Sign up"}
          </Button>
          <p className="-mt-3 text-center text-xs text-muted-foreground">
            {AGE_LINE}{" "}
            <Link href="/privacy" className="underline underline-offset-4" data-testid="signup-privacy-link">
              What we keep about you
            </Link>
          </p>
        </div>
      </form>
    
    </AuthShell>
  )
}
