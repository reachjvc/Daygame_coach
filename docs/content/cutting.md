# Cutting: takes and joins

## Why (his words)

- "I feel like you should never make cutting mistakes like that, i dont really get it" (SN7-1).
- "We need to make a playbook for how you cut content, because are you not able to see yourself that it is a bad cut?"
  (ST2-3). "It is a common mistake you make all of the time, which you just need to root out" (DQ2-4).
- Cutting is Claude's job: "I cannot tell anything from these clips" (R17-8, asked to judge cuts).
- His takes are the script: "You've written the scripts, but ive recorded many different takes, that felt more real to
  me. My recordings are the real ones" (OVR-4).

## The failures he flagged (each checked on every reel)

1. **A word cut off** at the start or end of a piece (chg-6, R12-1; "One won't" lost "hurt", Seven Traps round 2).
   Check: no source word overlaps a join; the final transcript has every intended word whole.
2. **A broken try glued to the next try**: "the video starts out with a very bad cut in the very first seconds" (ST2-2).
   Check: each kept piece is one whole sentence from one try, no fragment, no restart.
3. **A word or line said twice** (RD1-2 preview; "which, which one", Seven Traps round 2). Check: final transcript
   against his take, no repeat the take does not have.
4. **Dead air at the start**: "you start with 1-2 seconds of nothingness, and looking at my face, i can see that i am
   "getting ready" to talk" (SN9-1). Check: the first word starts at once.
5. **A split-second jump to another shot**: "it goes BACK to my fullscreen face for just a split second ... all of these
   "jumps" that are nonsensical" (DQ2-4; also R6-B, SN7-16). Check: no shot shorter than a beat between two longer ones.
6. **A join you can hear**: "that cut near 0:40, before the quit tool, thats such a horrible cut" (SN7-1); "also a weird
   cut here" (DQ2-7); OR5-harp, F1, F2, R6-A, W1. Check: level, room sound and breath match across each join, plus a
   listening pass on every join.
7. **The wrong take, or no usable take**: "how can i know that you havent made poor choices in terms of which "takes" to
   use throughout?" (ST2-3); "some of my recordings may genuinely not be fully usable, and there i need to be made aware
   of it, rather than you just pushing through" (DQ2-1); "i am not looking directly enough at the camera at all. I dunno
   if i had takes where that is better" (SS2-2). Check: every try of every line is scored (eyes on camera, whole words,
   no restart, energy) and the best is used; a line with no good try goes to him as "re-record?" before the build.

## The check today (facts)

- `~/.cache/daygame-research/content/kits/cutting/cutcheck.py`, run by `run_checks.py` on every media file of a page
  (main.md, "Checks"). Items 1-5 are measured; item 6 only by level, not by ear; item 7 has a first tool,
  `takecheck.py`, not yet scored and not in the gate.
- Thresholds are Claude's, in `kits/cutting/RESULTS.md` (dead air over 0.50 s, a shot under 0.60 s, a face-circle gap
  under 1.5 s, and more). A fault that rests on one transcript is heard again by the larger model before it fails a reel.
- Score (3 Dec, on the same spots it was tuned on, so a best case): caught 9 of 12 spots he flagged; 1 false alarm in
  35 good joins. His next notes are the real test set; a spot the check passed and he flagged is a miss: add it to
  `kits/cutting/testset/` and fix the check.
- Cannot catch yet: who is on screen, how a join sounds to an ear, missing words when no script is given.
- Examples: `kits/cutting/examples/` (10 clips, good and bad, his words in `index.json`). Notes per round: `kits/cutting/`
  log.
