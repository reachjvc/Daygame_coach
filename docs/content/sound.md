# The sound method

One fixed way for music and sound effects, used in every reel. His ask: "music and sound effects are 100% general. We
just need to find the right level / use of these ... as a 'tool' we will use repeatedly, i.e. we should find a way of
doing it, and always stick to that way of doing it" (CD1-2, 2026-11-30). On the first proposal: "we try this, then
ammend it" (SM1-1).

**Status (2026-12-02): round 2 is on his page "Sound Method Round 2"** (`~/.cache/daygame-research/content/pages.md`).
He rated round 1 "about 30% done" (SM1-12). Round 1's numbers were Claude's and were too loud; the levels below stay
open until his ear picks them on the new page. After his marks: write his words beside each number.

## How to use it (every reel)

1. Write a **sound sheet** (JSON) for the reel: the voice files, the music (if any) and each effect with its second. A
   sheet says what and when, never how loud. Fields and examples: the top of `tool/mix.py` and `sheets/`, both under
   `~/.cache/daygame-research/content/sound/`. A long effect needs its length `"d"`; `"full": true` puts the sound on
   the full-size picture.
2. Run `python3 tool/mix.py <sheet.json>`. It mixes with the levels in `tool/method.json` and writes the sound, three
   stems and a report. Then `python3 tool/words.py <name>.voice.wav <name>.wav`: a speech recogniser must hear the
   same words in the mix as in the voice alone.
3. A level changes only in `method.json` and here, on his word. Test clips may override one setting on the command
   line (`music.under_voice=32`); the report names it.

## What the real reels do (measured 2026-12-02, `~/research/content-sound/viral-sound-study.md`, private)

73 reels, 53 viral; nobody listened; groups are small, so these are hints. Where music sits is "steps under the voice"
(10 steps is about half as loud).

| Our track | Reels we copy | Use music | Under the voice |
|---|---|---|---|
| 1 Celebrity | The 12 viral posts of Reel B's five clips | 4 of 12; none with the man's own band | 13-18 under |
| 2 Own films | Voice-over animations | 6 of 18; 1 of the 5 over 1M views | middle 12 under |
| 3 Text, 5 Timeline | Music-only text and list reels | 34 of 37; all 10 over 1M views | the main sound, flat, cut at the end |
| 4 Selling | Talking heads | 6 of 10; 4 of 5 over 1M views | middle 16 under |

- Instagram's "Original audio" label hides music: 17 of 31 such reels had music in them.
- Sound effects: none in talking heads and celebrity clips; 4 of 12 voice-over animations without music have clear ones.
- Every upload plays at about -14 LUFS (65 of 69 files within half a step), so the posted loudness is Instagram's.
- **His ear is quieter than the reels we copy.** Middle viral reel: 14 under. His words: Same Night piano "at least too
  loud" (SM1-2), Outvoted "quite a bit too loud" (SM1-3), 24 under "still too loud, compared to my voice" (SM1-6), Reel B
  at about 30 under "probably the best" (R17-5). Which number holds is his pick on the page.

## Music

- **We add the music in production, in the file**: "why would we not just add music ourselves, in the production
  stages" (SM1-10). Never "always piano": "Nobody said always piano" (SM1-2); pick the track by the reel, not by habit.
- **Check against the reel we copy, per category, before deciding**: "we need to check against the original, against the
  percentage in the genre, and THEN decide what sounds to use, if we even decide to have sounds at all. This needs to
  go into a per category kind of thing" (SM1-5). The table above is that check; redo it when a new track starts.
- **Songs now**: no song rules the niche. Of 19 song reels since 1 Oct 2026 one song came back (a competitor's
  "Cowpoke", 5 times). They are label songs: a business account cannot put them in its file (point below).
- **The catalogue must be big**: "youre choosing from a very limited catalogue here, which does not seem like the way
  to go about it" (SM1-8). Our 32 tracks (`lib/music/`, `lib/MANIFEST.tsv`) are a start. Pixabay Music (300,000+
  tracks, free for business, no credit line) is the biggest free source; its terms allow hand download only. YouTube
  Audio Library ("attribution not required" tracks only) and Mixkit (hand download only) are smaller. Credit-line
  libraries are out unless he accepts a credit. Details and sources: `~/research/content-sound/songs-and-catalogue-2026-12-02.md` and `mute-2026-12-02.md` (private).
- **Instagram can mute music after posting** (its help page: audio "can become muted as a result of any changes made to
  these agreements"; you "may" get a notice). No number exists for how often. Lowest risk first: Instagram's Sound
  Collection (14,000 tracks, Instagram only), a free or public-domain track in the file (keep the licence proof), a
  library song picked in the app, a famous song in the file. Keep the original export; captions that work without sound.
- **Reel B has no music**: "if there's a 10% chance that it suddenly gets muted without my knowing it, then we
  shouldnt hae the music because then it is not worth it" (SM1-11). The risk is real, so the rule applies.
- **Before the first post with a track**: check for a copyright claim. 36 of our files came from Mixkit by script,
  which its terms forbid: download them again by hand, or use other sources.

## Sound effects

- **He wants them, quieter**: "we definitely need some sort of sound effects, just not entirely as dominating" (SN6-5);
  "the sound effects in B fit more, but theyre quite a bit too loud" (SM1-4).
- **No list of allowed effects.** "why are these the only sound effects? is that a real rule, or something youve made
  up? if youve made up that rule, then it is 1000000% wrong" (SM1-9). The 9 kinds in `tool/kinds.json` are only the
  files we have; add any free-licence sound a reel needs. There is no limit per 10 seconds and no "only when it moves".
- **No low rumble in long effects**: nothing above -50 dBFS below 150 Hz. On Same Night's pencil he heard "a 'drawing of
  breath'" (SN5-endA).
- **He hears every new sound on its own first**: "it wouldve been effective to just show me the sound clip itself" (SN7-7).

## Made-up rules

Any rule here that is Claude's must say so and is on his page for a yes or no. On 2026-12-02 these were removed because
they were Claude's: no singing, our 32 tracks only, four moods, one track per reel, nine kinds only, effects only on
motion, at most 4 per 10 s (`tool/mix.py` now only counts). Claude's numbers `method.json` still holds until his
picks: music 20 under, short effects 12 under, long effects 26 under, room tone 50 under; a song under a celebrity 30
under (his ear on one Reel B clip; Reel B has no music now). Claude's check that a track plays on a phone speaker (at
least a third of its energy above 300 Hz) stays unless he drops it.

## Open

- His picks on the page: music level, effect level, how our reels get music (free track in the file, Instagram Sound
  Collection, or none on voice reels), who downloads from Pixabay by hand, the score (1 to 10).
- Nobody has listened to anything: Claude cannot hear. Every clip is checked by numbers until he plays it.
- The tool and the tracks live in `~/.cache/daygame-research/content/sound/`, outside git, like the other content tools.
