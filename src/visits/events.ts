/**
 * WHAT A PAGE MAY SEND TO THE VISITOR COUNT (`/api/visits`), CHECKED BEFORE ANYTHING IS STORED.
 *
 * His ask, 2026-12-22: see "how many went to the site, how many walked through each step, how long it took, where
 * they got stuck". A page sends batches of steps for one visit. Every part is matched against a narrow pattern, so
 * no typed text, email or answer can ride along: a screen's key ("ans:calm"), never its words.
 *
 * The visit's id is random and lives only in the page's memory (src/quit/page/js/09-count.js,
 * components/VisitCounter.tsx): nothing is stored on the visitor's phone.
 *
 * The stored line is "ms|kind|tool|place|what\n" (the column's own check in
 * supabase/migrations/20261222160000_site_visits.sql refuses anything else).
 */

export const VISITS_MAX_BYTES = 8192
export const MAX_STEPS_PER_BATCH = 60

/**
 * s screen shown · b went Back · x tapped a grey Next · h tab hidden · v tab visible again
 * o screen taller than the phone · a an action · p a page of the rest of the site
 */
export const STEP_KINDS = ["s", "b", "x", "h", "v", "o", "a", "p"] as const
export type StepKind = (typeof STEP_KINDS)[number]

export const VISIT_KINDS = ["quit", "site"] as const
export type VisitKind = (typeof VISIT_KINDS)[number]

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const TOOL = /^[a-z0-9]{0,20}$/
const PLACE = /^[a-z0-9/_:.-]{0,80}$/
const WHAT = /^[a-z0-9_:-]{0,40}$/
export const SRC = /^[a-z0-9-]{1,20}$/
const REF = /^[a-z0-9.-]{1,60}$/
const ADDICTION = /^[a-z]{1,20}$/
/** A tab open longer than about 27 hours sends nothing more. */
const MAX_MS = 99_999_999

export interface Step {
  ms: number
  kind: StepKind
  tool: string
  place: string
  what: string
}

export interface VisitBatch {
  id: string
  kind: VisitKind
  src: string | null
  ref: string | null
  addiction: string | null
  steps: Step[]
}

const str = (v: unknown, re: RegExp): string | null => (typeof v === "string" && re.test(v) ? v : null)

/** One step as the page sends it: [ms, kind, tool, place, what]. Null when any part is off. */
function parseStep(raw: unknown): Step | null {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 5) return null
  const [ms, kind, tool = "", place = "", what = ""] = raw as unknown[]
  if (typeof ms !== "number" || !Number.isInteger(ms) || ms < 0 || ms > MAX_MS) return null
  if (typeof kind !== "string" || !(STEP_KINDS as readonly string[]).includes(kind)) return null
  const t = str(tool, TOOL)
  const p = str(place, PLACE)
  const w = str(what, WHAT)
  if (t === null || p === null || w === null) return null
  return { ms, kind: kind as StepKind, tool: t, place: p, what: w }
}

/** A whole batch, or null. One bad step refuses the batch: a page of ours never sends one. */
export function parseVisitBatch(body: unknown): VisitBatch | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null
  const b = body as Record<string, unknown>
  const id = str(b.id, ID)
  if (!id) return null
  if (typeof b.kind !== "string" || !(VISIT_KINDS as readonly string[]).includes(b.kind)) return null
  if (!Array.isArray(b.steps) || b.steps.length === 0 || b.steps.length > MAX_STEPS_PER_BATCH) return null
  const steps: Step[] = []
  for (const raw of b.steps) {
    const s = parseStep(raw)
    if (!s) return null
    steps.push(s)
  }
  // The referrer arrives as a host name; anything else is dropped, not refused (a browser may send odd ones).
  const ref = typeof b.ref === "string" ? str(b.ref.toLowerCase().replace(/^www\./, ""), REF) : null
  return {
    id,
    kind: b.kind as VisitKind,
    src: b.src === undefined || b.src === null ? null : str(b.src, SRC),
    ref,
    addiction: b.addiction === undefined || b.addiction === null ? null : str(b.addiction, ADDICTION),
    steps,
  }
}

/** The lines the database stores for these steps. */
export function stepLines(steps: Step[]): string {
  return steps.map((s) => `${s.ms}|${s.kind}|${s.tool}|${s.place}|${s.what}\n`).join("")
}

/** Back from the stored text: lines that do not read are skipped. */
export function readStepLines(text: string): Step[] {
  const out: Step[] = []
  for (const line of text.split("\n")) {
    if (!line) continue
    const [ms, kind, tool, place, what] = line.split("|")
    const s = parseStep([Number(ms), kind, tool ?? "", place ?? "", what ?? ""])
    if (s) out.push(s)
  }
  return out
}
