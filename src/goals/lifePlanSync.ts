/**
 * WHICH COPY OF THE PLAN WINS, DECIDED WITHOUT A NETWORK OR A BROWSER.
 *
 * The flow has had exactly one copy of the plan since it was written: a lump of
 * JSON in `localStorage`. This is the moment it gets a second one, and every
 * way that goes wrong is a way somebody loses work they cannot get back. So the
 * decision is a pure function over what both sides hold, tested against the
 * cases rather than reasoned about at a call site.
 *
 * ----------------------------------------------------------------------------
 * THE FOUR RULES, and what each costs if it is wrong.
 *
 * 1. **A plan WITH SOMETHING IN IT on the account always wins.** If the server
 *    holds a written plan, the browser copy is a stale cache and is not
 *    imported over it.
 *    *If wrong:* signing in on an old laptop overwrites months of work done
 *    since, with no warning and nothing to restore from.
 *
 *    "With something in it" rather than "exists", because the flow creates a
 *    plan ROW the first time it loads anywhere. Opening Life Mastery once on a
 *    phone would otherwise put an empty plan on the account, and this rule
 *    would then protect it forever — the laptop holding four years of work
 *    could never import. An untouched plan is the twelve default areas and
 *    nothing written, so importing over it loses nothing.
 *
 * 2. **The browser copy is imported whenever the account holds NOTHING WRITTEN.**
 *    Not "once" — whenever. There is no marker and no counter.
 *    *If wrong:* the account keeps an empty shell while the browser holds four
 *    years of work, and rule 1 then protects the shell forever.
 *
 *    **This used to be "once", recorded by a marker in `localStorage`, and the
 *    marker lost a plan.**
 *    The flow wrote it BEFORE the upload (deliberately: a marker lost after a
 *    half-successful save would import everything a second time). But the
 *    upload is a separate effect four seconds later, so closing the tab in
 *    between left a marker saying "done" beside an EMPTY plan row — and the
 *    next load read that empty row as the account's answer and wrote it over
 *    the real plan in the browser. Proved by running it: `decideOnLoad`
 *    returned `use-server` with `northStar: ""` against a browser holding a
 *    written plan.
 *
 *    So the marker is gone and the question is asked of the rows themselves:
 *    has anybody written anything into the account's plan? If not, this
 *    browser's copy may go in, however many times it takes to land.
 *
 *    **What that costs, stated because it is a real trade and not a free fix.**
 *    An account somebody deliberately emptied also holds nothing written, so
 *    opening an old device afterwards re-imports the plan they threw away. That
 *    is a resurrection, and the cure is to clear it again; the marker's failure
 *    was a deletion, and there was no cure. `revision` was tried as a way to
 *    tell the two apart and does not work: a phone that merely renames an area
 *    saves — `planIsUntouched` counts areas, `planHasNothingWritten` does not —
 *    so a real account can sit at revision 1 with nothing written, and keying on
 *    revision would block the very import this rule exists for. The durable fix
 *    is for "start over" to stamp the row as deliberately cleared; until then,
 *    the smaller loss wins.
 *
 * 3. **A failed read NEVER leads to a write.** If the account's plan could not
 *    be fetched, the flow stays on the browser copy and saves nothing.
 *    *If wrong:* one flaky request makes the app treat an unreachable plan as
 *    an absent one, and the next autosave replaces the real plan with whatever
 *    this browser happened to hold.
 *
 * 4. **An untouched plan is never imported.** A browser that opened the flow
 *    and left has the default twelve areas and nothing else; that is not a
 *    plan and must not become the account's.
 *    *If wrong:* opening the page on a friend's phone writes an empty plan to
 *    the account, and rule 1 then protects it.
 */

import type { NsPlan } from "./types"
import { planIsUntouched } from "./northStarService"
import type { NsPlan as Plan } from "./types"
import { mergeDayRecord } from "./lifePlanMapper"

/**
 * The key the one-time import used to be recorded under.
 *
 * Kept only so the flow can CLEAR it. Rule 2 is now answered by the rows
 * themselves, and this key is left in nobody's browser to be found and believed
 * by a later version of this file. Nothing reads it.
 */
export const LIFE_PLAN_IMPORTED_KEY = "life-plan-imported-v1"

/**
 * How long after you stop typing the flow saves.
 *
 * It lived in `planSnapshotClient` until that file was deleted on 2026-09-24,
 * which made a research mirror the owner of the timing for the two saves that
 * actually keep your work. It belongs here, next to the rules those saves obey.
 */
export const SAVE_DEBOUNCE_MS = 4000

