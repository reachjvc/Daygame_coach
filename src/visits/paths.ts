/**
 * Every fixed word in the site's page addresses: the folder names under app/ (tests/unit/visits/paths.test.ts fails
 * when a page is added and its folder is missing here). A word not on this list never reaches the visitor count.
 */
export const PAGE_WORDS: ReadonlySet<string> = new Set([
  "a", "achievements", "admin", "ai-usage", "animations", "archetypes", "archive", "articles", "audit", "auth", "b", "backstage", "booking", "c", "calendar", "call", "change-your-life", "coach", "coaching", "confirm", "continue", "crash", "curve-customization", "curve_editor", "d", "daily", "dashboard", "dating", "delete-account", "direction-colors", "earlier", "exercising", "experiment", "feedback", "flow", "font-check", "forgot-password", "gives", "goal-model", "goal-review", "goal-scorecard", "goal-setup", "goals", "goals-hub", "goalsv11", "goalsv2", "goalsv3", "goalsv4", "goalsv5", "goalsv6", "goalsv7", "goalsv8", "goalsv9", "health", "history", "inner-game", "learn", "life", "life-direction", "life-mastery-v1", "line", "live", "login", "map", "marcus-loop", "new", "new-goals", "next", "old-variants", "plan", "preferences", "pricing", "privacy", "procrastination", "programs", "quit-vice", "redirect", "report", "reset-password", "review", "role-models", "sandbox", "scenario-lab", "scenarios", "script-builder", "session", "settings", "short", "shortlist", "sign-up", "sign-up-success", "start", "terms", "test", "test-chatbot", "time", "toggl", "tools", "tour-variants", "tracking", "training", "values-curation", "vision-plan", "visitors", "web-only", "week", "where", "withdraw", "workout",
])

/**
 * A page address as the visitor count keeps it: no ids, no query, no hash. Only words of the site's own addresses
 * stay; anything else ("/time/3f2c…/edit", a name someone chose) becomes ":id", so an address can never carry
 * something that points to one person.
 */
export function placeOfPath(pathname: string): string {
  const parts = pathname
    .split("?")[0]!
    .split("#")[0]!
    .toLowerCase()
    .split("/")
    .filter(Boolean)
    .map((seg) => (PAGE_WORDS.has(seg) ? seg : ":id"))
  const path = "/" + parts.join("/")
  return path.length > 80 ? path.slice(0, 80) : path
}
