/**
 * WHAT "TOOLS FOR QUITTING" SAVES, AND WHAT THE SERVER ACCEPTS.
 *
 * The page (`public/quit-tool.html`) keeps its answers in the browser under
 * storage keys that start with `qf` (answers, country, progress; the prototype
 * renames them between rounds, so the prefix is the rule, not a list).
 * `public/quit-save.js` sends all of them, as the raw strings the page stored,
 * to `/api/quit/answers`, which keeps them in `quit_answers` for the visitor
 * or the account (supabase/migrations/20261217100000_quit_answers.sql).
 *
 * `qfsync` is the save script's own bookkeeping and never leaves the browser.
 */

/** Largest body the route reads, and largest answer set it stores (the table's own check matches). */
export const ANSWERS_MAX_BYTES = 262_144

/** Most storage keys one answer set may hold. The page uses 3. */
export const ANSWERS_MAX_KEYS = 30

/** A storage key the page owns: `qf` and up to 30 more letters, digits, `-` or `_`. */
const KEY = /^qf[a-z0-9_-]{0,30}$/i

/** The save script's bookkeeping key, never sent. */
export const SYNC_KEY = "qfsync"

/** The answers as the page stored them: storage key to stored string. */
export type QuitAnswers = Record<string, string>

/** What a save request carries. `account` is who the page believes it saves for (null: a visitor). */
export type SaveRequest = { answers: QuitAnswers; account: string | null }

/**
 * The body of a save, or null when it is not one.
 * Refused: anything but `{ answers: {...}, account: string | null }`, a key the
 * page does not own, the bookkeeping key, a value that is not a string, more
 * than `ANSWERS_MAX_KEYS` keys.
 */
export function parseSaveRequest(body: unknown): SaveRequest | null {
  if (!isPlainObject(body)) return null
  const { answers, account } = body
  if (!(account === null || (typeof account === "string" && account.length <= 64))) return null
  if (!isPlainObject(answers)) return null
  const entries = Object.entries(answers)
  if (entries.length > ANSWERS_MAX_KEYS) return null
  const out: QuitAnswers = {}
  for (const [k, v] of entries) {
    if (!KEY.test(k) || k === SYNC_KEY || typeof v !== "string") return null
    out[k] = v
  }
  return { answers: out, account }
}

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x)
}

/** The visitor cookie: a random id the server picks, readable by no script. */
export const VISITOR_COOKIE = "quit_visitor"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The visitor id in a cookie value, or null when the value is not one the server could have set. */
export function readVisitorId(value: string | undefined | null): string | null {
  return value && UUID.test(value) ? value.toLowerCase() : null
}