/** What the flow should do once both copies are in hand. */
export type SyncDecision =
  /** The account has a plan. Use it; it is the truth. */
  | { kind: "use-server"; plan: NsPlan; revision: number }
  /** The account holds nothing written and this browser holds a real plan. Send it. */
  | { kind: "import-browser"; plan: NsPlan }
  /** Nothing to import and nothing to load: the account starts empty. */
  | { kind: "start-empty"; revision: number }
  /** Something is unknown, so nothing is written. The flow works offline. */
  | { kind: "stay-local"; reason: string }

export interface SyncInputs {
  /** The plan on the account, null when it has none, undefined when unknown. */
  server: { plan: NsPlan | null; revision: number } | undefined
  /** What this browser holds, if anything. */
  browser: NsPlan | null
}

/**
 * Has anybody WRITTEN anything into this plan?
 *
 * Deliberately not `planIsUntouched`, which is a different question asked for a
 * different reason — it decides whether to greet a first-time visitor with our
 * template under the heading "Your plan", and it counts the seeded areas and
 * routines as evidence. A plan read back from the database can legitimately
 * differ in routine count from the seed, and `planIsUntouched` then calls it
 * touched; using it here let an empty account shell masquerade as real work and
 * block the import of a browser holding years of it. Found by driving it.
 *
 * So this asks only about things a PERSON put there, and ignores the seeded
 * scaffolding entirely.
 */
export function planHasNothingWritten(plan: Plan): boolean {
  return (
    !plan.northStar.trim() &&
    plan.goals.length === 0 &&
    plan.experiences.length === 0 &&
    plan.values.length === 0 &&
    plan.currentValues.length === 0 &&
    plan.seasonFocusId == null &&
    plan.seasonAreaIds.length === 0 &&
    // The one thing, in the season since Phase 3 of Plans/life-plan-rebuild.md.
    !(plan.season?.sentence ?? "").trim() &&
    (plan.pastSeasons ?? []).length === 0 &&
    (plan.reviews ?? []).length === 0 &&
    // A box somebody made is something written, and a number box's days hang
    // off it: a plan holding only boxes must not be replaced by an import
    // (Phase 6 code review).
    (plan.fields ?? []).length === 0 &&
    Object.keys(plan.review).length === 0 &&
    Object.values(plan.answers).every((v) => !v.trim()) &&
    Object.values(plan.rungs).every((v) => !v.trim())
  )
}

/**
 * THE FIELDS THE WHOLE-PLAN SAVE ACTUALLY SENDS.
 *
 * `NsPlan` minus the six the mapper never emits: the five day maps, which have
 * their own tables and their own route, and `updatedAt`, which the server
 * stamps. Listed rather than derived by omission so that a new field on `NsPlan`
 * has to be put in one list or the other deliberately — the last test in
 * `tests/unit/goals/lifePlanSync.test.ts` fails when one is in neither.
 */
export const SENT_PLAN_FIELDS = [
  "version", "horizonYears", "northStar", "northStarStartedOn", "pastNorthStars", "season", "pastSeasons", "reviews", "rungs", "areas", "routines", "goals",
  "review", "answers", "currentValues", "values", "priorityIds", "seasonFocusId",
  "seasonAreaIds", "experiences", "fields", "subSteps", "seq",
] as const

/** The five day maps plus the server's own stamp: present on the plan, never sent. */
export const UNSENT_PLAN_FIELDS = ["daily", "logged", "notes", "journal", "numbers", "updatedAt"] as const

/**
 * What the save would send, as text, so a caller can tell "nothing changed".
 *
 * A fixed field order rather than `JSON.stringify(plan)`, because every mutator
 * builds its result by spreading — `{ ...plan, logged }` moves `logged` to the
 * end — so key order shifts on edits that change nothing the server sees.
 *
 * WHY THIS EXISTS AT ALL: ticking a routine step changes `plan.logged`, which is
 * not sent, but it does produce a new plan object. The save effect fired on that
 * and PUT a body identical to the last one, and the save (then `save_life_plan`) bumped the
 * revision unconditionally — so ticking a morning routine made every other
 * device's next save fail as stale.
 */
export function sendableFingerprint(plan: Plan): string {
  return JSON.stringify(SENT_PLAN_FIELDS.map((key) => plan[key]))
}

/**
 * THE PLAN HALF, WHEN THE ACCOUNT ANSWERS.
 *
 * The page opens on this browser's copy and can be edited before the
 * account's read lands. That read then replaced the plan whole, so an edit
 * made in that moment (a goal added, a north star typed) was undone on screen
 * about a second later and never sent. Found in Phase 5 of
 * Plans/life-plan-rebuild.md, where a review typed straight away was lost.
 *
 * KEPT ONLY WHEN IT IS SAFE TO KEEP: the edits sit on the copy the page opened
 * with, and the account holds that same copy, so the edited plan IS the
 * account's plan plus the edits, and the save then sends them. In every other
 * case (another device changed the plan since; the page opened with no copy
 * and the account holds a written plan) the account's plan is taken, as before: merging two different plans field
 * by field is how parts get lost.
 */
