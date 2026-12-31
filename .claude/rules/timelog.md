---
paths:
  - "src/timetrack/**"
  - "tests/e2e/timelog-guard/**"
  - "tests/unit/timetrack/**"
---
# Time Log: his rules and the safety nets

His goal: "the Time Log stops getting worse without him knowing".

## His rules
- 2026-11-14: nothing changes on the PC unless it makes the PC better or more like the phone.
- 2026-11-14: pulling an entry's edge away leaves a gap; the neighbour does not stretch (PC too).
- 2026-11-14: the phone hides Week view, the money and team reports, Billable, the empty bell, the row ⋮ menu, Team and the footer.
- 2026-11-28: "it just looks buggy when i reopen it, because it continues for a split second the previous running thing,
  even if it was closed on another browser/device". Fixed 2026-12-02: `/time` reads the account's running timer on the server
  (`src/timetrack/openingProof.ts`). 2026-12-06 ("i also want to see the time running on the browser page, if i am on
  another page"; the page "takes longer to reload" and showed "Checking…" after every phone change): the first picture shows the
  account's timer whenever that read is fresh and this browser holds no unsent changes (`showAccountTimer`, a picture only);
  "Checking…" stays only when there is no fresh read or unsent changes. Stop is held either way. Every other app page shows the
  running timer as a chip and in the tab title (`TimerOnOtherPages`, `/api/timetrack/running`).
- Test lock (his yes 2026-11-28): a change to the guard tests needs an `Owner-approved:` line quoting his yes
  (`scripts/ci/timelog-lock.mjs`, run in CI). Since 2026-12-17 (his yes) the lock also covers `scripts/ci/timelog-affected.mjs`
  and its tests, which decide when the guard runs.
- Not planned, his rules or Toggl's: Undo of one delete; overlaps count twice; swipe right continues; the start sheet counts from
  opening; 5-minute gaps unmarked; Toggl's wording kept.

## What guards it (inside "E2E passed")
- `tests/e2e/timelog-guard/`: `stories.spec.ts` (his 10 everyday tasks; Claude's list until he checks it),
  `phone-pc-differences.spec.ts`, `reopen.spec.ts`, `audit-a1/a2/a3.spec.ts`. CI job `timelog-guard` (PC half in 3 shards).
- The guard and the photos run only when a change reaches the Time Log, and every night (his ask 2026-12-16: "why would those
  tests always be invoked if there was no changes to the time feature?"). `scripts/ci/timelog-affected.mjs` decides by following
  imports from the Time Log's pages and routes. The quit page, which it only links to, does not count (his yes, 2026-12-31). A new Time Log page or route outside its `ROUTE_DIRS`: add it there, with his yes
  (the file is locked).
- Screen photos in `tests/e2e/timelog-guard/photos/` (job `timelog-photos`; run with `bash scripts/timelog-photos.sh`).
- Clock traps: `tests/unit/timetrack/clock-traps/`.
- Open bugs are `test.fail` lines in those specs; delete the line when its bug is fixed.

## How to change it (Claude)
- A photo that must change on purpose: show him old next to new on a page; update (`--update-snapshots`) only after his yes.
  Never raise the 1% tolerance.
- Every fix: failing test first, then the fix; walk his everyday tasks at phone and PC size before "done".
- Before more Time Log work, read his notes and 👍 on the questions page https://claude.ai/artifact/2N94W1DoweJ3JYw9yS6Rcf
  and the report page https://claude.ai/artifact/7EqXmUoW66a2nLuW5kD3hN (his 👍 = which open bugs to fix).
- The current fix job: `Plans/time-log-fixes.md` (read his answers on its page first; it holds its own open questions).
