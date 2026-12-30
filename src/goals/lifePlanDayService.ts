/**
 * THE DAY HALF, TRANSLATED AND CHECKED — WITHOUT A DATABASE OR A BROWSER.
 *
 * Everything the day route decides, as pure functions, for the same reason
 * `lifePlanSync` is pure: every way this goes wrong is a way somebody loses
 * writing they cannot get back, and a rule that lives inside a route is a rule
 * nobody can test against its cases.
 *
 * The route is the thin part. It resolves who is asking, hands the work here,
 * and turns a refusal into a status code.
 */

import type { DayPatch, DayRows } from "@/src/db/lifePlanDayTypes"
import { daysBetweenDateKeys } from "@/src/shared/dateUtils"
import type { NsPlan } from "./types"

/** The five maps the flow keeps, as `NsPlan` holds them. */
export interface DayRecord {
  /** Date to area id to 0-10. */
  daily: Record<string, Record<string, number>>
  /** Date to the ids ticked that day. */
  logged: Record<string, string[]>
  /** Date to the line about the day. */
  notes: Record<string, string>
  /** Date to question id to what was written. */
  journal: Record<string, Record<string, string>>
  /**
   * Date to box (or goal) id to the number written (Plans/life-plan-rebuild.md,
   * Phase 6). Optional: a record made before Phase 6 has none.
   */
  numbers?: Record<string, Record<string, number>>
}

export const DAY_LIMITS = {
  /** Matches `life_plan_days.note` and `life_plan_day_journal.body`. */
  text: 100_000,
  /** Matches `life_plan_day_journal.asked`. */
  asked: 500,
  /** Matches `life_plan_nodes.local_id` and the journal's own shape check. */
  localId: 80,
  /** Matches `life_plan_day_numbers.value`. */
  number: 1_000_000_000,
} as const

const LOCAL_ID = /^[A-Za-z0-9_:.-]+$/
const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar day, rejecting the 31st of February rather than storing it. */
export function isCalendarDay(value: string): boolean {
  if (!CALENDAR_DAY.test(value)) return false
  const [y, m, d] = value.split("-").map(Number)
  const at = new Date(Date.UTC(y, m - 1, d))
  return at.getUTCFullYear() === y && at.getUTCMonth() === m - 1 && at.getUTCDate() === d
}

/**
 * May this day be written?
 *
 * **Past days stay writable.** Back-filling the day you forgot is a real thing
 * people do, and refusing it would make the app disagree with the person about
 * their own week. What is refused is a day AHEAD of the account's own calendar:
 * that is not somebody catching up, it is a clock disagreeing, and storing it
 * would put a tick under a date the person never lived.
 *
 * Tomorrow is allowed by one day deliberately — a tab open across midnight in a
 * zone ahead of the account's is the common case, not an attack.
 */
export function dayIsWritable(date: string, accountToday: string): boolean {
  if (!isCalendarDay(date) || !isCalendarDay(accountToday)) return false
  // Counted with the one helper that already knows how to subtract two calendar
  // keys without a second timezone getting a vote. The first draft of this did
  // its own `Date.UTC` arithmetic and ended on `toISOString().slice(0, 10)`,
  // which is the same mistake `toISOString().split("T")[0]` is banned for.
  return daysBetweenDateKeys(accountToday, date) <= 1
}

/**
 * The plan ids in this patch that the account has never heard of.
 *
 * Ratings and ticks name a row in the plan and must resolve to one, or the
 * write is meaningless. The JOURNAL is deliberately excluded: its whole design
 * is that an answer outlives the question, so an id the plan no longer has is
 * expected there rather than an error.
 *
 * Returned rather than thrown so the route can answer with the list — the
 * browser's cure is to save the plan and try once more, and it can only do that
 * if it is told which ids were missing.
 */
export function unknownIds(patch: DayPatch, ids: Map<string, string>): string[] {
  // A CLEAR NAMES NOTHING THAT HAS TO EXIST. Its row went with its part when
  // the part was removed (the database cascades), so a part taken out with a
  // rating, tick or number on it left a clear the account could never accept,
  // and every day save after it failed (found in the Phase 6 code review).
  const named = [
    ...Object.entries(patch.ratings ?? {}).filter(([, v]) => v !== null).map(([k]) => k),
    ...Object.entries(patch.ticks ?? {}).filter(([, v]) => v).map(([k]) => k),
    ...Object.entries(patch.numbers ?? {}).filter(([, v]) => v !== null).map(([k]) => k),
  ]
  return [...new Set(named.filter((id) => !ids.has(id)))]
}