export function planHalfAfterLoad(current: Plan, openedWith: Plan | null, account: Plan): Plan {
  // No copy: the page opened on a blank plan. An edit on that blank is kept
  // only when the account holds nothing written either (a new account, or a
  // shell opened once), so it is the account's plan plus the edit. Over a
  // written account it is not, and the page does not show the blank to edit
  // while it waits (NorthStarFlow, `openedBlank`).
  if (!openedWith) return planHasNothingWritten(account) && !planHasNothingWritten(current) ? current : account
  const opened = sendableFingerprint(openedWith)
  if (sendableFingerprint(current) === opened) return account
  if (sendableFingerprint(account) !== opened) return account
  return current
}

export function decideOnLoad({ server, browser }: SyncInputs): SyncDecision {
  // Rule 3, first, because every other rule assumes the read succeeded.
  if (server === undefined) {
    return { kind: "stay-local", reason: "Your plan could not be reached, so nothing has been saved." }
  }

  // Rule 1. The day half is not on the server until Phase 2, so it comes from
  // this browser — otherwise the server's four empty maps would be written over
  // a year of ticks, notes and journal on the first load.
  if (server.plan && !planHasNothingWritten(server.plan)) {
    return { kind: "use-server", plan: mergeDayRecord(server.plan, browser), revision: server.revision }
  }

  // Rules 2 and 4. Rule 1 did not fire, so the account holds nothing written —
  // a new account, a shell somebody opened once, or an import that was cut off
  // between creating the row and filling it. A real browser copy may go in, and
  // may go in again if it does not land.
  if (browser && !planIsUntouched(browser)) {
    return { kind: "import-browser", plan: browser }
  }

  // Nothing to import, but the account may still hold its untouched shell —
  // keep it rather than replacing it with another identical one.
  if (server.plan) {
    return { kind: "use-server", plan: mergeDayRecord(server.plan, browser), revision: server.revision }
  }

  return { kind: "start-empty", revision: server.revision }
}

/**
 * Whether a save may be sent at all.
 *
 * Saving is refused while the flow is on the local copy, which is rule 3 seen
 * from the other end: the read failed, so this browser does not know what it
 * would be overwriting.
 */
export function canSave(decision: SyncDecision | null, loaded: boolean): boolean {
  if (!loaded || !decision) return false
  return decision.kind !== "stay-local"
}

/**
 * THE ONE CASE WHERE A LINE IN THE FOOTER IS NOT ENOUGH.
 *
 * A failed read plus a browser holding nothing is the only combination where
 * this page shows a FIRST RUN to somebody who may have years on their account.
 * Every step is empty, every prompt invites them to begin, and the sentence
 * saying why sits in 11px at the bottom edge of the fold on a page four
 * thousand pixels long — measured, at desktop and at iPhone 14 width. Scroll
 * once and it is gone.
 *
 * What that costs, if they believe the page: they retype what they already
 * have. And it is not even kept — `canSave` refuses to save while the flow is on
 * the local copy, correctly, because this browser does not know what it would
 * be overwriting. So the work goes nowhere and the account's real plan replaces
 * it on the next load that succeeds.
 *
 * Which is why this is said at the top rather than the foot. The distinction it
 * carries is the one the whole sync design turns on: **could not be read is not
 * empty.**
 */
export const NOTHING_TO_SHOW =
  "This is not your plan — it could not be reached, so there is nothing to show. If you have written one it is still on your account. Nothing you write here will be saved while this says so, so reload rather than starting again."

/** What the person is told, in the app's own words. Empty when all is well. */
export function syncNotice(state: SyncState): string {
  switch (state) {
    case "stale":
      return "This plan changed on another device. Reload to see it. What you typed here is kept."
    case "offline":
      return "Your plan could not be reached. What you type is kept on this device. Reload to send it."
    case "failed":
      return "Not saved. Keep this page open; it retries."
    default:
      return ""
  }
}

export type SyncState = "unknown" | "saved" | "saving" | "failed" | "stale" | "offline"

/**
 * The revision to remember after a save or a read: never lower than the one
 * already held. A save that found nothing to send reports the revision it was
 * handed, which may be older than one a later save moved the page to, and
 * lowering it would make the next save quote a stale revision and be refused
 * as another device's (409), which stops the page saving for good.
 */
export function nextRevision(held: number, reported: number): number {
  return reported > held ? reported : held
}

/** The wait before the nth failed save in a row is tried again: 4 s, 8 s, 16 s, ... at most a minute. */
export function backoffMs(failures: number): number {
  return Math.min(60_000, SAVE_DEBOUNCE_MS * 2 ** Math.max(0, failures - 1))
}
