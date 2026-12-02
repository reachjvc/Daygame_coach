# Music and sound effects

His ask: "music and sound effects are 100% general. We just need to find the right level / use of these ... as a
'tool' we will use repeatedly, i.e. we should find a way of doing it, and always stick to that way of doing it"
(CD1-2, 2026-11-30). On the first proposal: "we try this, then ammend it" (SM1-1).

**Status (2026-12-02):** he rated round 1 "about 30% done" (SM1-12). Round 2 is on his page "Sound Method Round 2"
(`~/.cache/daygame-research/content/pages.md`). No level, count or list below is his until he picks it there. After
his marks: write his words beside each choice.

## What is his

- **Too loud, so far**: "music and effects are far too loud under my voice" (SM1-13); Same Night piano "at least too
  loud" (SM1-2); Outvoted "quite a bit too loud" (SM1-3); 24 under "still too loud, compared to my voice" (SM1-6);
  the effects in Snow Globe "quite a bit too loud" (SM1-4). Reel B at about 30 under: "this is probably the best. Not
  saying this is decided as the only way to do it for all celeb reels foreer" (R17-5).
- **Music**: "why would we not just add music ourselves, in the production stages" (SM1-10). "Nobody said always
  piano" (SM1-2, SM1-13). "we need to check against the original, against the percentage in the genre, and THEN decide
  what sounds to use, if we even decide to have sounds at all. This needs to go into a per category kind of thing"
  (SM1-5). "youre choosing from a very limited catalogue here, which does not seem like the way to go about it"
  (SM1-8).
- **Reel B has no music**: "if there's a 10% chance that it suddenly gets muted without my knowing it, then we shouldnt
  hae the music because then it is not worth it" (SM1-11).
- **Sound effects**: "we definitely need some sort of sound effects, just not entirely as dominating" (SN6-5). No list
  of allowed kinds: "why are these the only sound effects? is that a real rule, or something youve made up? if youve
  made up that rule, then it is 1000000% wrong, and you should definitely make sure to remove the rule, and go into a
  deep research to ensure that other such rules are not in the document / i am at the very least made aware of such
  rules" (SM1-9).
- **He hears a new sound on its own first**: "it wouldve been effective to just show me the sound clip itself"
  (SN7-7). A low sound under the pencil on Same Night he heard as "a 'drawing of breath'" (SN5-endA).

## Facts found (measured 2026-12-02; findings, not rules)

Source: `~/research/content-sound/viral-sound-study.md` (private). 73 reels, 53 viral; nobody listened; the groups
are small, so these are hints. "Steps under the voice": 10 steps is about half as loud.

| Our track | Reels checked | Use music | Under the voice |
|---|---|---|---|
| 1 Celebrity | The 12 viral posts of Reel B's five clips | 4 of 12 | 13-18 under |
| 2 Own films | Voice-over animations | 6 of 18; 1 of the 5 over 1M views | middle 12 under |
| 3 Text, 5 Timeline | Music-only text and list reels | 34 of 37; all 10 over 1M views | the main sound |
| 4 Selling | Talking heads | 6 of 10; 4 of 5 over 1M views | middle 16 under |

- Instagram's "Original audio" label hides music: 17 of 31 such reels had music in them.
- Sound effects: none in talking heads and celebrity clips; 4 of 12 voice-over animations without music have clear ones.
- Every upload plays at about -14 LUFS (65 of 69 files within half a step).
- Songs: of 19 song reels since 1 Oct 2026 one song came back (a competitor's "Cowpoke", 5 times). They are label
  songs a business account cannot put in its file.
- Catalogue: our 32 tracks (`lib/music/`, `lib/MANIFEST.tsv`). Pixabay Music (300,000+ tracks, free for business, no
  credit line, hand download only), YouTube Audio Library ("attribution not required" tracks only), Mixkit (hand
  download only). 36 of our files came from Mixkit by script, which its terms forbid. Details:
  `~/research/content-sound/songs-and-catalogue-2026-12-02.md`, `mute-2026-12-02.md` (private).
- Instagram can mute music after posting: its help page says audio "can become muted as a result of any changes made
  to these agreements"; you "may" get a notice. No number exists for how often.

## The tool

Lives outside git in `~/.cache/daygame-research/content/sound/` (`tool/mix.py`, `tool/words.py`, `tool/method.json`,
`tool/kinds.json`). `mix.py` mixes a reel's sound sheet with the numbers in `method.json`. Those numbers are Claude's
starting points, not his: music 20 under, short effects 12 under, long effects 26 under, room tone 50 under, a song
under a celebrity 30 under; `kinds.json` lists only the effect files we have. Removed on 2026-12-02 because they were
Claude's: no singing, our 32 tracks only, four moods, one track per reel, nine kinds only, effects only on motion, at
most 4 per 10 s.

## Open

- His picks on the page: music level, effect level, how our reels get music, who downloads from Pixabay by hand, the
  score.
- Nobody has listened to anything: Claude cannot hear.
