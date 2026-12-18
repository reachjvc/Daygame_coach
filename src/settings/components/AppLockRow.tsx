"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { APP_ONLY } from "@/src/native/appMode"
import { getAppLock, type AppLockPlugin, type AppLockStatus } from "@/src/native/appLock"

/**
 * THE APP LOCK SWITCH, in You > Profile (Plans/app.md, step 8). Phone app only:
 * the lock is the phone's own fingerprint / face / PIN, which a website cannot
 * ask for. Shown only when the app says it can do it ("can you do X?"), so an
 * older app without the lock shows nothing. Off by default; the setting lives
 * on this phone, not in the account.
 */
export function AppLockRow() {
  return (
    <div {...APP_ONLY}>
      <AppLockCard />
    </div>
  )
}

function AppLockCard() {
  const [lock, setLock] = useState<AppLockPlugin>()
  const [status, setStatus] = useState<AppLockStatus>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    const plugin = getAppLock()
    if (!plugin) return
    let alive = true
    plugin
      .status()
      .then((s) => {
        if (!alive) return
        setLock(plugin)
        setStatus(s)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // An app without the lock, or a phone that can never do it: show nothing.
  if (!lock || !status || status.reason === "unsupported") return null

  async function toggle(next: boolean) {
    if (!lock || busy) return
    setBusy(true)
    setMessage("")
    try {
      const result = await (next ? lock.enable() : lock.disable())
      setStatus((s) => (s ? { ...s, enabled: result.enabled } : s))
      // Cancelled at the phone's prompt: the app answers with how the lock really is.
      if (result.enabled !== next) {
        setMessage(next ? "The lock stays off: it was not unlocked." : "The lock stays on: it was not unlocked.")
      }
    } catch {
      setMessage("Could not change the lock. Try again.")
    } finally {
      setBusy(false)
    }
  }

  const noLock = status.reason === "no-lock"
  return (
    <Card data-testid="app-lock">
      <CardHeader>
        <CardTitle>App lock</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="app-lock-switch" className="flex-1 leading-snug">
            Ask for your fingerprint, face or PIN when the app opens
          </Label>
          <Switch
            id="app-lock-switch"
            // The plain switch is dark on dark here: an outline keeps it findable.
            className="border-muted-foreground/60"
            checked={status.enabled}
            disabled={busy || (noLock && !status.enabled)}
            onCheckedChange={toggle}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Your answers stay private if someone picks up your phone. It asks again after you have been away from the
          app for a minute. This is only on this phone.
        </p>
        {noLock && (
          <p className="text-sm" data-testid="app-lock-no-lock">
            This phone has no screen lock yet. Set a passcode, fingerprint or face unlock in the phone&apos;s own settings, then
            come back here.
          </p>
        )}
        {message && (
          <p className="text-sm text-muted-foreground" role="status">
            {message}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
