/**
 * THE PHONE APP REGISTERS ITSELF (Plans/app.md, step 6). The phone kind of
 * `app/api/notifications/devices/route.ts`: the app holds a Firebase token
 * instead of a browser's address and keys.
 *
 * POST `{ token, intent, oldToken? }`, `intent`:
 *   "enable"  — the person tapped "Turn on": register it, switched on. A phone
 *               that was another account's becomes theirs.
 *   "timer"   — "Show the running timer on this device": register with the
 *               timer on, reminders left as they were (off for a new phone).
 *   "refresh" — the app opened with notifications already allowed: keep the
 *               device's token current without touching whether it is on. With
 *               `oldToken` (Firebase replaced the token) the person's row moves
 *               to the new one, switches and label kept. A phone with no row is
 *               not registered: the person removed it. Another account's phone
 *               moves here SWITCHED OFF, so a new person on a shared phone is
 *               not sent reminders they never asked for.
 *
 * A new phone starts with the running timer on, like the installed app on a
 * phone does (`timerOnByDefault`): the 6 h alert needs a device that shows it.
 * Each answer has the same shape as the browser route's, so the page's
 * switches work the same: `id`, `enabled`, `timerRunning`, `account`.
 *
 * The token is as private as a browser's address: stored server-side only, never
 * returned, never logged. It reaches no URL of ours; the sender only ever calls
 * Firebase with it.
 */

import { NextResponse } from "next/server"
import { requireAuth } from "@/src/db/auth"
import { appDeviceByToken, moveAppDevice, registerAppDevice } from "@/src/db/notificationsRepo"
import { APP_DEVICE_LABEL, readAppToken } from "@/src/notifications/endpoints"
import { afterResponse } from "@/src/shared/afterResponse"
import { announceCurrentTimer } from "@/src/timetrack/runningTimerService"

export async function POST(req: Request) {
  const auth = await requireAuth()
  if (!auth.success) return auth.response

  const body = await req.json().catch(() => null)
  const token = readAppToken(body?.token)
  if (!token) return NextResponse.json({ error: "This phone's notification token is not one we can send to" }, { status: 400 })
  const oldToken = body?.oldToken === undefined ? null : readAppToken(body.oldToken)
  const label = APP_DEVICE_LABEL
  const answer = (a: { id: string | null; enabled: boolean; timerRunning: boolean }) => NextResponse.json({ ...a, account: auth.userId })

  try {
    // The token was replaced: the person's own row follows it, to a token no row has yet.
    if (oldToken && oldToken !== token && !(await appDeviceByToken(token))) await moveAppDevice(auth.userId, oldToken, token)
    const existing = await appDeviceByToken(token)
    const mine = existing !== null && existing.userId === auth.userId

    if (body?.intent === "timer") {
      const enabled = mine ? existing.enabled : false
      const id = await registerAppDevice(auth.userId, { token, label }, enabled, true)
      afterResponse(() => announceCurrentTimer(auth.userId))
      return answer({ id, enabled, timerRunning: true })
    }
    if (body?.intent !== "refresh") {
      const timerRunning = mine ? existing.timerRunning : true
      const id = await registerAppDevice(auth.userId, { token, label }, true, timerRunning)
      return answer({ id, enabled: true, timerRunning })
    }
    // The app opened: no row, no registration (the person removed this device).
    if (!existing) return answer({ id: null, enabled: false, timerRunning: false })
    const enabled = mine ? existing.enabled : false
    const timerRunning = mine ? existing.timerRunning : false
    return answer({ id: await registerAppDevice(auth.userId, { token, label }, enabled, timerRunning), enabled, timerRunning })
  } catch (error) {
    console.error("[notifications] phone register failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Could not register this phone" }, { status: 500 })
  }
}
