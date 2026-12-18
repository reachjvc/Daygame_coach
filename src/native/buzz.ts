/**
 * A SMALL BUZZ ON KEY TAPS, PHONE APP ONLY (Plans/app.md, step 8).
 *
 * `buzz("light")` for a plain press (a timer starts), `buzz("strong")` for a
 * moment that matters (a timer stops). Does nothing on the website, and nothing
 * in an app too old to have the part (it asks first, never by version). The
 * phone's own "touch feedback" setting decides: switched off there, nothing buzzes.
 *
 * Native side: mobile/android/.../BuzzPlugin.java.
 */
import { isApp } from "./appMode"

export type BuzzKind = "light" | "strong"
type BuzzPlugin = { buzz(options: { kind: BuzzKind }): Promise<void> }
type CapacitorGlobal = { isPluginAvailable?: (name: string) => boolean; Plugins?: { Buzz?: BuzzPlugin } }

export function buzz(kind: BuzzKind = "light"): void {
  if (!isApp()) return
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
  const plugin = cap?.isPluginAvailable?.("Buzz") ? cap.Plugins?.Buzz : undefined
  // A buzz that fails is not worth a message.
  plugin?.buzz({ kind }).catch(() => {})
}
