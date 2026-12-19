# Time Log fixes (from the 2 Dec phone test)

Status (18 Dec): batches 1-4 are live on main (his yes, 18 Dec: "Take all your recommendations"), with Claude's picks for Q1, Q2, Q4, Q5 and Q6. Two pieces were taken back out because they broke locked Time Log browser tests, and need redoing:
- Batch 3, double tap (y1-r6-01): redone 19 Dec (`useLeftoverTapGuard`): only a click on the same spot within 350 ms of the closing tap is eaten; a press elsewhere or a held finger passes (the held-block specs pass). The first try (`useTapShield`, reverted in 90948a2f) covered the whole screen.
- Batch 4, empty list (x3-r5-01/02): "Loading" / "Could not load" (reverted in 67926cf8) also changed the sync badge from "Not saved" to "Not loaded" on a phone that opened with no signal (`timetrack-sync.spec.ts`). Redo it and keep "Not saved".
The phone clock jump (v3-r3-09) is fixed (19 Dec; walk on phone and PC still to do). Q3 is not done: it needs his clear yes. Batches 5-7 wait.

Source: phone test of 2 Dec 2026, 200 finds. Report page: https://claude.ai/artifact/FnejAWx5QifS1n9f9g9n6w.
Raw finds, screenshots and the code check: `~/.cache/daygame-research/timelog-qa-results/` (`final.json`; check results in `verify/merged.json`).
Questions page for this plan (his 👍 and notes): https://claude.ai/artifact/446AqguLumT6trqaXGVqQY.

## What the code check changed (2 Dec)

Every find was checked against the code on main and against his past decisions (code comments, tech.md section 6, the locked tests).
- 119 are real bugs in the code. 66 are deliberate (a copy of Toggl or his own rule). 11 need a real phone to judge. 4 are wrong.
- About 34 were already on the known-bugs list, so the report's "200 new" is too high.
- 19 proposed fixes would undo one of his decisions or a locked test. They are dropped or replaced by a smaller fix, or they wait for his answer (questions below).
- 37 finds have a smaller or safer fix than the report proposed; the plan uses that one.
- Wrong finds: the phone does have Duplicate and Split (entry ⋯ menu); the PC does have Pomodoro (Settings > Automation); the client bin does ask twice; "Move to another day" has a date picker (tap the date text, but nothing shows it can be tapped).
- "PC renaming starts a new timer" is not about an out-of-date PC: Enter in the PC top bar always starts a new timer while one runs. Easier to fix, and hits more often.
- "Phone and PC take up to a minute": live updates are switched on in the live database; the test setup has no live-update service. Probably a test-setup effect. He checks once on the real site (start on the phone, watch the PC).

## Order of work

Each batch: write the small test first (it fails), fix, test passes, then helpers walk his everyday tasks on the phone and the PC before "done". A changed screen photo goes to him (old next to new) before it is updated. A change to a locked Time Log test needs his yes quoted in the commit.

