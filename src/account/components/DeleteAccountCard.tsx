"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DELETE_CONFIRM_WORD } from "@/src/account/confirmWord"
import { forgetSessionInThisBrowser } from "@/src/db/authCookies"
import { clearTimerNotice } from "@/src/native/clearTimerNotice"
import { forgetThisDevice } from "@/src/notifications/pushClient"
import { forgetOfflineCopies } from "@/src/shared/offlineCopies"

/**
 * DELETE MY ACCOUNT, in You (Plans/app.md, step 5b). The same on the website
 * and in the app: both stores ask for it inside the app, and a person on the
 * website has the same right.
 *
 * One button opens a box that says what goes, and asks for the word DELETE
 * typed by hand, so no stray tap can do it. On success this browser forgets
 * everything it kept for the person, then opens the front page (in the app:
 * sign-up).
 */
export function DeleteAccountCard({ paying }: { paying: boolean }) {
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    setError(null)
    let res: Response
    try {
      res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: word }),
      })
    } catch {
      setBusy(false)
      setError("No connection. Nothing was deleted. Try again.")
      return
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      setBusy(false)
      setError(body?.error ?? "Your account could not be deleted. Try again.")
      return
    }
    // Only now, once the account is gone: a failed delete must leave notifications on.
    // The server rows went with the account; this stops the browser's own subscription.
    await forgetThisDevice().catch(() => undefined)
    // The phone app's lock-screen timer belonged to this account.
    await clearTimerNotice()
    await forgetOfflineCopies({ deviceForgotten: true }).catch(() => undefined)
    try {
      window.localStorage.clear()
      window.sessionStorage.clear()
    } catch {
      // Storage blocked: nothing was kept there.
    }
    forgetSessionInThisBrowser()
    window.location.replace("/")
  }

  return (
    <Card data-testid="delete-account">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>Remove your account and everything in it, for good.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" className="min-h-11" onClick={() => setOpen(true)} data-testid="delete-account-open">
          Delete my account
        </Button>
      </CardContent>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (busy) return
          setOpen(next)
          if (!next) {
            setWord("")
            setError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              Everything goes: your quit record, Time Log, plan, notes and answers. It cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {paying && (
            <p className="text-sm text-foreground" data-testid="delete-account-paying">
              Your subscription ends now too. No more charges, and no refund for days already paid.
            </p>
          )}
          <p className="text-sm text-muted-foreground" data-testid="delete-account-backups">
            Encrypted backup copies of our database made before today may still hold your data. If a copy is ever put
            back, your account is deleted again.
          </p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="delete-word">Type {DELETE_CONFIRM_WORD} to confirm</Label>
            <Input
              id="delete-word"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              data-testid="delete-account-word"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button
              variant="destructive"
              className="min-h-11"
              disabled={busy || word !== DELETE_CONFIRM_WORD}
              onClick={remove}
              data-testid="delete-account-confirm"
            >
              {busy ? "Deleting…" : "Delete for good"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
