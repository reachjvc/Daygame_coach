/**
 * THE PHONE APP'S NOTIFICATION PART, as the page sees it (Plans/app.md, step 6).
 *
 * The app holds a small native part, `AppPush` (mobile/android/.../AppPushPlugin.java).
 * Android's web view has no browser notifications, so the page reaches
 * Firebase's token through it instead. This file is only the bridge: it asks the
 * app what it can do, and never assumes. An older app without the part, and the
 * website, answer "no part" (`null`), so the browser's own path runs unchanged
 * (Plans/app.md, "Old apps on people's phones").
 *
 * `configured` is false until the app was built with the owner's Firebase file
 * (google-services.json). Until then the page offers no switch, as today.
 */

/** What the native part answers. `permission` is Android's: "prompt" means never asked. */
export interface AppPushStatus {
  configured: boolean
  permission: "granted" | "denied" | "prompt"
}

export interface AppPushRegistration {
  permission: "granted" | "denied" | "prompt"
  /** Present only when permission is granted and Firebase is set up. */
  token?: string
}

type AppPushPlugin = {
  status(): Promise<AppPushStatus>
  /** Asks Android's notification permission if it must (a tap is the caller's job), then answers with Firebase's token. */
  register(): Promise<AppPushRegistration>
  /** Throws this phone's token away at Firebase, so notifications for the previous person stop. */
  forget(): Promise<void>
}

type CapacitorGlobal = {
  isPluginAvailable?: (name: string) => boolean
  Plugins?: { AppPush?: AppPushPlugin }
}

/** The native part, or null: the website, or an app built before it. */
export function appPushPlugin(): AppPushPlugin | null {
  if (typeof window === "undefined") return null
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
  return cap?.isPluginAvailable?.("AppPush") ? (cap.Plugins?.AppPush ?? null) : null
}

/** Never throws: an app that cannot answer is an app that cannot send. */
export async function appPushStatus(): Promise<AppPushStatus | null> {
  try {
    return (await appPushPlugin()?.status()) ?? null
  } catch {
    return null
  }
}

/** The token of the last registration the server accepted, so a replaced token can move its row (`oldToken`). */
const TOKEN_KEY = "app-push-token-v1"
let tokenInMemory: string | null = null

export function knownAppToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY) ?? tokenInMemory
  } catch {
    return tokenInMemory
  }
}

export function rememberAppToken(token: string | null): void {
  tokenInMemory = token
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage blocked: kept in memory only
  }
}
