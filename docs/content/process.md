# How we make a piece

The steps every reel goes through, in order, with the points where he signs off. What he wants in the reel itself:
`asks.md`. What runs before he looks: the kits (`kits/`, one per
step that repeats in every reel, each with its check). Each step names his words or 👍 it rests on (full notes, by code:
`~/research/content/notes-history.md`). A step is added or changed only on his word: he is afraid Claude invents
"something that is not generally applicable, from my words on somethign specific" (PF1-3).

## The target

- **Round 1 about 80% done; his time on choices, not faults.** "I feel like you should be closer to oneshotting it ...
  i would like to get to 80% done in the first round" (M28-3, Snow Globe, 28 Nov). "it is fine that i need to make
  some creative decisions, but i should not have 500 marks against you within the first 1 second of video" (RD1-4,
  2 Dec).
- **His time is dear, the machine's is cheap.** "the idea is that you work a long time with my computer hardware
  throughout the night, using few tokens, but much computing power ... my time is valuable, but yours is not" (RD1-3).
  "Prioritize your working longer on the problem, over me having to manually check it" (night plan, 27 Nov).
- **Several reels at once.** "The limit is the CPU/GPU, not a random arbitrary '1' reel limit" (PF1-11).
- **Measure it.** Every round page asks "How done is this?" 1-10 (his 👍 on p-score, R18-5); `board.md` keeps the
  scores, so we see whether round 1 climbs.

## The steps

1. **Start from the newest version.** A reel that has a version starts from its newest one: "you can assume that the
   newest version of outvoted (for example) was the best one so far" (RD1-6). Never swap its animation for stills: that
   took Outvoted "back to 30% done" (RD1-2). A new reel starts from a reel he liked, ours or a competitor's, and keeps
   that reel's look as numbers (his 👍 on r-start). One look per track, decided once, in the track file (his 👍 on
   p-look).
2. **The brief**: the reel's `BRIEF.md` (private): what it is, his notes that still hold, what he liked, what is open.
   The expert rules it uses by number (`~/research/content-experts/playbook.md`; "We just have to use it correctly",
   CD1-1). His words always beat a rule there.
3. **The script** (his process, SD1-1): "(1) you create a script for a video / or questions for me to answer about what
   the script should contain. (2) I try a mock recording, to find what the script should really be ... (3) We polish
   the script. (4) I am shown the whole script, together with a bunch of other scripts, and i record it all in 1 day."
   His mock take is "while walking, on my phone", in the page itself: "Script Desk" (`pages.md`). Full scripts ("it
   should be the full fucking script", PF1-7), 10-25 options for hooks and key lines (SB1-17). His examples are seeds:
   "find like 20 different things that my idea was pointing at" (RS-T3).
   **He signs off:** the script, on Script Desk.
4. **He records**, many pieces in one sitting (his 👍 on r-batch), on his phone (BW1-1), plus "a bunch of different
   outros with the CTA, with different clothing, different working" (SG1-7). Before he records he knows which reel we
   copy and has the words in a form he can glance at: "i did not even know we were copying this? ... I had trouble
   remembering all the things to say, also because you hadnt written it in a way i could easily look at" (DQ2-2).
5. **Build the round on the machine**, following every kit (`kits/`). First every try of every line is scored, and a
   line with no usable try goes to him to re-record before the build: "some of my recordings may genuinely not be fully
   usable, and there i need to be made aware of it, rather than you just pushing through" (DQ2-1). Real animation in
   the reel's look, his voice cut clean, the sound mixed. For each open part, several ways of showing it: "for each 'part' of a video, invent maybe 10 different
   ways of showing it" (PF1-4); "i should probably have the full script, AND THEN, a few stills or ideas for how we
   animate for each part" (PF1-2). Render through the night. Only a direction nobody has seen yet starts small first:
   "no need for claude to research a crazy amount or do 100 animations, if we have not decided on a direction" (night
   plan, 27 Nov); then a rough preview, stills over his real voice, is the test (his 👍 on r-preview).
6. **Check before he looks**: `run_checks.py` passes (every kit's check, `kits/README.md`; a hook blocks the publish
   otherwise), and a fresh reviewer who never saw the build watches it like a
   viewer (his 👍 on r-checks, r-critic). Fix and check again until a full pass finds nothing (RD1-4). "just do more in
   each check, or download tools or figure out how other people prompt AI to make them closer to oneshot" (PF1-8).
7. **His page** (`asks.md`, "His review pages"): the new cut, the last version, the reel we copy, the script, the
   choices side by side, the score.
   **He signs off:** his 👍, notes, picks and score there.
8. **Read his marks.** Copy every note word for word into `notes-history.md` with a code. A note about a step that
   repeats in every reel becomes a test case in that step's kit; count his notes per step in each kit's log, so we see
   whether the faults fall (PL2-1). Sort each note by reach (his
   👍 on r-scope): this spot (the default) is fixed in this reel only; this reel goes in its brief; every reel goes in
   `asks.md`, in his words. Read each note as he wrote it: his questions are questions ("I more likely asked if this was
   how it is supposed to be", chg-4); "the paper was also just an idea, another tool" (R4-4). Unsure what he meant? Ask
   in one line (RS-Q7).
9. **When he repeats a note**: "You should also periodically be intelligent enough to suggest that you spend some time researching HOW to do your job,
   so that you can learn, when you repeatedly see that i am saying the same things" (RS-M5).

## Liked things

- A liked thing that does not fit goes on the "left out" card (`asks.md`). Never squeeze: "Now you scrambled to get
  everything in, and it doesnt work" (OR5-full). A liked thing he said needs work gets it before it comes back: "I had
  also previously said that the bed animation needed more work" (OR5-full).
- "keep a list of the unused animations we might want to use, and we should periodically clean this up" (PF1-9).
  Ideas he liked that wait for a reel: `ideas.md`.

## Who builds, and the PC

- **Agents, led by one session.** "can you just spin up agents to work on each of the reels, until we're at a point
  where i can look at it ... (lesser models, less usage), while you keep a thread on it all" (RD1-4). The lead writes
  each agent's brief, reviews every reel before he sees it, and publishes the pages. Agents read `kits/README.md`, the
  kits, this file and the reel's `BRIEF.md` themselves; the lead's brief gives the job and the folders and never
  restates a kit's bar (PL2-*, pr-w-retell). The 2 Dec redo brief is replaced by the kits
  (moved to `content/backup-2026-12-03-old-process/`).
- Every GPU job goes through `~/.cache/daygame-research/tools/gpu_gate.py` (it pauses while he plays League). Machine
  facts: memory note `machine-limits`.
- No money spent without his yes, with the price (`CLAUDE.md`).
- Tools: "We should though evaluate a bunch of different tools, select some, and then routinely look at upgrade our
  stack" (SG1-5; his 👍 on p-tools); where it stands: `board.md`. Code: celebrity reels
  `~/.cache/daygame-research/celeb-reels/code/`; own films `~/.cache/daygame-research/content/reel-*/`; page kit
  `noteskit.js` (memory note `artifact-pages`).
