# Checks before he looks

Every reel passes these before it goes on his page (`process.md`, step 8). A check is a number or a frame, written in
the reel's `CHECKS.md`; "looks fine" is not a result, and a check not run counts as failed. Fix and re-run, up to 3
passes; then list what is still open, plainly, on the round page.

Why this file exists: these are the notes he had to repeat most (captions 8 rounds, music 8, cuts 4+). His words:
"do more in each check, or download tools or figure out how
other people prompt AI to make them closer to oneshot" (PF1-8).

Every number here is Claude's, not his. Unmarked numbers are enforced; numbers marked **report** are only printed. He
has said "Hard to make a rule for it, it depends on the animation" (NR2-3).

Tools: `~/.cache/daygame-research/celeb-reels/code/` (`cutsafe.py`, `barscheck.py`, `copyscore.py`,
`checklist_run.py`) and `celeb-reels/r15/code/` (`capcheck15.py`, `levels15.py`, `synccheck.py`, `echo.py`).
They carry old paths: copy a tool into the reel's folder, point it at the new files, keep the method. Newest full set, one script for every
check here: `celeb-reels/reel-b/r17/code/checks17r.py` (+ `mkchecks.py`). Full history of each check:
`~/.cache/daygame-research/content/archive-2026-11-30/REPEATS.md`.

## Joins and cuts (the final file, not the source)

- Every cut sits in a gap at least 10 dB below the speech level, 60 ms each side (`cutsafe.py` method). Print the
  margin per cut.
- Re-transcribe the finished reel: the last word before and the first word after each cut are whole.
- No word glued from pieces, no one-word pieces, no 2+ cuts inside 1 s. A silence over 0.6 s, a frozen face over 0.3 s
  or a jumping face circle at a join = fix (the two cuts he called horrible, SN7-1 and OR5-harp, fail these).
- Picture cut on frame numbers; lip sync 0 frames off at 5 test points.
- A stitched answer is one the person really gave to that question (Reel B round 9).
- Clips from different sources within about 1 LU of each other (**report**).
- Inside one speaker, pauses over about 0.3 s are trimmed; between speakers 0.35-0.5 s (**report**).
- Cuts are Claude's job; never ask him to find cuts (R17-8: "I cannot tell anything from these clips"). A cut clip goes
  on his page only for a cut the machine flagged and could not settle: 3 s before, 2 s after, a mark at the cut, the
  other version beside it, one line on what to listen for (his 👍 on p-pages, 28 Nov, after R17-8).

## Sound

- Whole reel about -14 LUFS, true peak at most -1 dB. Same Night's whole mix is -17 LUFS, his 👍 (r7-lv-17) after
  "still too loud" (SN6-2).
- Music and effects are mixed by the tool in `sound.md`; its report says PASS and `words.py` hears the same words in
  the mix as in the voice alone (Claude's proposal, 2026-11-30; he has not heard it yet).
- Music under talking: print the gap to his voice per 0.25 s and the smallest gap. Start low (Reel B: 13-18 dB under on
  the clips' own viral posts, and he 👍'd the "Very quiet" card: "this is probably the best", R17-5). No jump over 3 dB while someone talks (**report**).
- No sound playing twice (the "echo" of R15-1): `echo.py`.
- His voice stays float until the last step; one look-ahead limiter at the end; never soft clip + limiter + loudnorm
  stacked (round 5 chopped ~1,100 peaks and he heard sharp "s" sounds). Chain: `reel-beliefs/r6/voice/polish.py`,
  `mix.py`. Count chopped peaks: 0.
- Sound effects: no low whoosh under 150 Hz (Claude's number; on Same Night's pencil he heard "a 'drawing of breath'",
  SN5-endA).
- No computer voice in the reel he judges as a whole (OR4-1).

## Picture

- 1080x1920 full frame, no black bars (`barscheck.py`), no picture in a box (R16-1).
- Captions: one steady band; never on a face (eyes, nose, mouth); clear of the app's buttons on the right; same font
  and size on every caption. Per-track rules are in the track's look.
- Words on screen spelled right and matching what is said; no stray labels left from older scenes (the DAY 4 leftover).
- A caption or name label changes on the same frame as the picture. Subtitle times round to 1/100 s: round start and end down from
  the frame's own time (Reel B round 17: five labels stayed one frame after the cut). Speech-to-text can skip seconds: stop the
  build when a piece has under 60% of its words heard (seven captions piled up in 0.2 s).
- His face circle stays for its whole planned span (no gap, no pop out and in at a join) and never covers words or key
  objects (`reel-outvoted/film/trunk-n24/b12/t/circle_check.py`).
- Physics: from the scene data, attachments touch (under 1 mm), nothing passes through the floor, a jump follows a
  real path. Reviewer looks at every frame across each movement, not stills (the sled jump was missed on stills).
- Zooms and bounces: list each, with the reason from the plan; none without a reason.
- Anything on screen shorter than 1.5 s: list it (**report**).

## Words and facts

- Say which claims were checked at the source and which come from memory.
- Every claim on screen has one row: source, exact figure, who was counted, what it does not show. No source: it
  leaves the reel.
- The last line is his (from his notes, recordings or book) or shown as options.
- Script lines he liked appear word for word or not at all; every changed line names the note that asked for it
  (SN3-3).

## The reviewer (after the machine checks)

A fresh agent that never saw the build gets the script and the frames (his 👍 on r-critic); (Claude) also the reel
file and `asks.md`. It watches start to end like a
viewer and answers: post-ready yes or no, then at most 5 problems, each with a fix in numbers. Brief it to find
faults, not to praise. It cannot hear or judge beauty: those stay his.
