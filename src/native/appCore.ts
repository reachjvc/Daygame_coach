import { WEB_ONLY } from "./appMode"

/**
 * WHAT THE FIRST PHONE APP HOLDS (Plans/app.md, "Core first"). His answer to
 * Q4, 2026-12-11: "quit tools, beliefs, time feature, dashboard". The
 * dashboard is Home itself. Beliefs had its own tile (the 12 lies test) until
 * 2026-12-16; since then the belief test lives inside "Tools for quitting".
 * The Black Box is not on his list, so it left the app's Home.
 *
 * Home's tiles and the tab bar show only these inside the app. Every other
 * page still opens if a link leads there; it is only not offered. To add a
 * tool to the app, add its id here (navTabs.ts `TOOLS` ids).
 */
export const APP_CORE_TOOLS: readonly string[] = ["quit-nicotine", "time"]

/** Attributes for a Home tile or link: nothing for a core tool, `WEB_ONLY` for the rest. */
export function coreAttrs(toolId: string): Record<string, string> {
  return APP_CORE_TOOLS.includes(toolId) ? {} : WEB_ONLY
}
