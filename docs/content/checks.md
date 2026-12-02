# Checks before he looks

His ask: checks before he sees anything. On a bad cut: "WE can either create a very long list of rules, which might
be possible, or you can be smarter about checking it, i.e. less mechanically looking at a bunch of rules, and more of
using human-like intelligence, which is another solution. Perhaps both at once. What i am afraid of with rules is that
you invent something that is not generally applicable, from my words on somethign specific" (PF1-3). And: "just do more
in each check, or download tools or figure out how other people prompt AI to make them closer to oneshot these kinds
of things" (PF1-8).

His 👍 on r-checks (2026-11-30): automatic checks before he sees anything: no cut inside a word, music level under his
voice, captions clear of faces and app buttons, no too-short scene. His 👍 on r-critic: a fresh reviewer agent watches
each reel before he does.

**No number in this file is his.** The thresholds in the check tools (decibels, milliseconds, seconds, pixels, how
many passes, how many problems) are Claude's starting points; he has said "Hard to make a rule for it, it depends on
the animation" (NR2-3). A check that is not run counts as failed; "looks fine" is not a result.

## What he has complained about (each is a check target)

- **Cuts**: "that cut near 0:40, before the quit tool, thats such a horrible cut. I feel like you should never make
  cutting mistakes like that" (SN7-1); "horrible cutting too" (OR5-harp); "You also did not cut them correctly" (RD1-1,
  two new to-camera scripts, 2 Dec); "i should not have 500 marks against you within the first 1 second of video"
  (RD1-4). Cutting is Claude's job: "I cannot tell
  anything from these clips" (R17-8, on clips he was asked to judge for cuts).
- **Sound playing twice**: "i can hear the overdose thing from the first clip still playing slightly lower when that
  clip is done" (R15-1).
- **Picture in a box**: "it is just a little box. This is not what i meant" (R16-1).
- **Captions**: "did i not ask for the caption to be placed in a non retarded spot ?" (R11-1); "I am not against the
  caption moving around a bit, depending on the clip" (R16-4); "better to not have it jump a crazy amount" (R17-4).
- **Physics**: "these animations should check for the physics of things to be correct" (SG1-1).
- **The face circle**: "it should never do what it did in that one instnace, because it was nonsensical" (CD1-6).
- **Zoom and bounce**: "the zoom and bounce was just very weird" (CD1-7).
- **A computer voice in a reel he judges**: "i dont like that youve used a computer voice" (OR4-1).
- **Words he liked**: "i think you did something wrong ... it seems like youve changed some of those that i liked"
  (SN3-3).
- **Facts**: "is this actually true, or something you made up?" (art9, on an article); CD1-5.

## Tools

In `~/.cache/daygame-research/celeb-reels/code/` (`cutsafe.py`, `barscheck.py`, `copyscore.py`, `checklist_run.py`),
`celeb-reels/r15/code/` (`capcheck15.py`, `levels15.py`, `synccheck.py`, `echo.py`) and the newest set
`celeb-reels/reel-b/r17/code/checks17r.py`. Old paths inside: copy a tool into the reel's folder and point it at the
new files. Each tool's own thresholds are Claude's.

## Reviewer

A fresh agent that never saw the build watches the reel like a viewer (his 👍 on r-critic). It cannot hear or judge
beauty: those stay his.
