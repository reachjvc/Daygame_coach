/**
 * SENDING A NOTIFICATION TO THE PHONE APP, through Firebase Cloud Messaging.
 *
 * The phone app is not a browser, so it has no web-push address. Its device row
 * holds a Firebase token instead, and Firebase's HTTP v1 API delivers to it
 * (Plans/app.md, step 6). The browser kind lives in `pushService.ts`; this file
 * is only the phone kind's sender.
 *
 * THE KEY IS A SECRET IN AN ENVIRONMENT VARIABLE, NEVER IN THE REPO.
 * `FIREBASE_SERVICE_ACCOUNT` holds the service-account key file Firebase gives
 * the owner (JSON), pasted as it is or as base64 of it (a one-line value, which
 * a hosting dashboard keeps without mangling the key's line breaks). Without it
 * `fcmConfigured()` is false and the server sends nothing to phones: the site
 * and its browser notifications work as before, and the one log line below says
 * why. This is how the code can ship before Firebase exists.
 *
 * NO LIBRARY. Firebase wants a short-lived access token signed with the key
 * (RS256, Google's OAuth2 token endpoint); Node's own `crypto` signs it, so no
 * package is added for one POST.
 *
 * WHAT THE MESSAGE IS. A data-only message at high priority: the app's own
 * service (AppPushService.java) builds the notification from it, so a new one
 * replaces the last of its kind (`tag`), the lock screen shows a private version,
 * and a tap opens the right page. TTL and collapse key follow the browser send
 * (`pushService.ts`): a reminder that cannot be delivered in time is dropped,
 * never delivered late.
 */

import { createSign } from "node:crypto"

export interface ServiceAccount {
  project_id: string
  client_email: string
  private_key: string
  token_uri?: string
}

/** Everything the phone's service reads; Firebase carries data values as text only. */
export interface PhoneMessage {
  title: string
  body: string
  url: string
  tag: string
  kind?: string
  promptId?: string
  silent?: boolean
  renotify?: boolean
}

/**
 * `ok`, `gone` (Firebase says the token is dead), `failed` (this phone's send
 * failed), `ours` (the SERVER could not get an access token from Google: the key
 * is wrong or Google is away, which says nothing about the phone, so no device
 * is marked for it).
 */
export type FcmOutcome = "ok" | "gone" | "failed" | "ours"

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging"
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token"
const SEND_TIMEOUT_MS = 10_000

let parsed: { raw: string | undefined; account: ServiceAccount | null } | null = null
let warned = false

function readAccount(raw: string | undefined): ServiceAccount | null {
  if (!raw || !raw.trim()) return null
  const text = raw.trim().startsWith("{") ? raw.trim() : Buffer.from(raw.trim(), "base64").toString("utf8")
  try {
    const v = JSON.parse(text) as Partial<ServiceAccount>
    if (typeof v.project_id === "string" && typeof v.client_email === "string" && typeof v.private_key === "string") {
      return { project_id: v.project_id, client_email: v.client_email, private_key: v.private_key, token_uri: v.token_uri }
    }
  } catch {
    // not JSON: treated as not set, and said so once (never with the value)
  }
  return null
}

/** The key from the environment, or null. Parsed once per value, so a changed variable is picked up. */
export function serviceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!parsed || parsed.raw !== raw) parsed = { raw, account: readAccount(raw) }
  return parsed.account
}

/** Can this server send to phones? False until the owner has set the key. */
export function fcmConfigured(): boolean {
  return serviceAccount() !== null
}

/** Say once per server instance that phone notifications are off. Never says the key. */
export function warnFcmOffOnce(): void {
  if (warned) return
  warned = true
  console.warn("[push] phone app notifications are off: FIREBASE_SERVICE_ACCOUNT is not set (or is not a service-account key)")
}

/** For tests: forget the parsed key and the one-time warning. */
export function resetFcmForTests(): void {
  parsed = null
  warned = false
  token = null
}

let token: { value: string; expiresAtMs: number; forEmail: string } | null = null

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url")

/** A one-hour Google access token, kept for 50 minutes. */
async function accessToken(account: ServiceAccount, now: number): Promise<string> {
  if (token && token.forEmail === account.client_email && token.expiresAtMs > now + 60_000) return token.value
  const uri = account.token_uri ?? DEFAULT_TOKEN_URI
  const iat = Math.floor(now / 1000)
  const claims = { iss: account.client_email, scope: SCOPE, aud: uri, iat, exp: iat + 3600 }
  const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(JSON.stringify(claims))}`
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key)
  const res = await fetch(uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64url(signature)}` }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`Google refused the Firebase key (${res.status})`)
  const body = (await res.json()) as { access_token?: unknown; expires_in?: unknown }
  if (typeof body.access_token !== "string") throw new Error("Google sent no access token")
  const lives = typeof body.expires_in === "number" ? body.expires_in : 3600
  token = { value: body.access_token, expiresAtMs: now + Math.min(lives, 3000) * 1000, forEmail: account.client_email }
  return token.value
}

/**
 * What Firebase's answer means for the phone. UNREGISTERED (HTTP 404) is the
 * only "gone": the app was removed or its token replaced. Everything else,
 * INVALID_ARGUMENT and SENDER_ID_MISMATCH included, is a failure only: those
 * also mean "this server's key or message is wrong", and removing devices for
 * that would delete every phone in one round (the same rule as `outcomeOf` for
 * browsers' 401 and 403).
 */
export function fcmOutcomeOf(status: number | undefined, errorCode: string | undefined): FcmOutcome {
  if (status !== undefined && status >= 200 && status < 300) return "ok"
  if (errorCode === "UNREGISTERED") return "gone"
  return "failed"
}

/** Firebase's `errorCode` (UNREGISTERED, INVALID_ARGUMENT, ...) from an error answer's text, when it has one. */
function errorCodeOf(text: string): string | undefined {
  return /"errorCode"\s*:\s*"([A-Z_]+)"/.exec(text)?.[1]
}

/**
 * One message to one phone. Never throws: a failure is an outcome, logged with
 * its status only (the token is a secret and is never logged).
 */
export async function sendToPhone(
  deviceToken: string,
  message: PhoneMessage,
  options: { ttlSeconds: number; collapseKey: string },
  now: number = Date.now(),
): Promise<FcmOutcome> {
  const account = serviceAccount()
  if (!account) return "failed"
  let bearer: string
  try {
    bearer = await accessToken(account, now)
  } catch (error) {
    console.error("[push] phone send failed: no access token", error instanceof Error ? error.message : "unknown")
    return "ours"
  }
  let status: number | undefined
  let code: string | undefined
  try {
    const data: Record<string, string> = { title: message.title, body: message.body, url: message.url, tag: message.tag }
    if (message.kind) data.kind = message.kind
    if (message.promptId) data.promptId = message.promptId
    if (message.silent) data.silent = "1"
    if (message.renotify === false) data.renotify = "0"
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          data,
          android: { priority: "HIGH", ttl: `${options.ttlSeconds}s`, collapse_key: options.collapseKey },
        },
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    })
    status = res.status
    // A token Google no longer honours: ask for a new one on the next send.
    if (status === 401) token = null
    if (!res.ok) {
      code = errorCodeOf(await res.text().catch(() => ""))
      // Status and Firebase's own code only: never the token, never the message.
      throw new Error(`Firebase answered ${status}${code ? ` ${code}` : ""}`)
    }
  } catch (error) {
    console.error("[push] phone send failed", error instanceof Error ? error.message : "unknown")
  }
  return fcmOutcomeOf(status, code)
}