1. **Wrong numbers going in.** Toggl import drops seconds (v4-r3-03). Importing the same file twice: say "this file was imported on <date>" and ask (t4-r1-14; not a silent skip, real twin rows exist). Seconds from "now" make fake overlaps: round to the whole minute (t2-r1-05). A 0-length save says why (t2-r1-03/04). Forgotten timer snapping to 0:00 (u1-r2-04). Phone clock jump (v3-r3-09). Rounding shown in Reports: a line "Rounded up to 15 min" (v4-r3-02). Tag report: a note that one entry counts under each tag, and a Total row in the file (v4-r3-01). Semicolon CSV files (v4-r3-04). Number boxes that jump (v3-r3-03). Length box: a live "= 1 h 50 min" line under it on the phone (t2-r1-02, rule kept).
2. **Pomodoro.** A locked phone saves hours (v3-r3-01). Start turns Pomodoro on for every later timer (t1-r1-04). Countdown restarts on reopen (v3-r3-02). Round end: no sound, "No" to permission ignored (v3-r3-04). Name box after Pomodoro Start (t1-r1-06).
3. **Taps.** Double tap goes through to the play button under the sheet (y1-r6-01). Tapping Start with a list open shows "Discard changes?" (y3-r6-01). "@gym" + Enter picks No Project (y3-r6-02). PC: Enter while renaming starts a new timer (u3-r2-03). A group swipe says which entries went (y2-r6-05). Empty project name gives no message (y1-r6-05). Back in the project form (t4-r1-19), Back with the project list open (u2-r2-02).
4. **Loading and signing in tell the truth.** First load fails: "No time entries yet" forever (x3-r5-02). "No entries" while still loading (x3-r5-01). Log out names the Stop that has not reached the account (u5-r2-03). Signed out after no signal: say "sign in" (u5-r2-05). Home card shows an old timer (v2-r3-01). Old phone-only entries never upload (u5-r2-07, risky: the sync core).
5. **Screens wider than the phone.** Month report (t3-r1-02). Import page at 360 px (u2-r2-01). Small laptop / iPad rows cut off (u3-r2-01). Reports: tapping a Client, Tag or Description row filters to that row (y2-r6-01).
6. **Missing pieces on the phone.** Archive / restore / delete a project (t4-r1-01). Project form without money fields on the phone (t4-r1-09). Favourite chip shows the project (y2-r6-06), keeps its order (x2-r5-02). Duplicate tag or client names refused (t4-r1-06, x2-r5-04). Locked days open read-only (x2-r5-09). Half-typed text kept (y1-r6-04). "Forgot to stop?" gets Stop buttons (t5-r1-06). Reminder says "only while the app is open" (t4-r1-12).
7. **Words and polish.** The other ~41 small confirmed finds with a safe fix (machine error text, Integrations wording, delete-project warning, client delete warning, etc.).

Not planned (deliberate, his rule or Toggl's): Undo holds one delete at a time; overlaps count twice (bigger Fix button only); swipe right continues; the start sheet counts from opening (a wording line only); gaps of 5 min+ stay unmarked; Toggl's wording kept. New features held for later: description suggestions from past entries (t1-r1-10, Toggl has it), "this week vs last" in Reports, a timed reminder "18:00 log gym".

## Cost and what can be cut (Claude's estimate)

Batches 1-4 are the ones that change what he trusts (numbers, Pomodoro, taps, loading). Batches 5-7 are comfort; they can wait behind the quit tools. The batch order is Claude's pick. No money is spent; it is all code work on the test database.

## Waiting for his answers (Claude's pick in brackets)

- Q1 Fast flick deletes a row (his 14 Nov rule). Keep, or make the flick longer? (Longer flick, same 40% drag. If wrong: one number to change back.)
- Q2 Picking Yesterday for the start keeps the end (his start-keeps-end rule). Add a one-tap "Move end too"? (Yes. If wrong: one button removed.)
- Q3 A planned block that has begun counts its whole length and becomes worked time by itself (his Q2). Keep, or count only up to now? (Up to now. If wrong: every total changes, so this one needs his clear yes.)
- Q4 Back steps through every tab visited (rule D8). Keep, or leave the Time Log in one Back? (Keep D8, Back closes sheets first. If wrong: small change later.)
- Q5 Phone Settings: hide Webhooks, Google API, Timeline recorder, Desktop notifications (not on his 14 Nov list)? (Hide. If wrong: they come back with one line.)
- Q6 Landscape phone shows the PC page and closes open sheets: treat a touch phone as a phone in any direction? (Yes. If wrong: tablets get the phone page; a bigger change to undo.)
- Q7 (found 18 Dec, checking batch 4) An old phone-only running timer shows as 0:00 in the upload offer; "Upload all" puts it on the account still running since that day. With a timer also running on the account it goes up unasked (older code). Show it as "running since <day>" and let him pick Stop at… or Delete? (Yes. If wrong: one line in the offer.)
- Ask: once, on the real site, start a timer on the phone and watch the PC. Seconds = fine; a minute = a real bug.