/** Why this patch cannot be stored, in the app's own words. Empty when it can. */
export function whyNotWritable(patch: DayPatch, accountToday: string): string {
  if (!isCalendarDay(patch.date)) return "That is not a day."
  if (!dayIsWritable(patch.date, accountToday)) return "That day is ahead of your calendar."

  if (patch.note != null && patch.note.length > DAY_LIMITS.text) {
    return "That note is too long to save. Shorten it and it will go."
  }
  for (const [id, body] of Object.entries(patch.journal ?? {})) {
    if (body.length > DAY_LIMITS.text) return "That entry is too long to save. Shorten it and it will go."
    if (!LOCAL_ID.test(id) || id.length > DAY_LIMITS.localId) return "Something in this plan has an id it cannot be saved under."
  }
  for (const value of Object.values(patch.ratings ?? {})) {
    if (value === null) continue
    if (!Number.isInteger(value) || value < 0 || value > 10) return "A rating is a whole number from 0 to 10."
  }
  for (const value of Object.values(patch.numbers ?? {})) {
    if (value === null) continue
    if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > DAY_LIMITS.number) {
      return "That number cannot be saved. Use digits, up to a billion."
    }
  }
  return ""
}

/**
 * Trim the question's words to what the column will take.
 *
 * Cut rather than refused: the words are a label for an answer somebody has
 * already written, and losing the answer because its question was long would be
 * the tail wagging the dog. The answer itself is refused when it is too long,
 * because that is the thing they wrote.
 */
export function fitAsked(asked: Record<string, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [id, words] of Object.entries(asked ?? {})) out[id] = words.slice(0, DAY_LIMITS.asked)
  return out
}

/**
 * The rows, as the five maps the flow works in.
 *
 * A tick or a rating whose node has since been deleted is dropped here: the
 * database has already cascaded those away, and one that survives is a row
 * pointing at nothing. A JOURNAL entry is never dropped — it keys on the plan's
 * own id, and an entry whose question is gone is exactly what `journalArchive`
 * is built to show.
 */
export function dayRowsToRecord(rows: DayRows, localIdFor: Map<string, string>): DayRecord {
  const dateOf = new Map(rows.days.map((d) => [d.id, d.on_date]))
  const record = emptyDayRecord()
  const numbers = record.numbers

  for (const day of rows.days) if (day.note.trim()) record.notes[day.on_date] = day.note

  for (const r of rows.ratings) {
    const date = dateOf.get(r.day_id)
    const area = localIdFor.get(r.area_id)
    if (!date || !area) continue
    record.daily[date] = { ...(record.daily[date] ?? {}), [area]: r.rating }
  }

  for (const t of rows.ticks) {
    const date = dateOf.get(t.day_id)
    const local = localIdFor.get(t.node_id)
    if (!date || !local) continue
    record.logged[date] = [...(record.logged[date] ?? []), local]
  }

  for (const j of rows.journal) {
    const date = dateOf.get(j.day_id)
    if (!date || !j.body.trim()) continue
    record.journal[date] = { ...(record.journal[date] ?? {}), [j.local_id]: j.body }
  }

  for (const n of rows.numbers ?? []) {
    const date = dateOf.get(n.day_id)
    const local = localIdFor.get(n.node_id)
    if (!date || !local) continue
    // NUMERIC comes back from PostgREST as a number, but a string is not ruled out.
    const value = Number(n.value)
    if (!Number.isFinite(value)) continue
    numbers[date] = { ...(numbers[date] ?? {}), [local]: value }
  }

  return record
}

/** A day record holding nothing: the one shape every "no days" starts from. */
export function emptyDayRecord(): Required<DayRecord> {
  return { daily: {}, logged: {}, notes: {}, journal: {}, numbers: {} }
}

/** Whether a day record holds anything at all — the import's whole question. */
export function recordIsEmpty(record: DayRecord): boolean {
  return (
    Object.keys(record.daily).length === 0 &&
    Object.keys(record.logged).length === 0 &&
    Object.keys(record.notes).length === 0 &&
    Object.keys(record.journal).length === 0 &&
    Object.keys(record.numbers ?? {}).length === 0
  )
}

