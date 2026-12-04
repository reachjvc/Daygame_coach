# Coach-video pipeline

Turns daygame coach videos into checked transcripts (clean words, who said each line), then labels each line (LDG stage, tags). The result is raw material for the app's practice scenarios. The one doc for this area. Other files: `docs/video-pipeline/hard-won-facts.md` (engineering lessons), `~/research/private-docs/pipeline/private-facts.md` (private: names, ids, links, file map).

Goal: a whole-video method he trusts so much that he checks almost nothing: "a quality where i have to look at very little or nothing at all, i.e. fully automated. That is exactly what we want." (2026-11-19). Still active (his answer, 2026-11-26).
Coach A and coach B are the two coaches he named first (his Pipeline Check note of 2026-11-21).

## Right now (checked on disk 2026-12-04)

- `PAUSE_CLAUDE` (`~/.cache/daygame-research/capture/prod/`) does NOT exist. He lifted it in chat on 2026-11-27; the old file is kept as `PAUSE_CLAUDE.lifted-2026-11-27`. It is his switch: never create or delete it yourself.
- His stop order of 2026-11-27 21:01 still stands: "make sure no jobs randomly just start again". No coach-video batch job (`run_set`, `run_gaps`, `who_watch`) starts until he says so. None is running. Film and reel GPU jobs are separate and unaffected.
- His last verdict (Go Check round 2, 2026-12-03): "no" to running the rest. Words "very good"; who said it fixable by logic; tags and stages "need a lot of work".
- Newest page: Tags then Stages (2026-12-03). He has not marked it yet (0 marks, 0 notes on 2026-12-04). Read his marks before any change to tags or stages.

## His rules (his words, dated)

Quality and scope
- "It is better to have a sample of 100 videos that are high quality, than 2000 that do not work properly." (2026-11-11)
- Test every link from the download on: "I asked you to comprehensively test out how we get the best quality ... something that works for 2000 videos down the line" (2026-11-12). No silent defaults: test a link, or say plainly that it is untested.
- Capture everything early: "if we later find out that we need a 4th variable ... it is probably quite expensive to go back and retreive it" (2026-11-11).
- "minimize the use of LLM in the long term for things where it is not needed, but it is so alfa omega that we get the quality right" (2026-11-11). "minimize our token usage" (2026-11-23). "Make me aware if you cannot correctly measure token usage" (2026-11-11).
- Order, newest wins: "Lets finish [coach A] first, then [coach B]" (2026-11-21), and on 2026-11-27 "start with coach A, everything not yet done". Videos without the opener go in a second bucket, not out; "continually update how many videos there are"; use every approach in a compilation eventually, "especially for the coaches we like the most" (2026-11-11).
- Whole videos are the unit: "prioritize taking a few videos fully, i.e. ALL of the video, even if it has multiple convesations" (2026-11-23).
- Before asking him to grade: "be absolutely sure that you give me something that would settle a big amount of your debate" (2026-11-19).
- More labelling only after he checked it: "was i not supposed to check if your labeling is correct, before just telling you to do more?" (2026-11-20)
- "I am afraid of too many rules. My experience is that it becomes brittle and drifts anyway." (2026-11-11). Use principles and worked examples; one signal alone is weak, several together are strong (his note M3).

Words
- Never drop a line: "I would rather have that i need to listen to some stuff, than you drop something entirely." (2026-11-18). Words a machine heard that no line holds become "maybe heard" marks or a card for him.
- Lone overlapping words: "If the conversation is still comprehensible, then that is not an important detail to get 100% correct." (2026-11-19)
- A speaker step only labels; it never changes words (capture plan Q4, he accepted 2026-11-14).

Who said it
- "in 85% of cases, it will always just be the coach, if its a man talking. But it is naturally important that we dont produce a pipeline with some wrong labels." Doubtful "other man" lines go "to the side" for a later look (2026-11-19). Closed: "I accept that the 'other man' thing is now finished" (2026-11-20). Settler v8 stays.
- Students: "students should not be him" (2026-11-20). "he would be student N, where N goes from 1 to N in each video. Students are not part of the voice catalog." (2026-11-22)
- Yes to a voice catalog of the coaches and to a reader of the whole set (2026-11-20, again 2026-11-22).
- A review is commentary, but know who spoke: "a review is definitely commentary"; "even in commentary, i would prefer knowing if the coach or the student said something" (2026-11-30).
- Talk to camera never gets a stage: "That is obviously NOT a stage in the LDG, it is simply commentary!!!!" (2026-11-21)

