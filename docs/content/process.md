# How we make a piece

The steps every reel goes through, in order. What he wants in the reel itself: `asks.md`. What runs before he looks:
`checks.md`. Each step names the decision of his it rests on (codes: `~/research/content/notes-history.md`).

## The target

- **The goal and the bank of reels**: `README.md`, "His decisions".
- **Several reels at once.** The limit is the PC and the graphics card, not a set number of reels (PF1-11).
- **Measure it.** Every round page asks "How done is this? 20 / 40 / 60 / 80 / 100" (his 👍 on p-score). The board
  (`board.md`) keeps the scores, so we see whether round 1 climbs toward 80%.

## The steps

1. **Start from a reference.** Every reel starts from a reel he liked, ours or someone else's, and keeps that reel's
   look as numbers (his 👍 on r-start). Each track has one look, decided once (his 👍 on p-look): it lives in the
   track file and a round never re-decides it unless his note does. Celebrity reels: see their track file.
2. **Write the brief** in the reel's folder (`BRIEF.md`, private, at most 80 lines): what it is (promise, payoff,
   reference), the expert rules it uses by number (`~/research/content-experts/playbook.md`), his notes on this reel
   that still hold (his words, what he was looking at), what he liked, and what is open. Old notes that no longer hold
   leave the brief; `notes-history.md` keeps them.
3. **Write full scripts**, and when several reels are at this step, 5-10 at a time on one page he reads in one sitting
   (his 👍 on r-batch; "it should be the full fucking script", PF1-7). Options per line as `asks.md` says. His examples are seeds: find 10-20 things his idea points at, then show the best (RS-T3,
   RS-U7). Where a direction isn't decided yet, test it small (words, stills) before building big (chat 2026-11-27,
   night plan: "no need for claude to research a crazy amount or do 100 animations, if we have not decided on a
   direction").
4. **He records in one sitting** (r-batch), word for word ("word for word.", BW1-2), filmed with his phone ("Phone,
   ill do this", BW1-1). (Claude: he reads off a big-type page.) The page lists every take needed: script lines, a
   batch of outros in different clothes and wordings ("i should make a bunch of different outros with the CTA, with
   different clothing, different working, so it doesnt get stale", SG1-7), any shot of him (a hand, a face).
5. **Stills per part**, as many ways per part as `asks.md` says ("the full script, AND THEN, a few stills or ideas for
   how we animate for each part", PF1-2).
6. **Rough preview before any long render**: stills over his real voice, with captions and music. He judges timing,
   pace and captions in about a minute. The night render waits for his yes (his 👍 on r-preview).
7. **Build and render.** Nights: see below.
8. **Check before he looks** (a script-only round: every claim checked at its source, and a fresh reviewer reads the
   script), in two ways (PF1-3: "Perhaps both at once"):
   - every machine check in `checks.md` on the final file; a failed check is fixed, up to 3 passes (his 👍 on
     r-checks);
   - a fresh reviewer that never saw the build gets the script and the frames (r-critic card), watches the whole reel
     like a viewer and returns yes or no plus at
     most 5 problems, each with a fix (his 👍 on r-critic). Beauty and music stay his.
9. **His page**, built as `asks.md` says ("His review pages"). Then read his marks and sort each note by its reach
   (his 👍 on r-scope):
   - this spot (the default, unless he picks more): fix it in this reel only;
   - this reel: one line in the reel's brief;
   - every reel: one line in `asks.md`, in his words, replacing any older line on the same thing. (Claude: a note he
     says reaches a whole track goes into the track file.) Never add a rule he didn't ask for (PF1-3: "What i am afraid of with rules is that you invent
     something that is not generally applicable").
   Read each note as he wrote it: his questions are questions, not orders (chg-4); "just an idea" means one thing to
   try (R4-4); his examples are seeds, not the full list. Unsure what he meant? Ask him in one line before building
   (RS-Q7). Copy every note word for word into `~/research/content/notes-history.md` with a code.
10. (Claude) **A step he approved stays closed for that piece** (script, stills, preview), unless his note reopens it.
11. **When he repeats a note**: if a line here or a check already covered it, that line or check failed; fix it first,
    then the reel. If nothing covers it, ask him in one line whether it now reaches every reel; write it wider only on
    his yes. A **report** check becomes a fail check only on his word. When it keeps happening, propose time to research
    how to do the job better (RS-M5).

## Liked things

- Not every liked thing fits one reel. The story sets the length, not the list of likes. A liked thing that is left
  out goes on the "left out" card (`asks.md`). Never speed up older scenes to make room (OR5-full:
  "Now you scrambled to get everything in, and it doesnt work").
- A liked thing he said "needs work" gets that work before it comes back (OR5-full: "I had also previously said that
  the bed animation needed more work").
- Keep a list of unused animations we might want later, and clean it up now and then (PF1-9). Ideas he liked that
  wait for a reel: `ideas.md`.

## A night round (one chat per piece)

He starts one chat per piece before bed and wants to wake up to something he can see. His prompt names the piece and
points here. Model and effort: Fable 5.2 on high (Claude's pick, 2026-11-30).
- **Start** with `README.md` steps 1-3, but read his marks only on your own piece's pages. Several chats run at once.
- **Stay in your lane.** Change files only in your piece's folder. In shared files (`board.md`, `pages.md`,
  `notes-history.md`, `ideas.md`) change only your own row or add your own section, and re-read right before each edit.
- **He is asleep: never stop to ask.** Unsure what a note meant: build both readings and let him pick on the page.
  His calls (money, his story, his words, filming) go on the page as questions; build everything else.
- **Use the whole night.** Run the open steps above for this piece to the end, with the checks and the fresh reviewer.
  Long renders run in the background through the GPU gate and wake you. Done early: more of the options he asked for,
  on the same piece.
- **Morning**: one page per piece (`asks.md`, "His review pages"), added at the top of `pages.md`, your board row
  updated, one PushNotification when the page is up. Last message: what is on the page and what waits for him, link last.
- **Repo docs** you changed go to main from your own worktree with `node scripts/ship.mjs` (`docs/tech.md`).

## Nights and the PC

- Evening: Claude builds; night: the graphics card renders, with more queued than the night can finish. Only reels
  whose script and stills he has seen get long renders (PF1-2, SG1-1).
- Every GPU job goes through `~/.cache/daygame-research/tools/gpu_gate.py`; prove GPU use with
  `~/.cache/daygame-research/tools/gpu_log.sh`, never claim it. Machine rules: memory note `machine-limits`.
- No money spent without his yes, with the price (CLAUDE.md).

## Our tools

- Test several animation tools on the same short shot, pick some, then check for upgrades once a month (SG1-5, his 👍
  on p-tools). Not done yet: on `board.md`.
- Where the code is: celebrity reels `~/.cache/daygame-research/celeb-reels/code/` (`cutsafe.py`, `barscheck.py`,
  `copyscore.py`); own films `~/.cache/daygame-research/content/reel-*/`; page kit `noteskit.js` (memory note
  `artifact-pages`).