/**
 * One patch per day, for sending a whole browser record to the account once.
 *
 * The import is the only caller: every other write is one day, because one day
 * is what a person changes. Sorted so a partial failure stops at a knowable
 * point rather than leaving a random half of the year behind.
 */
export function recordToPatches(record: DayRecord): DayPatch[] {
  const dates = new Set([
    ...Object.keys(record.daily),
    ...Object.keys(record.logged),
    ...Object.keys(record.notes),
    ...Object.keys(record.journal),
    ...Object.keys(record.numbers ?? {}),
  ])
  return [...dates].sort().map((date) => {
    const patch: DayPatch = { date }
    if (record.notes[date] !== undefined) patch.note = record.notes[date]
    if (record.daily[date]) patch.ratings = { ...record.daily[date] }
    if (record.logged[date]) patch.ticks = Object.fromEntries(record.logged[date].map((id) => [id, true]))
    if (record.journal[date]) patch.journal = { ...record.journal[date] }
    if (record.numbers?.[date]) patch.numbers = { ...record.numbers[date] }
    return patch
  })
}

/**
 * WHAT CHANGED BETWEEN TWO DAY RECORDS, as one patch per day that moved.
 *
 * The flow does not know which day a keystroke belonged to — every day mutator
 * goes through one `setPlan`, and the day maps come out the other side whole.
 * So the change is found by comparing, the same way the plan save compares a
 * fingerprint rather than trusting an effect to have fired for the right reason.
 *
 * **A REMOVAL IS A CHANGE, and it has to be said out loud.** The route's rule is
 * that absent is not null: a patch that simply omits a rating leaves the stored
 * one alone. So a rating taken away becomes an explicit `null`, a tick taken
 * back becomes `false`, and an emptied answer becomes `""`. Diffing without
 * this would make "I cleared that" indistinguishable from "I did not mention
 * it" — and the cell would quietly come back on the next device.
 */
/**
 * THE ACCOUNT'S DAYS ARRIVED WHILE SOMEBODY WAS USING THE SCREEN.
 *
 * The load reads the plan and the day half, and the page is tickable before
 * that read lands — it draws the browser's own copy first, which is the whole
 * point of keeping one. So there is a window, about a second on a fast laptop
 * and much longer on a phone, in which a tap lands on a screen whose data is
 * about to be replaced.
 *
 * It WAS replaced, wholesale: `setPlan(withDays)` overwrote the day half with
 * the account's. Untick something in that window and the box answered the tap,
 * then flipped back a second later, and **nothing was ever sent** — the account
 * kept the tick and the next load brought it back. Driven at phone width and
 * watched: screen unticked at t+0, ticked again at t+1s, zero requests. The
 * same window loses a tick, a rating, a day note and a journal line, and none
 * of them says anything on screen.
 *
 * So the account's copy is the base and the person's edits are re-applied ON
 * TOP, cell by cell rather than map by map: taking their whole day half instead
 * would delete days another device had written that this browser has never
 * seen. `patchesBetween` then sees the difference and says it out loud, which is
 * how the removal finally reaches the account.
 *
 * `atLoad` is what this browser held when the read began; `now` is what it holds
 * after the person touched it. A cell that differs between those two is theirs.
 */
