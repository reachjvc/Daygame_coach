/**
 * WHAT "TOOLS FOR QUITTING" SAVES, AND WHAT THE SERVER ACCEPTS.
 *
 * The page (`public/quit-tool.html`) keeps its answers in the browser under
 * storage keys that start with `qf` (answers, country, progress; the prototype
 * renames them between rounds, so the prefix is the rule, not a list).
 * Once the person has said yes on an account (Plans/save-with-consent.md),
 * `public/quit-save.js` sends all of them, as the raw strings the page stored,
 * to `/api/quit/answers`, which keeps them in `quit_answers`.
 *
 * `qfsync` and `qfmode` are the save script's own bookkeeping and
 * never leave the browser.
 */

/** Largest body the route reads, and largest answer set it stores (the table's own check matches). */
export const ANSWERS_MAX_BYTES = 262_144

/** Most storage keys one answer set may hold. The page uses 3. */
export const ANSWERS_MAX_KEYS = 30

/** A storage key the page owns: `qf` and up to 30 more letters, digits, `-` or `_`. */
const KEY = /^qf[a-z0-9_-]{0,30}$/i

/** The save script's bookkeeping key, never sent. */
export const SYNC_KEY = "qfsync"

/** The save script's own keys (bookkeeping, and where the answers are kept): never sent. */
export const LOCAL_ONLY_KEYS: readonly string[] = [SYNC_KEY, "qfmode"]

/** The answers as the page stored them: storage key to stored string. */
export type QuitAnswers = Record<string, string>

/**
 * What a save request carries. `account` is who the page believes it saves
 * for (null: a visitor); `base` is the server's save time the page last saw
 * (null: it saw no saved copy). The server refuses the save if its copy has
 * changed since, so a stale browser cannot overwrite newer answers.
 */
export type SaveRequest = { answers: QuitAnswers; account: string | null; base: string | null }

/** Text the database cannot store in JSON: a zero character, or half of a surrogate pair. */
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/
const unstorable = (text: string): boolean => text.includes("\u0000") || LONE_SURROGATE.test(text)

/**
 * The body of a save, or null when it is not one.
 * Refused: anything but `{ answers: {...}, account: string | null, base: time | null }`,
 * a key the page does not own, a bookkeeping key, a value that is not a
 * string or holds text the database cannot store, more than `ANSWERS_MAX_KEYS` keys.
 */
export function parseSaveRequest(body: unknown): SaveRequest | null {
  if (!isPlainObject(body)) return null
  const { answers, account, base } = body
  if (!(account === null || (typeof account === "string" && account.length <= 64))) return null
  if (!(base === null || (typeof base === "string" && base.length <= 40 && !Number.isNaN(Date.parse(base))))) return null
  const out = parseAnswers(answers)
  return out ? { answers: out, account, base } : null
}

/** The page's answers, or null when they are not (see `parseSaveRequest` for what is refused). */
function parseAnswers(answers: unknown): QuitAnswers | null {
  if (!isPlainObject(answers)) return null
  const entries = Object.entries(answers)
  if (entries.length > ANSWERS_MAX_KEYS) return null
  const out: QuitAnswers = {}
  for (const [k, v] of entries) {
    if (!KEY.test(k) || LOCAL_ONLY_KEYS.includes(k) || typeof v !== "string" || unstorable(v)) return null
    out[k] = v
  }
  return out
}

/**
 * What the quit page's sign-up sends (`/api/quit/signup`): the new account's
 * email and password, the answers so far, the browser's time zone, and the
 * wording id of the box the person ticked. Only the site's one wording is
 * accepted: that is the box the sheet shows.
 */
export type SignupRequest = { email: string; password: string; answers: QuitAnswers; timezone: string | null }

/** The id of the box on the quit page's sign-up sheet. */
export const QUIT_SIGNUP_WORDING = "site-v1"

/** The body of a quit sign-up, or null when it is not one. */
export function parseSignupRequest(body: unknown): SignupRequest | null {
  if (!isPlainObject(body)) return null
  const { email, password, answers, timezone, consent } = body
  if (consent !== QUIT_SIGNUP_WORDING) return null
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (typeof password !== "string" || password.length === 0 || password.length > 128) return null
  if (!(timezone === null || timezone === undefined || (typeof timezone === "string" && timezone.length <= 64))) return null
  const out = parseAnswers(answers)
  return out ? { email: email.trim(), password, answers: out, timezone: typeof timezone === "string" ? timezone : null } : null
}

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x)
}