Labels
- "the stages are the LDG" (2026-11-22): open, stack, vibe, invest, close. No "outside": "it is all part of the close" (2026-11-21).
- Tags (2026-11-23): "Mostly it seems i want all of the tags"; "We should call this assumption"; a line may carry several; "he answers" stays apart from "about him". On video 1: "he cannot be the one initiating investment"; "everything in a conversation must have a tag".
- "We should definitely lean on what he says about the things happening in the conversation, when we hear them happening" (2026-11-20): the coach's own words decide a label.
- Mistakes have weights: "It is not really that big a mistake if i think it could be 2 things, and youve chosen one thing. It is more egregious if you completely miss the mark" (2026-11-11).
- A stage comes from the whole situation: "A stage is not defined by any one thing ... it is about the totality of the situation." "my intuition would be that youre too quick to progress the stages, because you \"think\" every stage has to be hit." (2026-12-03)
- Clips that do not show the whole conversation: "we need another system. There, the phases are not as important." (2026-12-03) Talk-only videos: never skip; transcript only, filed as non-infield. One-pagers: just a list of the common things that will get filled in.
- His other label principles (2026-11-11, notes S2-S4 and M1-M4 on his Finished Video page) go into every label guide. The text lives only on that page (link in private-facts.md).
- Where his label decisions now live (private, in `~/.cache/daygame-research/labels/`): `guide-v15.md` (speakers, 21 tags and what each means, invest rules; lines marked "(owner)" are his, the rest is Claude's proposal) and `stages-v16.md` (stage rules over whole conversations). Read both before touching a label.

Check pages
- Whole conversation as context, then a small sample to grade, then Claude's own doubt marks: "theres a difference between something being wrong, and something being wrong that you knew with high likelihood would be wrong" (2026-11-21).
- Every line the same full card (2026-11-18); clip lined up "exactly with the right lines" (2026-11-21); stage colour on the left (2026-11-21); video link and context for each set (2026-11-20); each card says what to judge (2026-11-19); symbols and colour over text; show what the editor muted and what the coach says about it (2026-11-11).
- "When i tell you that ive made notes, you need to next time tell me the sequence of steps" (2026-11-21).
- Round 2 (2026-12-03): "i dont need to view ALL of my notes again ... You are welcome to ask me some things youre unsure about". Ask only what needs him.

Machine
- His pause: "just pause it until i say so. It is fine that we transcribe etc., everything that is only GPU" (2026-11-20).
- Every GPU job goes through `~/.cache/daygame-research/tools/gpu_gate.py` (his rule, 2026-11-21; details in memory note machine-limits).

Later tracks (his asks, not started)
- Body language: "crucial that we gather these types of data immediately" (2026-11-11); his idea: a cheaper model on many frames. Situation card per set (place, alone or not, headphones and so on) for scenarios (2026-11-13). Her nationality only from what is said, never from looks (2026-11-14).
- Tone: "build a list of things we're quite sure of, and then test it" (cocky, needy, insecure; 2026-11-11). His test: learn on 10 videos of one coach, check the 11th, then another coach, then his own voice note.
- From his video 1 notes (2026-11-23, check with him): a list of opener compliments; fragments of conversations are worth less as practice than whole ones; maybe a third label layer.
- Practice goes node by node from the opener; app scenes use generated pictures, never video frames (2026-11-09; Claude's notes of his words, check with him).

## What is true now (private counts in private-facts.md)

- Method (proven 2026-11-18/19): per stretch, download the original-language audio; GPU: 5 word machines, 5 speaker machines, 2 voice prints, a man/woman reading and a two-voice split; two Sonnet judges write the lines with doubt marks; a fixed rule step (settler v8) settles disagreements; Opus judges word differences. Driver `capture/code/run_set.py`.
- Proof: big test of 1,289 lines. Every "sure" line he checked was right; errors were who speaks in crosstalk and dropped one-word replies. His verdict: "mostly very high quality ... the test has been concluded" (2026-11-18). Settler v8 passed the frozen test.
- Words: "95-99% correct ... good enough" (2026-11-27). Tags and stages need another round (2026-12-03).
- Production: 148 sets from 7 coaches (`capture/prod/sets_all.tsv`); 98 finished pieces on disk (86 sets, 12 whole-video stretches). Most of coach A is done; coach B partly; the other 5 coaches almost not. 5 whole videos are fully done (words, who v2, tags v15). Whole-video work: finished sets and the stretches between them are joined; who is fixed by Opus reading the whole video plus Sonnet reading frames; one Opus labeller uses the guide.
- Older labels (v1, v1.1, v11u, old 6-stage scheme) were never checked. Do not use them.
- The old pipeline (`scripts/training-data/`, stages 01-10): last run 2026-08-05; fed the app's Q&A data. Not used for this work.

## Known faults

- Set start and end times (`sets_all.tsv`) were never checked against the video; one set is cut wrong at both ends; a machine hint says 10 of 70 sets do not start at the open and 17 end mid-talk. Whole videos avoid this.
- Read check of 62 sets (2026-11-20, text only): about 3.5-4% of lines misleading, most often talk to camera mid-set labelled as the coach talking to her.
- The 78 finished sets still use the old who labels (him, her, vo, other). His approved fixes (student N, commentary) run only in the whole-video run. 41 videos have a who file: 22 on who v2, 19 on v1. No voice catalog exists yet.
- Labels on video 1 (his notes 2026-11-23): invest called too early, lines without a tag, "laughs" mixed up with "plays along", "assumption" used after she had already said it. Fixes are in guide v15 and v16; not yet confirmed by him.
- The Canary speech model crashes on pieces of about 130 s ("CUDA driver error: device not ready"); 4 whole-video pieces have 6 of 7 machines.
- Age-limited videos need a signed-in YouTube cookie, which is not used, so they are skipped.

## Next steps, in order (Claude's plan; nothing runs without his say)

1. He marks the Tags then Stages page. Then read every mark and note, fix tags first, then stages (guide v15, v16).
2. A new trust check with a bar he sets (question 6). The old bar "0-1 wrong of 5" was Claude's; he said no.
3. Only then restart coach A: 79 gap pieces of 25 videos are queued (`whole10/gaps-ss.tsv`), then who fix and labels per video. Then coach B, then the rest.
4. Voice catalog: his yes stands; Claude's timing is after the who fix is measured (Claude).
5. Later tracks above, after step 2 (see question 1).

## Questions for him (Claude's recommendation after each)

1. Body language: he said "crucial ... immediately" (2026-11-11) and "capture everything early"; Claude put it last. Recommend: start a small frame test now on the 5 finished videos. Cost if wrong: going back for frames later is expensive (his own rule); starting now costs GPU time.
2. Second stage per line: he asked twice (2026-11-10, 2026-11-11). Guide v15 has it; stage guide v16 (2026-12-03) marks stretches, so it is gone. Recommend: leave it out until he sees v16 results. Cost if wrong: labels re-run.
3. Third label layer (stage, what happens in it, technique), from his 2026-11-23 note? Recommend: not yet. Cost if wrong: low.
4. Age-limited videos: use a signed-in cookie from his YouTube account, or skip? Recommend: skip (risk to his account). Cost: fewer videos.
5. App Q&A (old pipeline) ignores chunk confidence (`src/qa/retrieval.ts:407`); waiting for his go since 2026-07-08. Recommend: fix, small. Cost: wrong answers keep ranking high.
6. What bar must a stretch of lines meet before the rest runs without him? Recommend: he picks after the tags and stages round. Cost: a wrong bar runs bad labels on thousands of lines.
7. After coach A and coach B, which coaches next? He said "especially for the coaches we like the most". Recommend: he names them. Cost: low.
8. Tags and stages in one pass (his expectation, 2026-12-03) or tags first then stages (Claude's pick, built that way)? Recommend: two steps while labels are shaky, one pass later. Cost: one extra round.

## Where files are

Repo: this file; `.claude/rules/data.md`; old pipeline code `scripts/training-data/`; its inputs `docs/pipeline/sources.txt`, `excluded-videos.txt`, `source-classification.txt`. Private, under `~/.cache/daygame-research/`: `capture/` (prod, final, code, gold), `whole10/`, `labels/`, `tools/`. Full map: `~/research/private-docs/pipeline/private-facts.md`.