export function keepEditsMadeWhileLoading(
  account: DayRecord,
  atLoad: DayRecord,
  now: DayRecord,
  /**
   * The ids whose number is a COUNT (a goal's "Log one", Q4): what was logged
   * in the window is added to the account's count rather than written over it,
   * so a count another device made meanwhile is kept. The result is still a
   * plain number, sent as one: a retried save cannot count twice.
   */
  counted: ReadonlySet<string> = new Set(),
): DayRecord {
  const merged: Required<DayRecord> = {
    daily: { ...account.daily },
    logged: { ...account.logged },
    notes: { ...account.notes },
    journal: { ...account.journal },
    numbers: { ...(account.numbers ?? {}) },
  }

  const dates = new Set([
    ...Object.keys(atLoad.daily), ...Object.keys(now.daily),
    ...Object.keys(atLoad.logged), ...Object.keys(now.logged),
    ...Object.keys(atLoad.notes), ...Object.keys(now.notes),
    ...Object.keys(atLoad.journal), ...Object.keys(now.journal),
    ...Object.keys(atLoad.numbers ?? {}), ...Object.keys(now.numbers ?? {}),
  ])

  for (const date of dates) {
    if ((atLoad.notes[date] ?? "") !== (now.notes[date] ?? "")) {
      const text = now.notes[date] ?? ""
      if (text) merged.notes[date] = text
      else delete merged.notes[date]
    }

    // Ratings and journal answers are keyed per cell, so only the cells that
    // moved are carried across — a rating cleared in the window is a deletion
    // and has to survive as one.
    for (const [map, from, to] of [
      ["daily", atLoad.daily[date] ?? {}, now.daily[date] ?? {}],
      ["journal", atLoad.journal[date] ?? {}, now.journal[date] ?? {}],
      ["numbers", atLoad.numbers?.[date] ?? {}, now.numbers?.[date] ?? {}],
    ] as const) {
      const ids = new Set([...Object.keys(from), ...Object.keys(to)])
      for (const id of ids) {
        if (from[id as keyof typeof from] === to[id as keyof typeof to]) continue
        const row = { ...((merged[map] as Record<string, Record<string, never>>)[date] ?? {}) }
        if (map === "numbers" && counted.has(id)) {
          const added = ((to[id as keyof typeof to] as number | undefined) ?? 0) - ((from[id as keyof typeof from] as number | undefined) ?? 0)
          const total = Math.max(0, ((row[id] as number | undefined) ?? 0) + added)
          if (total > 0) row[id] = total as never
          else delete row[id]
          if (Object.keys(row).length > 0) (merged[map] as Record<string, unknown>)[date] = row
          else delete (merged[map] as Record<string, unknown>)[date]
          continue
        }
        const value = to[id as keyof typeof to]
        if (value === undefined) delete row[id]
        else row[id] = value as never
        if (Object.keys(row).length > 0) (merged[map] as Record<string, unknown>)[date] = row
        else delete (merged[map] as Record<string, unknown>)[date]
      }
    }

    // A tick is a membership, so the two directions are computed rather than the
    // list being taken whole: this browser must not remove a tick another device
    // made on the same day and this one has never seen.
    const was = new Set(atLoad.logged[date] ?? [])
    const is = new Set(now.logged[date] ?? [])
    const added = [...is].filter((id) => !was.has(id))
    const removed = [...was].filter((id) => !is.has(id))
    if (added.length > 0 || removed.length > 0) {
      const keep = (merged.logged[date] ?? []).filter((id) => !removed.includes(id))
      const next = [...new Set([...keep, ...added])]
      if (next.length > 0) merged.logged[date] = next
      else delete merged.logged[date]
    }
  }

  return merged
}

/**
 * `record` with one patch applied: what the account holds once it has accepted
 * that patch. The day save acknowledges patch by patch with it, so a save that
 * is refused for one day does not make the others look unsaved, and one that
 * lands late never resets the baseline to older data.
 */
export function recordAfterPatch(record: DayRecord, patch: DayPatch): DayRecord {
  const { date } = patch
  /** `map` with `key` set to `value`, or left out when `value` is empty. */
  const put = <T,>(map: Record<string, T>, key: string, value: T | undefined): Record<string, T> => {
    const rest = Object.fromEntries(Object.entries(map).filter(([k]) => k !== key))
    return value === undefined ? rest : { ...rest, [key]: value }
  }
  const emptyOr = <T extends object>(day: T): T | undefined => (Object.keys(day).length > 0 ? day : undefined)

  let { daily, logged, notes, journal } = record
  let numbers = record.numbers ?? {}
  if (patch.note !== undefined) {
    notes = put(notes, date, patch.note === null || patch.note === "" ? undefined : patch.note)
  }
  if (patch.ratings) {
    const day = { ...(daily[date] ?? {}) }
    for (const [id, v] of Object.entries(patch.ratings)) Object.assign(day, { [id]: v })
    daily = put(daily, date, emptyOr(Object.fromEntries(Object.entries(day).filter(([, v]) => v !== null)) as Record<string, number>))
  }
  if (patch.ticks) {
    const ticks = patch.ticks
    const kept = (logged[date] ?? []).filter((id) => ticks[id] === undefined)
    const added = Object.entries(ticks).filter(([, on]) => on).map(([id]) => id)
    const day = [...kept, ...added]
    logged = put(logged, date, day.length > 0 ? day : undefined)
  }
  if (patch.journal) {
    const day = { ...(journal[date] ?? {}), ...patch.journal }
    journal = put(journal, date, emptyOr(Object.fromEntries(Object.entries(day).filter(([, text]) => text !== ""))))
  }
  if (patch.numbers) {
    const day = { ...(numbers[date] ?? {}), ...patch.numbers }
    numbers = put(numbers, date, emptyOr(Object.fromEntries(Object.entries(day).filter(([, v]) => v !== null)) as Record<string, number>))
  }
  return { daily, logged, notes, journal, numbers }
}

