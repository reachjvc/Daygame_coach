import { WEB_ONLY } from "./appMode"

/**
 * WHAT THE FIRST PHONE APP HOLDS (Plans/app.md, "Core first"; Claude's pick Q4
 * until the owner answers). His ask, 2026-12-11: "take the core features of
 * this product first, the quit tools, the time feature and front page etc.".
 *
 * Home's tiles and the tab bar show only these inside the app. Every other
 * page still opens if a link leads there; it is only not offered. To add a
 * tool to the app, add its id here (navTabs.ts `TOOLS` ids).
 */
export const APP_CORE_TOOLS: readonly string[] = ["quit-nicotine", "black-box", "time"]

/** Attributes for a Home tile or link: nothing for a core tool, `WEB_ONLY` for the rest. */
export function coreAttrs(toolId: string): Record<string, string> {
  return APP_CORE_TOOLS.includes(toolId) ? {} : WEB_ONLY
}
