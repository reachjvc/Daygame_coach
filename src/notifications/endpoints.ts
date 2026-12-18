/**
 * WHICH ADDRESSES THE SERVER WILL SEND A NOTIFICATION TO.
 *
 * The server POSTs to whatever address a browser hands it when notifications
 * are switched on. Taken on trust, that is a way to make this server call any
 * URL on the internet, or on its own network. So only the push services the
 * major browsers actually use are accepted (Plans/thought.md, "Security").
 *
 *   Chrome, Edge-on-Android, Samsung, Opera, Brave   fcm.googleapis.com
 *   Firefox                                          updates.push.services.mozilla.com
 *   Safari (macOS and iPhone)                        web.push.apple.com
 *   Edge on Windows                                  *.notify.windows.com
 */

/** Failed sends in a row after which a device's two switches go off (`recordDeviceOutcome`). */
export const FAILURES_BEFORE_SWITCH_OFF = 20

const EXACT = new Set(["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"])
const SUFFIXES = [".notify.windows.com", ".push.apple.com"]

/**
 * THE HOST IS READ FROM THE RAW TEXT, STRICTLY, before any parser sees it.
 * `web-push` connects with Node's legacy `url.parse`, which reads some
 * addresses differently from the WHATWG `URL` this check used: in
 * `https://169.254.169.254;.notify.windows.com/x` the one sees a Windows host
 * and the other connects to 169.254.169.254 (found by the security review,
 * 2026-10-30). So the part between `https://` and the first `/` must be plain
 * lower-case labels — no `;`, `%`, quotes, braces, `@` or port — and the WHATWG
 * parse must agree with it exactly.
 */
const STRICT = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)\/[A-Za-z0-9\-._~:/?=&%+]*$/

export function isAllowedPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false
  const m = STRICT.exec(endpoint)
  if (!m) return false
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return false
  }
  const host = m[1]
  if (url.protocol !== "https:" || url.hostname !== host || url.host !== host || url.username || url.password) return false
  return EXACT.has(host) || SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length)
}

export interface SubscriptionInput {
  endpoint: string
  p256dh: string
  auth: string
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/

/** A browser's `PushSubscription.toJSON()`, checked. Null when it is not one we will send to. */
export function readSubscription(value: unknown): SubscriptionInput | null {
  if (!value || typeof value !== "object") return null
  const v = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }
  if (!isAllowedPushEndpoint(v.endpoint)) return null
  const p256dh = v.keys?.p256dh
  const auth = v.keys?.auth
  if (typeof p256dh !== "string" || typeof auth !== "string") return null
  if (!B64URL.test(p256dh) || p256dh.length > 200 || !B64URL.test(auth) || auth.length > 100) return null
  return { endpoint: v.endpoint, p256dh, auth }
}

/**
 * Does a device new to its person start with "Show the running timer on this
 * device" on? Only the installed app on a phone (Plans/time-tracker-like-
 * toggl.md, Q4 scenario 9): an installed app on a PC is where the timer is
 * already in view. Read from the `deviceLabel` the browser registered with —
 * the same rule migration 20261105150000 applied to the devices that existed.
 */
export function timerOnByDefault(label: string): boolean {
  return /^(Android phone|iPhone) · installed app$/.test(label)
}

/** A short, readable name for a device, from its browser's own description. Never sent anywhere else. */
export function deviceLabel(userAgent: string, installed: boolean): string {
  const ua = userAgent
  const device = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android phone"
        : /Mac OS X/.test(ua)
          ? "Mac"
          : /Windows/.test(ua)
            ? "Windows PC"
            : /Linux/.test(ua)
              ? "Linux"
              : "Device"
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /SamsungBrowser/.test(ua)
      ? "Samsung Internet"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "browser"
  return installed ? `${device} · installed app` : `${device} · ${browser}`
}

const APP_TOKEN = /^[A-Za-z0-9_:.-]{20,4096}$/

/**
 * A phone app's Firebase token, checked. Unlike a browser's address it names no
 * host (Firebase's own server is the only one the sender ever calls), so the
 * check is only its shape: plain characters, a sane length. Null otherwise.
 */
export function readAppToken(value: unknown): string | null {
  return typeof value === "string" && APP_TOKEN.test(value) ? value : null
}

/** What the phone app calls itself in the device list. The label never leaves the server's own pages. */
export const APP_DEVICE_LABEL = "Android app"
