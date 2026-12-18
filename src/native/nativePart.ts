import { isApp } from "./appMode"

/**
 * THE ONE SAFE DOOR TO THE APP'S NATIVE PARTS (Plans/app.md, "Old apps on
 * people's phones"; iPhone and Android).
 *
 * A native part ("plugin") is something only the phone's app can do: the lock
 * screen timer, the widget, the app lock. The site asks "can you do this?"
 * before every use, and gets nothing back where the answer is no:
 *   - on the website (no app around the page),
 *   - in an older app that was built before the part existed,
 *   - on the iPhone, for a part that so far exists on Android only.
 * In all three the caller gets `undefined`, shows no switch, and carries on.
 * It never asks "which phone is this?" or "which app version?".
 *
 * Capacitor's own `Plugins.Name` is never read before `isPluginAvailable`
 * says yes: for a part the phone lacks, Capacitor hands back a stand-in that
 * throws "not implemented" on the first call.
 * tests/unit/native/nativePartsAreSafe.test.ts holds every file that touches
 * Capacitor to this rule.
 */
type CapacitorGlobal = {
  isPluginAvailable?: (name: string) => boolean
  Plugins?: Record<string, unknown>
}

/** The native part `name`, or undefined when this page cannot use it. Never throws. */
export function nativePart<T>(name: string): T | undefined {
  if (!isApp()) return undefined
  try {
    const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
    if (!cap?.isPluginAvailable?.(name)) return undefined
    return (cap.Plugins?.[name] as T | undefined) ?? undefined
  } catch {
    return undefined
  }
}
