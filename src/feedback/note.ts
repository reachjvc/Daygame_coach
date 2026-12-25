/**
 * WHAT A FEEDBACK NOTE MAY HOLD, BEFORE IT IS STORED (the flag: public/feedback.js; the route: app/api/feedback).
 *
 * Pure: the browser's body in, a clean note or null out. The database checks the same limits again
 * (supabase/migrations/20261225120000_feedback.sql), so a change here that loosens them fails there.
 */

export const FEEDBACK_KINDS = ["broken", "confusing", "idea", "like"] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]

/** What the form's chips say, by kind. One copy: the flag's form and his page both read it. */
export const KIND_LABELS: Record<FeedbackKind, string> = {
  broken: "Something's broken",
  confusing: "Confusing",
  idea: "Idea",
  like: "I like it",
}

export const FEEDBACK_MAX_BYTES = 8_000
export const BODY_MAX = 2000

export interface FeedbackNote {
  kind: FeedbackKind | null
  body: string
  email: string | null
  path: string
  screen: string | null
  tool: string | null
  device: "phone" | "tablet" | "computer" | null
  width: number | null
  height: number | null
  fromApp: boolean
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const str = (v: unknown): string => (typeof v === "string" ? v : "")
const size = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 10_000 ? v : null

/** The page's address as stored: no query, no fragment, only the signs the column takes, at most 200 characters. */
export function cleanPath(raw: unknown): string {
  const p = str(raw).split(/[?#]/)[0]!.replace(/[^A-Za-z0-9/_.-]/g, "").slice(0, 200)
  return p.startsWith("/") ? p : "/"
}

/** The kind of device from the screen's width (what the visitor sees, not the browser string, which is never kept). */
export function deviceOfWidth(width: number | null): FeedbackNote["device"] {
  if (width === null) return null
  return width < 600 ? "phone" : width < 1000 ? "tablet" : "computer"
}

/** The note to store, or null when it says nothing (no kind tapped, no words) or is not a note at all. */
export function parseFeedback(raw: unknown): FeedbackNote | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const kind = (FEEDBACK_KINDS as readonly string[]).includes(str(r.kind)) ? (r.kind as FeedbackKind) : null
  const body = str(r.body).trim().slice(0, BODY_MAX)
  if (!kind && !body) return null
  const email = str(r.email).trim().slice(0, 254)
  const screen = str(r.screen).replace(/\s+/g, " ").trim().slice(0, 80)
  const tool = str(r.tool).toLowerCase()
  const width = size(r.width)
  return {
    kind,
    body,
    email: EMAIL.test(email) ? email : null,
    path: cleanPath(r.path),
    screen: screen || null,
    tool: /^[a-z0-9]{1,20}$/.test(tool) ? tool : null,
    device: deviceOfWidth(width),
    width,
    height: size(r.height),
    fromApp: r.fromApp === true,
  }
}
