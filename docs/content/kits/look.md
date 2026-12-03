# Kit: animation and picture

## Why

- "graphically looking awesome is the goal, super coherent, rather than a bunch of screens that change" (Video 01,
  19 Nov).
- "these animations should check for the physics of things to be correct" (SG1-1).
- "This is sloppy work" (DQ2-1, on the first seconds of Don't Quit Yet round 2).

## Killer items

1. **His face in the circle**: never pops in and out for no reason (CD1-6, every reel); "my head is very wrong size in
   the circle" (DQ2-1); "ends on my face for no reason" (DQ2-8); "starts with me looking away" (DQ2-1). Check: face
   size and place in the circle, eyes on camera, and a reason for every time the circle comes or goes.
2. **An animation too short to see**: "The first animation is only a splot second" (DQ2-1). Check: every animation is
   on screen long enough to read.
3. **The same effect twice in a row**: "uses the same 'seismic' effect on the words twice in short succession, which
   looks weird" (DQ2-8). Check: no effect repeats within a few seconds.
4. **Zoom or bounce with no meaning**: "the zoom and bounce was just very weird" (CD1-7, every reel). Check: each zoom
   or bounce has a reason in the plan.
5. **Wrong physics**: SG1-1 (the sled jump, Snow Globe). Check: frame-by-frame review of every move against gravity,
   speed and contact.
6. **A small box or black bars instead of a full picture**: "it is just a little box. This is not what i meant"
   (R16-1); "theres black bars" (R3-3). Check: `barscheck.py`; the picture fills the frame.
7. **Never again**: AI still paintings or pictures with a slow zoom or pan (21 Nov, every reel).

## Examples

`~/.cache/daygame-research/content/kits/look/examples/` (to gather: good: Outvoted blocks, "the best 'style' ive seen
yet", and the Same Night paper, SN6-2b; Don't Quit Yet split look, "this works quite well", DQ2-5. Bad: DQ round 2
first seconds, DQ2-1; the 21 Nov paintings).

## The test

- `barscheck.py`, a face-in-circle check (size, place, gaze) and an effect-repeat check, wired into `run_checks.py`
  one at a time. Physics and beauty: a fresh reviewer agent frame by frame; beauty stays his.
- Score: not measured yet.

## Log: his notes on the picture, per round

| Round he marked | Reels | Notes | Misses |
|---|---|---|---|
| Redo night, marked 3 Dec | 4 | 3 (DQ2-1, DQ2-8, SS2-1) | no check yet |