/** Two texts written for the same line on two devices: the longer when it holds the other, else one under the other. */
function bothTexts(theirs: string, mine: string): string {
  if (theirs.includes(mine)) return theirs
  return mine.includes(theirs) ? mine : `${theirs}\n\n${mine}`
}

/**
 * DAY EDITS THE ACCOUNT NEVER CONFIRMED, laid on what it holds now, cell by cell.
 *
 * `base` is what the account held when they were made. A cell nobody else touched takes the edit. Where another device
 * wrote too, both texts are kept, a clear never removes the other one's words, and two different numbers are a question
 * (`clashes`, this side's numbers) with the account's shown meanwhile.
 */
export function layDayPatches(patches: DayPatch[], base: DayRecord, account: DayRecord): { record: DayRecord; clashes: DayPatch[] } {
  let record = account
  const clashes: DayPatch[] = []
  for (const patch of patches) {
    const { date } = patch
    const lay: DayPatch = { date }
    const clash: DayPatch = { date }
    const text = (mine: string, was: string, now: string): string => (now === was || now === "" ? mine : mine === "" ? now : bothTexts(now, mine))
    if (patch.note !== undefined) lay.note = text(patch.note ?? "", base.notes[date] ?? "", record.notes[date] ?? "")
    if (patch.journal) {
      lay.journal = Object.fromEntries(Object.entries(patch.journal).map(([id, mine]) => [id, text(mine, base.journal[date]?.[id] ?? "", record.journal[date]?.[id] ?? "")]))
    }
    if (patch.ticks) lay.ticks = patch.ticks
    for (const [key, was, now] of [
      ["ratings", base.daily[date], record.daily[date]],
      ["numbers", base.numbers?.[date], record.numbers?.[date]],
    ] as const) {
      for (const [id, mine] of Object.entries(patch[key] ?? {})) {
        if (now?.[id] === was?.[id] || now?.[id] === undefined) lay[key] = { ...lay[key], [id]: mine }
        else if (mine !== null && mine !== now[id]) clash[key] = { ...clash[key], [id]: mine }
      }
    }
    record = recordAfterPatch(record, lay)
    if (clash.ratings || clash.numbers) clashes.push(clash)
  }
  return { record, clashes }
}

/** `record` on these dates only. */
export function daysOn(record: DayRecord, dates: string[]): DayRecord {
  const pick = <T,>(map: Record<string, T> | undefined) => Object.fromEntries(Object.entries(map ?? {}).filter(([d]) => dates.includes(d)))
  return { daily: pick(record.daily), logged: pick(record.logged), notes: pick(record.notes), journal: pick(record.journal), numbers: pick(record.numbers) }
}

/** Every id a part of the plan has, whatever kind of part it is. */
function idsInPlan(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) for (const v of value) idsInPlan(v, into)
  else if (value && typeof value === "object") {
    const id = (value as { id?: unknown }).id
    if (typeof id === "string") into.add(id)
    for (const v of Object.values(value)) idsInPlan(v, into)
  }
  return into
}

/**
 * What the account still has to be told about this plan's days.
 *
 * REMOVING A PART IS NOT CLEARING ITS HISTORY. The plan on screen drops a removed area's ratings, a removed
 * goal's numbers and a removed step's ticks with it, so a plain comparison reads each of them as a clear and
 * would delete them on the account, which keeps them with the archived part. A clear is sent only for a part
 * the plan still has.
 */
