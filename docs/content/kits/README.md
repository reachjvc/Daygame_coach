# Kits: how each step learns

One kit per step that repeats in every reel. His 👍 on the "Why the rules didn't stick" page (PL2-*, 3 Dec) chose the
steps and this shape. Kits: `cutting.md` (takes and cuts), `variety.md` (options and variety), `sound.md`, `text.md`
(on-screen text and wording), `look.md` (animation and picture).

His asks behind the checks: "you can be smarter about checking it, i.e. less mechanically looking at a bunch of rules,
and more of using human-like intelligence ... Perhaps both at once" (PF1-3); "just do more in each check, or download
tools or figure out how other people prompt AI to make them closer to oneshot" (PF1-8); his 👍 on r-checks (automatic
checks before he sees anything) and r-critic (a fresh reviewer watches each reel first). Every threshold in a check is
Claude's and is marked so.

## Who reads what

- **An agent that builds or edits a reel** reads this file, the kit for every step it touches (for a whole reel that is
  all five), the reel's `BRIEF.md`, and the track file. Nothing else. A lead's brief may add the job and its folder,
  but never restates a kit's bar in its own words (his 👍 on pr-w-retell: Claude's point that each retelling
  shrinks the bar).
- **Nobody building reads** `~/research/content/notes-history.md`. It is his word-for-word archive, kept for codes and
  for finding new test cases (his 👍 on pr-q-history).

## What a kit holds (one page at most)

1. **Why**: 2-3 lines in his words.
2. **Killer items**: 5-9 at most. Each is a kind of failure he flagged, the notes it comes from, and how it is
   checked. The grouping and the check wording are Claude's; the failures are his.
3. **Examples**: up to 10 short clips marked good or bad, with his words, in
   `~/.cache/daygame-research/content/kits/<step>/examples/` (private; `index.json` lists them).
4. **The test**: the check that runs on every reel, its test set (every spot he ever flagged for this step) and its
   score.

## How a kit learns

- His new note about a step becomes a new test case for that step's check, and may swap out an example. If the check
  passed something he then flagged, that is a **miss**: add the spot to the test set and fix the check until it is
  caught.
- A killer item is added or changed only when he says something general. Edit one item at a time; never rewrite a
  whole kit.

## The numbers (his ask, PL2-1: "some sort of more quantitative test, of a failure condition you could check against")

- **Check score**: each check is run on its test set. It must catch every flagged spot and pass the spots he liked
  before it is trusted. The score sits in the kit (caught / flagged, false alarms / liked).
- **His notes per reel, per step**: after each round of his marks, count his notes per step and the misses. Each kit
  keeps the log; `board.md` shows the latest. The method works if these fall towards 0.

## The gate

A page with reel media cannot be published until the checks pass. Run
`python3 ~/.cache/daygame-research/content/kits/run_checks.py <page folder>` (it writes `checks.json` there); a Claude
Code hook (`scripts/content/reel-gate.mjs`) refuses an Artifact publish with sound or video when `checks.json` is
missing, failing, or
made before a file changed (it compares each file's hash). Old versions and reference reels on a page are listed as exempt with a
reason (`--exempt v/last.mp4:old`).

Older check tools, to reuse inside the kit checks: `~/.cache/daygame-research/celeb-reels/code/` (`cutsafe.py`,
`barscheck.py`, `copyscore.py`, `checklist_run.py`), `celeb-reels/r15/code/` (`capcheck15.py`, `levels15.py`,
`synccheck.py`, `echo.py`), `celeb-reels/reel-b/r17/code/checks17r.py`.
