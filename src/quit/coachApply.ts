/**
 * WHAT `/api/quit/coach` ACCEPTS: A FREE 15-MINUTE-CALL APPLICATION FROM "TALK TO A COACH".
 *
 * Name, what he wants to quit, one line on why, and his own "I am 18 or older" tick (`adult: true`). No email: the
 * route takes the email of the signed-in account, whose email is confirmed, so nobody can apply in a stranger's name.
 * What he wants to quit is health information (GDPR Article 9), so the body must carry the id of the exact words he
 * ticked (`coach-v1`), and the server stores those words with the row. The words live once, in the page's data (`src/quit/page/data/coach.json`), which the
 * page shows and this file reads, so what he saw and what is stored cannot drift apart.
 * Never change a wording in place: add `coach-v2` (and the migration's check allows any `coach-vN`).
 *
 * A hidden field `hp` is the trap for scripts: a person never fills it. A filled one is answered as sent and stored
 * nowhere, so a script learns nothing.
 */
import add from "./page/data/add.json"
import coach from "./page/data/coach.json"

export const COACH_BODY_MAX_BYTES = 4096

export const COACH_WORDING_ID: string = coach.about.consentId
export const COACH_WORDING: string = coach.about.consent

/** What he can say he wants to quit: the addiction tiles of the quit page. */
export const COACH_QUIT_CHOICES: readonly string[] = Object.keys(add)

/** What he sends. The email is not in it: it comes from his account. */
export type CoachApplication = { name: string; quitting: string; why: string }

/** Text the database cannot store in text: a zero character. Control characters are cut out first. */
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g

const clean = (v: unknown): string | null => (typeof v === "string" ? v.replace(CONTROL, "").replace(/\s+/g, " ").trim() : null)

export type ParsedCoachApplication = { kind: "application"; value: CoachApplication } | { kind: "bot" } | null

/** The application in a request body, "bot" for a filled trap field, or null when it is not one. */
export function parseCoachApplication(body: unknown): ParsedCoachApplication {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null
  const b = body as Record<string, unknown>
  if (typeof b.hp === "string" && b.hp !== "") return { kind: "bot" }
  if (b.consent !== COACH_WORDING_ID) return null
  if (b.adult !== true) return null
  const name = clean(b.name)
  const why = clean(b.why)
  const quitting = typeof b.quitting === "string" ? b.quitting : null
  if (!name || name.length > 80) return null
  if (!why || why.length > 500) return null
  if (!quitting || !COACH_QUIT_CHOICES.includes(quitting)) return null
  return { kind: "application", value: { name, quitting, why } }
}
