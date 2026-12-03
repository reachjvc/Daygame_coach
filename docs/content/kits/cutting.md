# Kit: takes and cuts

## Why

- "I feel like you should never make cutting mistakes like that, i dont really get it" (SN7-1).
- "We need to make a playbook for how you cut content, because are you not able to see yourself that it is a bad
  cut?" (ST2-3). "It is a common mistake you make all of the time, which you just need to root out" (DQ2-4).
- Cutting is Claude's job: "I cannot tell anything from these clips" (R17-8, asked to judge cuts).

## Killer items

1. **A word cut off** at the start or end of a piece (chg-6, R12-1; "One won't" lost "hurt", Seven Traps round 2).
   Check: at every join, no source word overlaps the cut; the final transcript has every intended word whole.
2. **A broken try glued to the next try** (ST2-2: "the video starts out with a very bad cut in the very first
   seconds"; it joined "When it comes to addi-" to a restart). Check: each kept piece is one whole sentence from one
   try, with no fragment and no restart inside it.
3. **A word or line said twice** (found by Claude in the 2 Dec Outvoted preview he failed, RD1-2; "which, which one",
   Seven Traps round 2). Check: the final
   transcript against the script, with no repeat that the script does not have.
4. **Dead air at the start**: "Again, you start with 1-2 seconds of nothingness, and looking at my face, i can see that
   i am 'getting ready' to talk" (SN9-1). Check: the first word starts at once, with no looking-down face before it.
5. **A jump to another shot for a split second**: "it goes BACK to my fullscreen face for just a split second ... all
   of these 'jumps' that are nonsensical" (DQ2-4); also R6-B, SN7-16. Check: no shot shorter than a beat between two
   longer ones; every face-circle change has a reason.
6. **A join you can hear**: "that cut near 0:40, before the quit tool, thats such a horrible cut" (SN7-1); "horrible
   cutting too" (OR5-harp); "also a weird cut here" (DQ2-7); F1, F2, R6-A, W1. Check: level, room sound and breath
   match across each join, plus a listening pass on every join.
7. **The wrong take, or no usable take**: "how can i know that you havent made poor choices in terms of which 'takes'
   to use throughout?" (ST2-3); "starts with me looking away ... some of my recordings may genuinely not be fully
   usable, and there i need to be made aware of it, rather than you just pushing through" (DQ2-1); "i am not looking
   directly enough at the camera at all. I dunno if i had takes where that is better" (SS2-2). Check: for each line,
   every try is scored (eyes on camera, whole words, no restart, energy) and the best is used. A line with no good
   try goes to him as "re-record?" before the build, not after.

## Examples

`~/.cache/daygame-research/content/kits/cutting/examples/` (10 clips, good and bad, with his words; `index.json`).

## The test

- Check: `~/.cache/daygame-research/content/kits/cutting/cutcheck.py`, run by `run_checks.py` on every reel page.
  Thresholds are Claude's (`kits/cutting/RESULTS.md`). Take check (item 7): `takecheck.py`, first version, not scored.
- Test set: `kits/cutting/testset/index.json`: every flagged spot that could be found in a reel, plus 34 joins from reels
  he scored high or praised, which must pass.
- Score (3 Dec, measured on the same spots it was tuned on, so a best case):
  - Caught 9 of 12 flagged spots: items 1, 2 and 4 all; item 3 0 of 1 (chg-6: a second hearing found one "so", not
    two; what he heard there is unknown); item 5 3 of 4 (missed F2: who is on screen); item 6 1 of 2 (missed DQ2-7: a
    join that only sounds wrong).
  - False alarms: 1 in 35 good joins (a real "I'm done. I'm done." read as a double). A disputed word is heard a second
    time by a larger model before it fails a reel (after a false "nicotine" on Outvoted, 3 Dec, now a must-pass).
  - Not placed in a reel: F1, W1, OR5-harp and two Seven Traps lines.
  - Real run on the four reels he marked 3 Dec: caught ST2-2, DQ2-4 and SN9-1, missed DQ2-7. It also found a second
    0.3 s face flash in Don't Quit Yet at 0:26.7 (checked by eye) and a possibly chopped word in Seven Sayings at 0:03.9.
- Cannot catch yet: who is on screen, how a join sounds to an ear, missing words when no script is given.

## Log: his notes on cuts and takes, per round

| Round he marked | Reels | Notes on cuts | Notes on takes | Misses (check passed it) |
|---|---|---|---|---|
| 21 Nov - 2 Dec, all rounds | many | 15 | 0 | no check yet |
| Redo night, marked 3 Dec | 4 (DQ, SS, SN, ST) | 4 (ST2-2, DQ2-4, DQ2-7, SN9-1) | 3 (DQ2-1, SS2-1, SS2-2) | check built after: it would have caught 3 of 4 |