export function patchesForPlan(before: DayRecord, plan: NsPlan): DayPatch[] {
  const live = idsInPlan([plan.areas, plan.goals, plan.routines, plan.fields, plan.experiences, plan.subSteps])
  const keep = <T,>(map: Record<string, T> | undefined, isClear: (v: T) => boolean) => {
    const left = Object.entries(map ?? {}).filter(([id, v]) => !isClear(v) || live.has(id))
    return left.length > 0 ? (Object.fromEntries(left) as Record<string, T>) : undefined
  }
  return patchesBetween(before, recordOf(plan)).flatMap((p) => {
    const { ratings, ticks, numbers, ...rest } = p
    const out: DayPatch = { ...rest }
    const r = keep(ratings, (v) => v === null)
    const t = keep(ticks, (v) => !v)
    const n = keep(numbers, (v) => v === null)
    if (r) out.ratings = r
    if (t) out.ticks = t
    if (n) out.numbers = n
    return Object.keys(out).length > 1 ? [out] : []
  })
}

export function patchesBetween(before: DayRecord, after: DayRecord): DayPatch[] {
  const dates = new Set([
    ...Object.keys(before.daily), ...Object.keys(after.daily),
    ...Object.keys(before.logged), ...Object.keys(after.logged),
    ...Object.keys(before.notes), ...Object.keys(after.notes),
    ...Object.keys(before.journal), ...Object.keys(after.journal),
    ...Object.keys(before.numbers ?? {}), ...Object.keys(after.numbers ?? {}),
  ])

  const patches: DayPatch[] = []
  for (const date of [...dates].sort()) {
    const patch: DayPatch = { date }
    let moved = false

    const noteWas = before.notes[date] ?? ""
    const noteNow = after.notes[date] ?? ""
    if (noteWas !== noteNow) {
      patch.note = noteNow
      moved = true
    }

    const ratingsWas = before.daily[date] ?? {}
    const ratingsNow = after.daily[date] ?? {}
    const ratings: Record<string, number | null> = {}
    for (const id of new Set([...Object.keys(ratingsWas), ...Object.keys(ratingsNow)])) {
      const now = ratingsNow[id]
      if (ratingsWas[id] === now) continue
      ratings[id] = now === undefined ? null : now
    }
    if (Object.keys(ratings).length > 0) {
      patch.ratings = ratings
      moved = true
    }

    const tickedWas = new Set(before.logged[date] ?? [])
    const tickedNow = new Set(after.logged[date] ?? [])
    const ticks: Record<string, boolean> = {}
    for (const id of new Set([...tickedWas, ...tickedNow])) {
      if (tickedWas.has(id) === tickedNow.has(id)) continue
      ticks[id] = tickedNow.has(id)
    }
    if (Object.keys(ticks).length > 0) {
      patch.ticks = ticks
      moved = true
    }

    const wroteWas = before.journal[date] ?? {}
    const wroteNow = after.journal[date] ?? {}
    const journal: Record<string, string> = {}
    for (const id of new Set([...Object.keys(wroteWas), ...Object.keys(wroteNow)])) {
      const now = wroteNow[id] ?? ""
      if ((wroteWas[id] ?? "") === now) continue
      journal[id] = now
    }
    if (Object.keys(journal).length > 0) {
      patch.journal = journal
      moved = true
    }

    const numbersWas = before.numbers?.[date] ?? {}
    const numbersNow = after.numbers?.[date] ?? {}
    const numbers: Record<string, number | null> = {}
    for (const id of new Set([...Object.keys(numbersWas), ...Object.keys(numbersNow)])) {
      const now = numbersNow[id]
      if (numbersWas[id] === now) continue
      numbers[id] = now === undefined ? null : now
    }
    if (Object.keys(numbers).length > 0) {
      patch.numbers = numbers
      moved = true
    }

    if (moved) patches.push(patch)
  }
  return patches
}

/** The day half of a plan, as the record this module works in. */
export function recordOf(plan: {
  daily: DayRecord["daily"]
  logged: DayRecord["logged"]
  notes: DayRecord["notes"]
  journal: DayRecord["journal"]
  numbers?: DayRecord["numbers"]
}): DayRecord {
  return { daily: plan.daily, logged: plan.logged, notes: plan.notes, journal: plan.journal, numbers: plan.numbers ?? {} }
}

