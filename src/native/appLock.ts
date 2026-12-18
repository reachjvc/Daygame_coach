import { isApp } from "./appMode"

/**
 * THE APP LOCK, as the page sees it (Plans/app.md, step 8). The lock itself is
 * the app's native part (mobile/android/.../AppLockPlugin.java): it keeps the
 * setting on the phone, draws the lock over the page and asks the phone for the
 * fingerprint, face or PIN. The page can only ask three things, and can never
 * unlock.
 */
export type AppLockStatus = {
  /** The phone can ask for its own unlock right now. */
  available: boolean
  /** "no-lock": the phone has no screen lock set. "unsupported": it cannot do this at all. */
  reason: "ok" | "no-lock" | "unsupported"
  /** The user turned the lock on, on this phone. */
  enabled: boolean
}

export type AppLockPlugin = {
  status(): Promise<AppLockStatus>
  /**
   * Asks the phone's unlock once, then turns the lock on. Always answers with
   * how the lock really is: `enabled: false` when the unlock was cancelled.
   */
  enable(): Promise<{ enabled: boolean }>
  /** The same for turning it off: `enabled: true` when the unlock was cancelled. */
  disable(): Promise<{ enabled: boolean }>
}

/** What the app puts on `window` (the same shape as in AppTimerNotice.tsx). */
type CapacitorGlobal = {
  isPluginAvailable?: (name: string) => boolean
  Plugins?: { AppLock?: AppLockPlugin }
}

/**
 * The app's lock, or undefined on the website and in an older app that does
 * not have it: the page asks "can you do this?", never "which version are you?"
 * (Plans/app.md, "Old apps on people's phones").
 */
export function getAppLock(): AppLockPlugin | undefined {
  if (!isApp()) return undefined
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
  return cap?.isPluginAvailable?.("AppLock") ? cap.Plugins?.AppLock : undefined
}
