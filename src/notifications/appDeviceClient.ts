"use client"

/**
 * THE PHONE APP'S SIDE OF NOTIFICATIONS: register Firebase's token with the
 * account (Plans/app.md, step 6). The browser's side is `pushClient.ts`; this is
 * its small twin, because the app holds one token, not an address with keys.
 *
 * One rule carries over: PERMISSION IS ONLY EVER ASKED FROM A TAP. `registerThisPhone`
 * asks Android (13 and later) and must be called from one; `refreshThisPhone` and
 * `claimThisPhone` never ask: they only keep an allowed phone's token current.
 */

import { appPushPlugin, appPushStatus, knownAppToken, rememberAppToken } from "@/src/native/appPush"

export type PhoneAnswer = { id?: unknown; enabled?: unknown; timerRunning?: unknown; account?: unknown }

async function post(body: Record<string, unknown>): Promise<PhoneAnswer | null> {
  const res = await fetch("/api/notifications/app-device", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify(body),
  }).catch(() => null)
  if (!res?.ok) return null
  return (await res.json().catch(() => ({}))) as PhoneAnswer
}

/** The server named a row: the token is kept as this phone's. It named none (removed in Settings): forgotten. */
function answered(token: string, answer: PhoneAnswer): void {
  rememberAppToken(typeof answer.id === "string" ? token : null)
}

/** The phone can receive notifications: the app part is there and Firebase is set up in this build. */
export async function phoneCanReceive(): Promise<{ permission: "granted" | "denied" | "prompt" } | null> {
  const status = await appPushStatus()
  return status?.configured ? { permission: status.permission } : null
}

/**
 * "Turn on" from a tap: ask Android, get Firebase's token, register with `intent`.
 * Null when the person refused. Throws with a plain message when it cannot be done.
 */
export async function registerThisPhone(intent: "enable" | "timer"): Promise<{ answer: PhoneAnswer; permission: "granted" } | { permission: "denied" | "prompt" }> {
  const plugin = appPushPlugin()
  if (!plugin) throw new Error("This app cannot show notifications yet")
  const got = await plugin.register()
  if (got.permission !== "granted") return { permission: got.permission }
  if (!got.token) throw new Error("The phone could not get a notification address. Check the internet and try again.")
  const old = knownAppToken()
  const answer = await post({ token: got.token, intent, ...(old && old !== got.token ? { oldToken: old } : {}) })
  if (!answer) throw new Error("Could not register this phone")
  answered(got.token, answer)
  return { answer, permission: "granted" }
}

let refreshing: Promise<PhoneAnswer | null> | null = null

/**
 * THE APP OPENED WITH NOTIFICATIONS ALLOWED: the token is registered again, in
 * case Firebase replaced it (the row then follows, `oldToken`). One at a time:
 * the layout's claim and the settings hook both ask as a page opens. Null: not
 * allowed, not set up, or not registered (no signal): tried again at the next open.
 */
export function refreshThisPhone(): Promise<PhoneAnswer | null> {
  refreshing ??= (async () => {
    try {
      const status = await appPushStatus()
      if (!status?.configured || status.permission !== "granted") return null
      const got = await appPushPlugin()?.register()
      if (got?.permission !== "granted" || !got.token) return null
      const old = knownAppToken()
      const answer = await post({ token: got.token, intent: "refresh", ...(old && old !== got.token ? { oldToken: old } : {}) })
      if (answer) answered(got.token, answer)
      return answer
    } catch {
      return null
    }
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

/** The (app) layout's claim: this phone's token is the signed-in person's. Never throws, never asks. */
export async function claimThisPhone(): Promise<"ok" | "failed" | "none"> {
  const status = await appPushStatus()
  if (!status?.configured || status.permission !== "granted") return "none"
  return (await refreshThisPhone()) ? "ok" : "failed"
}

/** Removed on purpose in Settings: nothing is to be moved or made again. */
export function phoneRemoved(): void {
  rememberAppToken(null)
}

/**
 * SIGNING OUT: this phone stops receiving the person's notifications. Tells the
 * server (3 s at most), then has Firebase throw the token away, so even if the
 * server could not be told, what is sent to it reaches nobody and the server
 * marks it gone. Never throws.
 */
export async function forgetThisPhone(): Promise<void> {
  const plugin = appPushPlugin()
  if (!plugin) return
  const token = knownAppToken()
  rememberAppToken(null)
  try {
    if (token) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 3000)
      await fetch("/api/notifications/devices/forget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appToken: token }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer))
    }
  } catch {
    // no signal: the token is thrown away below, which stops the sends
  }
  try {
    await plugin.forget()
  } catch {
    // nothing more this phone can do
  }
}
