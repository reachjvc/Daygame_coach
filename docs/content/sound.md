# The sound method

One fixed way for music and sound effects, used in every reel. His ask: "music and sound effects are 100% general. We
just need to find the right level / use of these ... as a 'tool' we will use repeatedly, i.e. we should find a way of
doing it, and always stick to that way of doing it" (CD1-2, 2026-11-30).

**Status (2026-11-30): proposed by Claude. He has not heard it yet.** It is on his page "The Sound Method"
(`~/.cache/daygame-research/content/pages.md`). Numbers marked (his ear) come from clips he judged; every other
number is Claude's. After his marks: write his words beside each number and delete this paragraph.

## How to use it (every reel)

1. Write a **sound sheet** (JSON) for the reel: the voice files, one music track, and each effect with its second.
   A sheet says what and when, never how loud. Fields and examples: the top of `tool/mix.py` and `sheets/`, both under
   `~/.cache/daygame-research/content/sound/`. A long effect needs its length `"d"`; a real song needs `"song": true`;
   `"full": true` puts the sound on the full-size picture (without it the tool writes a small preview).
2. Run `python3 tool/mix.py <sheet.json>`. It mixes with the levels in `tool/method.json` and writes the sound, three
   stems (voice, music, effects) and a report. The report must say PASS.
3. Run `python3 tool/words.py <name>.voice.wav <name>.wav`: a speech recogniser must hear the same words in the mix as
   in the voice alone.
4. A FAIL is fixed in the sheet (another track, an effect moved or dropped), never by changing a level for one reel.
   A level changes only in `method.json` and in this file, on his word. Clips that let him compare levels may
   override one setting on the command line (`music.under_voice=24`); the report names it.

## The levels (`tool/method.json`)

Measured against the voice with `tool/ruler.py` (the voice's loudness while talking; pauses don't count). How each of
his judged clips measures: `~/research/content-sound/his-ear.md` (private).

| Sound | Level | Whose number |
|---|---|---|
| Whole reel | -14 LUFS, true peak at most -1 dB | Measured: 65 of 69 Instagram reels in our niche play within half a dB of -14, so Instagram sets the level whatever we upload. Open with him: he 👍'd Same Night at -17 on a review page (r7-lv-17) after "still too loud" at -14 (SN6-2) |
| Music under a talking voice | 20 dB under the voice, the same level from start to end | Claude. His pick between 16, 20, 24 and none is on the page. Viral reels with talk and music: typically 14 under; half of the talking ones have no music |
| A real song under a celebrity talking | 30 dB under | (his ear) Reel B: the quietest of three, "this is probably the best. Not saying this is decided as the only way to do it for all celeb reels foreer" (R17-5); about 22 under: "the music does not work here" (R16-1) |
| Short effects (stamp, pop, knock, tick) | loudest 50 ms sits 12 dB under the voice's loud 50 ms | Claude. His pick between 8, 12 and 16 is on the page |
| Long effects (pencil, air rush) | 26 dB under the voice | (his ear) a pencil peaking 16 under: "too loud" (SN7-6); peaking 20 to 28 under: liked or no note |
| Reel with no voice | music is the main sound at reel level; short effects 6 dB under it, long ones 12 | Claude |
| Room tone under his voice | 50 dB under | Claude |

## Music

- **Background music, never a song with singing**, and one track per reel, picked for the reel's main mood: calm (his
  own story), dark (the trap, the craving), hopeful (the way out), a slow soft beat (text reels, timelines, lists).
- **From our own set only**: `lib/music/` (32 tracks; source and licence of each in `lib/MANIFEST.tsv`, numbers for
  picking without ears in `lib/musicscan.json`). 12 first picks, 3 per mood, are on the page for his 👍; write the
  liked ones here. All are free for business posts with no credit line.
- **When**: on from frame 0 (0.3 s fade in), no rise and no dip, a 0.3 s fade at the end (a near-cut, as 43 of 53
  viral reels with music end; reels loop). About half the viral beds rise toward the end; ours does not yet.
- **A phone must be able to play it**: the tool fails a track of ours with less than a third of its energy above
  300 Hz. Many dark tracks are bass only: of the 14 in the set, "Xanthos" and the 8 public-domain ones added last pass.
- **Celebrity reels** keep the man's own band under his part ("i would prefer having some of their real music
  playing", R12-3), at the real-song level. Those songs are copyrighted: whether they stay in the file or music is
  added in the Instagram app ("Sounds good", R13-3) is his open call on the page.
- **In the file, not added in the app** (Claude's pick for our own reels; his yes or no is on the page): Instagram
  says its song library is for personal use and closed to some business accounts, TikTok the same, and an app slider
  cannot hold these levels.
- **Before the first post with a track**: check the post for a copyright claim (some free tracks are registered).
  36 of the files came from Mixkit by script, which its terms forbid: download those again by hand before posting, or
  use the public-domain ones (`~/research/content-sound/libraries.md`, private).

## Sound effects

- **Only when something on screen moves, on that frame**: a stamp lands, a pencil writes, a page turns, the camera
  pushes in. Never on a plain cut. He wants them: "we definitely need some sort of sound effects, just not entirely as
  dominating" (SN6-5).
- **Nine kinds, one job each** (keys in `tool/kinds.json`): `stamp`, `pop`, `tick`, `knock`, `paper`, `pencil`,
  `whoosh`, `slide` (an air rush), `chime`. Short kinds have 2-4 files that take turns; `pencil` (made by
  `tool/house_pencil.py`, his liked Same Night sound) and `slide` are one long file each, read from a new spot every
  time. A new kind is added there with a free-licence file, never picked per reel.
- **At most 4 short effects in any 10 s** (Claude; the busiest viral animation has about 5, talking and celebrity
  reels none). Long ones don't count.
- **No low rumble in long effects**: nothing above -50 dBFS below 150 Hz. On Same Night's pencil he heard "a 'drawing
  of breath'" (SN5-endA).
- **He hears every new sound on its own first**: "it wouldve been effective to just show me the sound clip itself"
  (SN7-7).

## What the report checks

Reel loudness and peak; the music gap under the voice (on average, at its closest 5 %, and on a phone speaker); the
share of the music a phone can play; the loudest effect; rumble in long effects; short effects per 10 s.
`tool/hear.py` asks a sound-recognition model what a sound resembles: a wrong name (breathing, traffic) is the signal;
it misses most whooshes. `words.py` is a safety net, not a judge of taste: it still got every word with music 4 dB
under the voice.

## Open

- His marks on the page: music level, effect level, the 12 tracks, the 9 effects, music in the file, Reel B's songs,
  loudness of clips on his pages, and his yes to the whole way.
- Nobody has listened: Claude cannot hear. Every clip is checked by numbers only until he plays them.
- Not built: a rise toward the end, ending on a beat, more than one track in a reel.
- The tool and the tracks live in `~/.cache/daygame-research/content/sound/`, outside git, like the other content
  tools. Research (private): `~/research/content-sound/`.
