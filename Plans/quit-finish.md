# Quit tools: finish them one by one

**Status 2026-12-19:** "Tools for quitting" is live at /quit; nicotine has its own content, the other 7 addictions are
open with shared text. Nothing is "done" yet. Every open decision, from all the quit chats, is on one page (see "Now",
first entry); a chat that owns a part reads his marks there as well as on its own round page.

## What this is

Free quit tools, nicotine first, then the other addictions (your CLAUDE.md: "a suite of 'quit' tools for all
relevant addictions"). Visitors find the tools and the tools lead to coaching. We finish them one at a time, on
phone and computer, until you say "this is done". A done tool is not changed again unless you reopen it.

## Status

Status words: not started, building, checking, waiting for you, done (date and your words). Address:
https://10kdaysclub.com/quit/nicotine/<id>. Checked 2026-11-26: the 13 load; "later" ones and coaching are "not found".
Bug hunt of 2026-11-27 (independent checkers, phone and computer, live site): 82 findings, 3 break a tool, 22 hurt
it, 57 polish; a second check confirmed them. The fix round on all 13 tools runs since 2026-11-28. Reports (private):
`~/.cache/daygame-research/quit-finish/bughunt-2026-11-27/`. Best time to try a tool: after that round ships.

| # | Tool | id | Status |
|---|---|---|---|
| 0 | The frame: menu, page titles, shared record, links | – | live; no check by you (no screens of its own; Claude's call) |
| 1 | Your quit date | date | waiting for you since 2026-11-19 (no task found on your daily page) |
| 2 | Craving now? | sos | 21 Dec, his note "we need to actually fill it out": the 8 tiles open working tools (breathe, ride the wave, text your people, move, path puzzle, bubble wrap, what is it telling you, your reasons with a photo) and "Set up for later" works; one phone screen; source `src/quit/page/js/15-sos-tools.js`. Waiting for his try |
| 3 | Your record | record | 26 Dec, his notes "seems like a placeholder page with it showing 28", buttons "look more tempting": loops count from 0 (old visits get the example 28 taken off once, mark `lp`); what waits today is lit, what is done gets a tick (`lesOn` = lesson read today). Waiting for his try |
| 4 | Slipped? Restart today | slip | waiting for you since 2026-11-20 |
| 5 | The 12 lies test | beliefs | waiting for you since 2026-11-22 |
| 6 | What you'll feel, and when | symptoms | waiting for you since 2026-11-20 |
| 7 | If-then plan | ifthen | waiting for you since 2026-11-20 |
| 8 | Daily check-in | checkin | waiting for you since 2026-11-20 |
| 9 | What it costs you | cost | waiting for you since 2026-11-22 |
| 10 | Your story (was Your past attempts) | past | live since 2026-12-21 |
| 11 | Today's lesson | lesson | waiting for you since 2026-11-20 |
| 12 | How people quit | how | 26 Dec, his note "it needs to be tailored to each addiction / sub addiction chosen": one page per addiction, own facts per kind; waiting for his look |
| 13 | What it gives you | gives | waiting for you since 2026-11-22 |
| later | Tell someone, Money on the line, Clear-out list (you: "not sure if useful"), What helps besides apps, Who you are now | tell, stake, clear, besides, identity | not started (grey "Soon" on the menu) |
| later | Talk to a coach | coach | hidden; his offer of 25 Dec built in ($500: a 50-min first call, 3 more calls, daily texts); his picks on the coach path page (B3) |
| new | Our own belief tool, for any area of life | – | clickable draft v2; waits for your picks on the decision page (see "Now") |
| next | Weed, alcohol, gaming, porn and more (your CLAUDE.md list) | – | not started, hidden (weed, alcohol, porn have data files) |

## The check of every addiction (30 Dec)

- What he does is said in his own word everywhere through `js/12-words.js` (`QuitWords`: "Did you drink today?"). New
  screens use it, never "use". "Something else" is asked for its name (`S.otherName`).
- Every belief has swaps. Craving now, "Talk to someone": one button asks Google's AI for the help line that fits his
  addiction (`js/16-help-lines.js`, words in `data/lines.json`). His pick, 31 Dec: we keep no phone numbers per country.
- Open, for him: gambling's own beliefs ("I can win it back"), kinds inside alcohol, gambling, gaming and phone, what a
  clean day is for phone, and lesson facts (nicotine 16, weed 12, alcohol 11, porn 8, phone 5, gambling 5, gaming 2,
  Something else 0). "Something else" sees only 6 of the "it helps me" beliefs.

## Your decisions that still hold

- 2026-11-19: "a list of tools we intend to have, and then begin working on finishing them one by one, on both
  browser and mobile, so that i can say 'this is done' and we dont have to think so much about it anymore".
- 2026-11-19: you do not want to review the ~70 lab variants (Claude's summary). Never add a "pick a variant" step.
- 2026-11-19, on release: "no need to hide it, just have it be where you intend it to be". So a built tool is
  open to everyone at once.
- 2026-11-26: Claude builds the site and the app. The plan for you to rebuild it yourself is off.
- Your data rule: what a person enters is kept on the server, never only in the browser (2026-11-18, Claude's
  summary, after a plan was lost to browser-only storage). Health answers wait for the person's tick first (18 Dec).
- 2026-11-18: the tools are free, at most a free account; only 1:1 coaching is paid; money in USD. On prices:
  "not sure about the prices". On the founder's voice in the tools: "not sure we need my voice" (check with him).
- 2026-11-18: no "men" in tool names (Claude's summary of your menu notes).
- Your notes on a tool are fixes for that tool, not new rules for all tools.
- 2026-12-21, "Until day 1" (last screen of Your decision and quit date): "it needs to be much more comprehensive ...
  a reminder of their reasons, reframes of their beliefs, their 80%". Now one tab per day before day 1, each built from
  the user's own answers (reasons, decision, top beliefs with answers, the 80% swaps, if-then line); words in
  `src/quit/page/data/prep.json`, code `src/quit/page/js/21-prep.js`, test `tests/e2e/quit/until-day1.spec.ts`.
  26 Dec, on its Why tab: the two ticks "go nowhere, and dont tell them to write it out on paper, because we will help
  them do it through the website". Now he taps the reason that hits hardest (`S.whyTop`; first in Craving now?, on Day 1
  and in the lessons) and writes his decision right there. Never send the user to paper for something the tool can hold.
- Your five-step plan in `src/quit/data/nicotine.json` (`planSteps`) is your own text, with small wording fixes.
  The tools link to its steps.
- Belief tools (your notes on the look page, 2026-11-21):
  - one master list of beliefs from all tools "where i choose which ones i do not like"; our tool "would perhaps
    just give feedback on each belief immediately, or after the test, without an email signup";
  - one belief tool = "a list of the most common beliefs that we curate + a tool where they write their own";
  - "beliefs are really about more than just nicotine or weed or addictions, but about life in general": the user
    picks an area (quitting, daygame, productivity, ...) and sees the beliefs for it; "i want to redesign part
    of my website" for this;
  - 2026-11-26, after marking the first beliefs: some beliefs exist for every addiction ("X calms me", "X is very
    hard to quit"). "This is very good to know, because then we have some foundational pillars, and we just move
    things around slightly depending on the type of addiction." So our tool is built on shared pillar beliefs,
    with per-addiction wording on top. A 👍 on a wording also means he likes the replies under it.
  - How you mark beliefs (2026-11-26): everything from the top of the list down to your last mark counts as
    done; Claude moves it off the page before your next visit. A kept belief keeps all its wordings and replies
    (👍 ones are favourites). You mark mostly with 👍, rarely Keep.
  - 2026-11-27, on the Belief Picker: one common wording per pillar, ideally "I need X to cope with ___" naming
    the situations, clickable per addiction.
  - tool r2's explainer page "is worth gold"; tool r4's guide and its guide to distortions: "take their words and things, then change things
    around strategically, then create a menu where everything seemlessly goes together".
- Belief answers (2026-12-01, decision page): plain voice, long (about 150 words), extras "Try this", one line per
  addiction, a fact, a last line; not your own voice for now. No source is named in the tool: "we steal like an
  artist, while changing stuff around enough". One general answer for all addictions plus a line each. The 12 lies
  test and "What it gives you" become one part called Beliefs; the other beliefs mostly follow Easy Way (30 Nov).
- How to work (2026-11-19): "just work independently, or give me the very worst contenders here in text".
- Studying real apps (2026-11-20): "I would prefer to not have to pay for any apps". You don't walk apps or fill
  forms yourself; throwaway inboxes are fine ("you can begin your work by using the throwaways").
- Coaching page (2026-11-19, rebrand before/after): "i liked the one on the left more, but theres nothing here now".
- Content rules for every tool (never screen the reader, edge for the 98%, every number shows who was counted)
  are your one-pager notes, kept as rules in `docs/research/addiction-one-pagers/RULEBOOK.md`. Your ideal for
  the "how it feels" graph: "surveying 1000 people every day" (rule 18).
- 2026-12-01: every page assumes addiction, for every addiction. No "not checked for addiction" or "not tested"
  anywhere: find a source or cut the line (RULEBOOK rule 2; done 2026-12-02, the validator refuses those words).
- One public page per addiction, linked from your book and videos (Claude's summary, one-pager notes). On
  2026-11-18 you said the one-pager is not the right frame for the tools. Are the pages still wanted? (check with him)
- 2026-12-05: nothing reaches the live site until "a full MVP across addictions, including several tools. Until
  then, nothing needs to be shipped". Prototypes are the work; what the MVP holds is being mapped in the quit round
  (session S4). Replaced on 2026-12-16 by the next line.
- 2026-12-16: the prototype flow replaces https://10kdaysclub.com/quit/nicotine ("Lets get this entire current page
  onto an artifact and replace it with the current belief tool so i can more easily access it"; the archive is done).
  Asked whole flow or belief test only, he said: "it should just be named quit tool. And in that you go through the
  whole flow, wherein you pick nicotine or whatever else, right now only nicotine is we're working on though."
  Then: "make it go live, as it is, it should be one simple click. Disregard the tests for it this time". Live since
  2026-12-16: round 9 of the prototype, cleaned (no review boxes, no other products' names or answers, no notes in the
  code), at /quit/nicotine. Answers stay in the visitor's browser only (breaks the data rule above until B1 is built).
  All 8 addictions open as in the prototype; only nicotine has its own answers.
- 2026-12-16, beliefs must fit the user (his note on the coffee belief, shown to a vape user): "these should all be
  flagged for me, so that in the future, i can make an easy choice on whether any beliefs do not really fit in the
  specific scenario, i.e. some things like that belief only works for cigarettes and roll ups etc., not for porn vape
  gambling and the like". So every belief and answer line is checked against each user type (the addiction and the
  way of taking it: cigarettes, roll-ups, vape, pouches, cigars, each weed form, ...). A line that may not fit goes on
  his page with a pick per user type (fits, Claude's new words, hide or cut); Claude never hides or rewords it on its
  own. Run this check after every new belief, wording, answer or user type (`fit-check.cjs`, see 0l). The coffee
  belief: his call, hide for vape.
- 2026-12-16, later: "it should just be called 'tools for quitting', and the old tools should not work. They should
  only be viewable in an artifact that i can click through." Done the same night: the page, the Home door and the
  menu row say "Tools for quitting"; /quit, the old menu (also ?preview=1), the 13 tools, the lab, coaching and the
  other addictions' pages redirect (307) to /quit/nicotine; their browser tests are gone, one test checks the
  redirects. The app's separate Beliefs tile left with them (the belief test is inside the flow). The old pages
  (`app/quit`) and the lab (`src/quit/lab`) are deleted; the old tools' parts in `src/quit/tools` and
  `src/quit/components` stayed until 21 Dec, when they were deleted (never mounted; checked by import, route and test search). Addresses served by a file in `public/` are listed
  in `src/shared/staticPages.mjs`; pages link to them with `components/SiteLink.tsx`, a plain link (`next/link`
  fetches them in the background and gets 404, which kept the live check red from 16 Dec). Known flaw of the
  stopgap page: the back and restart buttons and one link are 40px tall, under the 44px phone minimum; the rebuild
  fixes it. Also fixed: the first live copy carried his review notes in its data.
  He asked "why are we not just automatically making it so that it saves to the database? is what we're doing
  here what a good developer would do?" Answer: no. Next live job: rebuild the flow as real pages of the site that
  save every answer to the account (B1), with tests, then delete the old tool code and `public/quit-tool.html`.
- 2026-12-17, his ask: "change the URL, delete the old URL, take your recommendation to save immediately for the
  user, and on signup save for the account." Done: the page is at /quit, old addresses 404. `public/quit-save.js`
  (first in the page's head) sends the page's `qf*` storage to `/api/quit/answers` about a second after each change;
  table `quit_answers` (live since 17 Dec), one row per visitor (signed http-only cookie) or account. Sign-up
  (`/auth/confirm`) or the next call while signed in moves a visitor's row into the account; an account that already
  has answers keeps them. A save based on an older copy is refused and the page takes the newer one. Visitor rows
  unused for 400 days are deleted nightly. The rebuild as real pages (above) is still the long-term step; it reuses
  this table and route.
- 2026-12-17, evening, his ask: "a user should see a button, that will have them make an account and then save the
  data, and we shouldnt save it unless they want. I do not want a note that they can see all the time." The silent
  save above breaks GDPR Art. 9 (addiction answers are health data; porn also sex life: explicit consent needed).
  `quit_answers` had 0 rows when checked. Claude's proposal (Save top right; sheet with email, password and one
  unticked box; answers only in the open tab before that; real delete; same tick at sign-up site-wide; DPIA; 18+),
  4 button looks and 3 questions: page "Quit tool saving" https://claude.ai/artifact/DrYRTwYVtp7fiYavpj1Xzw
  (db `notes/`, `thumbs/`, `picks/`). His marks: look 1 (outline pill, cloud, "Save"); XP in the sheet title; and
  "perhaps after the first belief tool, when you get the book, there should be a popup asking users to sign in, to
  save, or continue. It should be obvious that it is free either way". His go: "You can go ahead and do these things".
- 2026-12-26, his report (after confirming he was "taken back to a step behind"): from the sign-up on, the answers live on
  the phone, so the email link's new tab carries on where he was; unconfirmed after 7 days, or "Start again", they go
  back to the tab only. The link opened in another browser: the first browser
  asks and logs itself in, then sends what was answered since (same day, "The book" under "Where things are").
- 2026-12-18, built: answers live in the open tab until a choice;
  "Keep on this phone only"; or a free account with an unticked box, recorded in `consents`.
  The sheet also opens once when the journal is handed over. Delete erases for good and takes back the yes. Visitor
  rows, the cookie and the 400-day job are gone; unconfirmed accounts' answers go after 7 days. Site sign-up has the
  same tick (`site-v1`); signed-in accounts without it are asked once. 18+ accounts.
  Claude's picks (his to reverse): no choice = open tab only; sign-up from the
  sheet runs on our server so answers are kept at the tap; the account's saved answers win on login; the button keeps
  the word "Save". Risk check and data list (private): `~/research/private-docs/business/data-protection.md`.
- 2026-12-18, his marks on that page: delete the 3 test rows and go live (yes); no lawyer ("no, flow looks fine");
  "if they sign up, we should just assume to save everything permanently": now one box and one wording (`site-v1`)
  on every sign-up, the quit sheet too; the email link "can this be changed?": now a token link that works in any
  browser (`supabase/templates/confirm-signup.html`).
- 2026-12-19, live on his "change #2" (in place of his own walk of the flow). The migration and the email template
  had gone live on 18 Dec ahead of the code; no sign-ups came in between. The silent save is off.

## Now

**Open decisions, one page (19 Dec). Replaced on 20 Dec by "0v. Part by part" below; the page now says so at the top. Do not send him this link again.** His ask (chat "Quit overlap", after several chats ran rounds on the same steps):
"make one page for me to look at. At the top of the page, include the tool with the skip feature, and then have a list of
all the different decisions, variatns and so on". Page https://claude.ai/artifact/6aSpR7Qdm7B1SkLetT2kqV: the live tool
with "Skip this part" (fills and passes every screen of the part on screen, stops on the next part's first screen), then
"Start here: the 10 that hold up the next build", then the other 36 by step, each with a pick, 👍, note and a link to the
page where it is built. db `choice/hub-<id>`, `notes/hub-<id>`, `hl/`. Source (private): `~/.cache/daygame-research/quit-hub/`
(`mkdec.py` holds the cards, `python3 build.py`, `node test.cjs`, `node test2.cjs` for the skip). Add a new round's open
questions there, and move answered ones off it. Pages it lists as skippable: round 10, quit steps 1-2, 5 steps, Your
story 1-2, rounds 5-9, hero round 2, belief test 2 and book v7.

**0. The whole flow as one prototype (2026-12-01).** Your ask: "make the changes, and let me see the tools as you've
intended it from start to finish". Page "Quit Flow, Start to Finish" https://claude.ai/artifact/Ug6LyTzbZuAeSTPMjn9To8
(phone/computer switch; per screen: what changed from your note, 👍, note; db `notes/<screen>`, `thumbs/<screen>`).
- Order (2 Dec, his ask "like a real user will see"): the door (8 addictions), what you use (nicotine, alcohol, weed
  only), then the live site's menu of tools (same groups and names; 12 open in the prototype, 6 grey "Soon"). Each
  tool is its own short run and ends on "Back to the menu". Beliefs opens straight on "X helps me…" (own-words field
  on top, "Why beliefs matter" folded under the grid), then the answers, the other beliefs, a close. The old
  one-long-line order was Claude's proposal and is gone.
- Start steps (2 Dec, your order "right after ... what they want to quit (+ the sub category)"): door, what you use,
  Why (reason tiles + own words, never blocks), how much, the big number, then the menu. Porn asks how often + minutes
  per session in bands, like Brainbuddy, Unchaind and CURE. Your reasons come back on the cost result, "Craving now?"
  and the slip result. No goal step (Claude's call: the door already says "quit"). Tiles are Claude's draft; all
  11-20 options per addiction, with sources, are in the Why screen's review drawer (👍 key `why-<addiction>-<id>`).
  Research: `~/research/quit-flow-2026-12-02-onboarding/` (22 apps), answer page https://claude.ai/artifact/Nd8B6zvM3AYb2DLhMbxdBb.
- 2 Dec, later: nothing is pre-ticked anywhere (his question). Alcohol has no "what do you drink" step; joints and
  edibles have their own drawings. Each belief's answer screen is now an options deck (his "i only work on it here"):
  15 wordings, then every real answer, Easy Way first, one per card (👍, tappable sentences, note), then "what you
  kept" with our draft's extras and a combine note. Same data as the Belief Answers page; his marks go to the Quit Flow
  page's db (`thumbs/a-<belief>-<id>`, `marks/…`, `notes/…`, `c-<belief>`). Next: read his marks, combine the answers.
  Open: "how much" first? Real-product check (nicotine 14, weed/porn/phone ~20 products, alcohol still running):
  private `~/research/quit-flow-2026-12-02-onboarding/`. Nicotine: 4 ask first, 2 after the quit date, 5 after goals.
- 2 Dec, evening (his notes "never anything preselected", then "let there be a prefilled number too"): amount boxes
  start with a typical number he can type over (decimals, "0,8" works; Claude's picks: 12 cigarettes a day, 1 vape a
  week, 4 cans of pouches a week, 2 cigars a week); no addiction, goal, day or answer chip is pre-picked. Taps and
  numbers are saved only on Next; typed words are kept. Storage keys `qf3` (answers), `qfw3` (XP): the new keys reset
  his prototype XP to 0 (his ask); "Start over" in the review panel resets XP too.
- 2 Dec, night, his ask "how many beliefs do we NOT have in the first step": page "Belief Gaps and Answers"
  https://claude.ai/artifact/9zCdSZroBvySKrXFEYsLgp. 35 kept beliefs are not in the flow (3 "helps me", 7 common,
  7 thinking traps, 12 porn, 6 gambling) plus 9 "New?" cards; then 4 choices: when answers come, one answer shape,
  where "why beliefs matter" goes, where traps go (db `thumbs`, `notes`). Read his marks before changing Beliefs.
- Next round (his 2 Dec note): the answers go back to options. Per belief, the Easy Way answer first, then the other
  tools' versions, for him to pick or combine; names and wordings come with 10 to 25 alternatives.
  Built 2026-12-02: page "Belief Answers, All Options" https://claude.ai/artifact/6BavovgKBjErP4D1odvfsz. 23 beliefs
  (Part 1's 10 cards, Part 2's 12, plus "not that harmful", which Claude had left out) and the slip tool's name: 15
  wordings each (25 names), then all 323 real answers (274 of them Easy Way), then a "what you kept" card. Your
  marks: 👍, tapped sentences, notes (db `thumbs`, `marks`, `notes`). Next: Claude combines the answers from your
  marks. Source (private): `~/.cache/daygame-research/quit-copy/beliefs/tool/round2/` (build.py, wordings.json, test.cjs).
- Waiting for you there: which timeline look, the slip tool's name, the research's extra "helps me" cards (marked
  "New?"), and the nicotine-gum line in the craving tool (not in your 5 steps).
- "not checked for addiction" / "not tested" are gone from every live quit page, all addictions (e1cc8967, 2026-12-02;
  his: "you're the one who invented these, so can you not uninvent them?").

**0b. Warrior walk-in (2026-12-02).** Your idea: a level 1 warrior walks 1-2 seconds, then the menu of addictions
opens, and choosing one gives XP. Prototype page "Warrior Walk-in" https://claude.ai/artifact/FmPff7kofKouzoMNeupXdw:
round 1 showed four ways the menu opens; you 👍 A, the banners, and noted "keep it simple, yet make it more alive"
and "a step 1.5, where they then choose the subgroup ... and something happens here". Round 2 (same link) shows only
the banners, a livelier scene, and Claude's proposal for step 1.5: a second signpost, a flag per pick, then
a campfire for the tools. Your rule (2 Dec): XP is the same for everyone, never more for taking it in several ways:
50 for choosing, then 25 more: 5 per pick on "how you take it" and the rest at the campfire (your pick), so everyone
has 75. You: "i like this look enough to just keep it as is" (2 Dec).
The middle stop is a market stall (a second signpost looked like he walked nowhere). Stop 2.0 (your words): at the
campfire he chooses what to work on next; a "Next stop: Beliefs" banner sits on top of the full menu and the first tool
opened gets a walk through an arch. Open: your idea that he turns down into the page to choose; XP for this choice.
New order (2 Dec, with the price-step session): door = signpost, how you take it = market stall, why + how much +
what it costs = the campfire, then the menu. The Warrior Walk-in page now shows three looks for the menu of tools
(A trail, B quest board, C banners; db `notes/menu-a|b|c`), Beliefs lit up in each. Waiting for your 👍. Since 2 Dec the walk-in is also inside the Quit
Flow page (door, how you take it, menu; `warrior.js`, `warrior.css`, `test-warrior.cjs` in the quit-flow folder). db `notes/walk-a`, `walk-alive`, `walk-sub`, `walk-hero`, `walk-xp`, `walk-whole`. All XP
numbers and "Quest started" are Claude's placeholders. Nothing on the live site changed. Source
`~/.cache/daygame-research/quit-walk/` (`build.py`, `test.cjs`; round 1 in `v1/`). Waiting for your marks.

**0c. Warrior: loot, armor, map (2026-12-02).** Your asks: XP on the steps after "how you take it"; the price as a
scene instead of numbers being multiplied ("a bunch of coins popping from the animated warrior"); gear that upgrades
per level ("we will have a few levels"); the tools as "a treasure map that i choose from" instead of a list; and the
Why screen as "part of the animation". Page https://claude.ai/artifact/PvQcP1FgM1dPpu3LTTnaMY, eleven cards, one at a
time: XP on why / how much / price (level 2 lands on the price), Why A fire and B shield, Price A coin burst, B the
pile grows, C the thief, five armor levels, Map A treasure map, B the road, C the armory, and three open questions.
db `thumbs/<key>`, `notes/<key>`; keys `xp`, `why-a|b`, `price-a|b|c`, `armor`, `armor-l1..5`, `map-a|b|c`,
`xp-amounts`, `xp-levels`, `time-kind`, `whole`. Every XP number, the level steps, the gear per level and the words in
the scenes are Claude's placeholders. Nothing is in the Quit Flow page yet: next, read his marks and build his picks
into it. It replaces the three menu looks of 0b (never marked). Source `~/.cache/daygame-research/quit-anim/`
(`python3 build.py`, `node test.cjs`). Found on the way: `test-warrior.cjs` in the quit-flow folder now stops at
"how much" (nothing is pre-filled since the no-pre-tick change); not fixed here.

**0d. His picks are in the flow (2026-12-02, night).** His marks on the 0c page: 👍 Why A (fire), Price A (coin
burst), Map A (treasure map); armor "is fine ... a good start" and "the last level looking super awesome"; XP amounts
and levels "you choose all of this". His ask: "combine them now, so i can look it through in the way a user would
see it ... swap to alternative views ... or explicitly say 'this is a test page only'". Built into the Quit Flow page
(same link, `anim.js`, `anim.css` in the quit-flow folder; `warrior.js`, `why.js` call into them):
- Why: reasons are banners with a drawing, each one flies into the campfire and the fire grows.
- Price: the number counts up in the scene while a year of coins bursts out of him; the sum sits under "How we
  counted". Porn, gaming and phone drop hourglasses and count days a year.
- XP (Claude's picks): 50 door, 25 by the campfire, 10 why, 10 how much, 5 the price, 40 per finished tool. Levels
  at 100, 220, 380, 580, so the price is level 2 and the 12 open tools end on level 5. Gear changes per level.
  Since 11 Dec the level-up banner says only "LEVEL N", no gear words (your ask); the look still changes.
  11 Dec, your comments on v6: the "*" after each belief line is gone; "join in" is removed (same as "feel less
  alone"), so nicotine now sees 4, 5 and 3 belief lines; a yellow box under the phone names what to judge per screen.
- Menu: the treasure map. Five places, tap one, he walks there, its tools appear; "Show as a list" under it. Beliefs
  stays at the bottom with a "Start here" glow until the first tool is finished (his question top or bottom:
  Claude kept bottom, any place can be tapped first).
- Belief answers open on what the user sees (the 1 Dec draft) under an amber "Test page only" strip; his option
  cards are one tap away on that strip.
Warrior upgrades: his marks on the Quit Flow page's "Warrior upgrade: 5 variants" (11 Dec, db `thumbs/v6-wv-*`,
`notes/v6-wv-*`): 👍 1 armour tiers, 👍 4 the fox that grows ("yes, lets give him a pet that grows, with nr 1 og 5
too"), 👍 5 the camp grows ("add this too"). Not built until 19 Dec (missed). 19 Dec his ask: "right now too little is
happening ... creative ways of having him become more and more cool, so that we gamify the system more".
Page "Hero upgrades" https://claude.ai/artifact/3cTfghrcaJnNXqxHZvqyCZ (db `choice/hu-*`, `notes/hu-*`, `thumbs/hu-*`,
`hl/`): his three picks combined, ten looks (6-10 from clean days, Claude's proposal), five level-up moments (today's,
A forge, B light beam, C reveal card, D treasure chest), four ideas (a name per level, the next look in the XP bar,
a hall of heroes, a craving monster). Source (private) `~/.cache/daygame-research/hero-up/` (`python3 build.py`,
`node walk.cjs`). His taps (19 Dec): moment A, levels 6-10 yes, all four ideas yes with a 👍. His note: "your A B C D i
cannot view, so make a viewer where i can see it. Try to make the animation, the landscape, the character even better,
even grander." Cause found: the Level up button sat under a tall player, so on a phone the moment played off screen;
and a held animation "fill" left the camera zoomed (D's stuck world). Round 2 https://claude.ai/artifact/H6L8g6vSfHyo35JAGTwc8L
(db `choice/r2-moment`, `notes/r2-*`): a new shaded hero (face at 1-2, real sword and shield), a landscape whose night
turns to sunrise by level 10 with the camp growing into a castle, grander moments, one viewer that loops the chosen
moment by itself, level name and next-look outline in the bar (his yeses). Source (private) `hero-up/r2/`
(`python3 build.py`; checks `node twice.cjs` = every moment twice, all at rest after; `node looptest.cjs`). Videos of each
moment are recorded (`rec2.cjs` -> `vid/`) but the content gate lets through only video cut from his recordings, so
they wait for his OK. His round 2 marks (19 Dec): moment A ("the forge looks fucking awesome"), 👍 on level 10; then
"the hero page looks very awesome. Lets put that into the live tool." Live 19 Dec: the new hero and fox everywhere he
was drawn, the landscape of his level behind the start steps, the forge on its own screen at every level-up (tap skips;
reduced motion keeps the old banner), the level's name and the next look in the strip, levels from the tools and from clean days
(counted from his day 1; steps below), a tap on the strip opens "Your heroes" (all 10 looks, locked ones say
what unlocks them), "Gone, or almost" on Craving now shows him beating a smoke monster and counts once. Claude's call,
his to reverse: the forge also plays over the map. Same evening, his ask "lets upgrade him faster, and have lvl 8 be 30
days, 9 be 100 days and lvl 10 be 1 year" and his pick "levels 2-7 from the tools": level 2 after the start steps, 3
after 1 tool, 4 after 3, 5 after 6, 6 after 10, 7 when all 14 are done (nicotine); 8, 9, 10 at 30, 100, 365 clean days,
also before every tool is done; the most clean days ever reached count (a new day 1 takes no level away).
Code: prototype `quit-beliefs9/hero10/` (`patch_build.py` adds it to `build.py`; `test-build.sh` = a test build), a
few lines in `warrior.js` (marked "Hero live"); tests `tests/e2e/quit/hero.spec.ts`.
Open, his ideas, not built: reasons as badges on a shield on the main dashboard; another gear upgrade for a second
addiction; whether porn's price should lead with something other than hours (our saved forum study: 15 of 32 checked
accounts were about cost, 10 about shame, 7 mixed). The cost tool inside the menu still shows the old sums.

**0e. Beliefs: three screens, answers close to r1 (2026-12-03).** Your notes on the Belief Grid page
(https://claude.ai/artifact/5v5NJpB4oURqBtyXcocSyQ) and in chat, built into the Quit Flow page (same link as 0):
- "X helps me…" is three screens in a row: Feelings, Fun and company, Body and head (your "each of those becomes a
  screen"). The "only for some addictions" cards moved into them (your pick). Nicotine sees 4, 6 and 3 cards.
- One card "cope with stress and anxiety" (your pick). "Feel better when I'm down" and "enjoy myself" are one card,
  "feel good" (you: "those 2 seem to be the same to me"). "Enjoy my morning coffee" is its own nicotine card, next to
  relax (you: "it is both relax, AND ... the morning coffee may seem more enjoyable").
- Every nicotine card opens on our own answer, written close to r1: same points, same order, our sentences, its
  sign-off lines naming itself swapped for ours (your note on the stress answer). Cards r1 never answered (feel good,
  escape, buzz, feel less alone, morning coffee) mix r1's general points with the best other answer (your pick).
  Nicotine only for now (your pick); the other addictions keep the 1 Dec draft or say "no answer yet".
- Behind the "Test page only" strip: the card's wordings (ones that finish "X helps me" first, then "said another way";
  "Use on the card" swaps the words everywhere), then every answer about this addiction, ours first with what it was
  built from. Your Belief Grid 👍 and notes were copied onto the same cards.
- Claude's calls, open to change: which screen each card sits on, the three screen names (10 options each in the review
  drawer), your own words on the last screen, no extra "For nicotine" line. A card shows wherever the Belief Grid or
  the agreed 27 Nov list showed it (the Grid's narrower lists were Claude's and had hidden sleep for porn).
- Source (private): `~/.cache/daygame-research/quit-copy/beliefs/tool/round5/` (`build.py`, `ours.json` = the 13
  answers). Next: read your marks on the answers, then the cards and answers you still want to define.
- 3 Dec, his ask: select any words on a screen, tap "✎ Note on this", write a rewrite or comment. Saved notes underline
  the words and are listed in the review drawer (db `hl/<id>`: screen, quote, kind, text).
- 3 Dec, his verdict: the page is not logical (four counters, four note types, answers one at a time, the panel covers
  text, no visible reset). Fixed so far: Back is remembered after a reload; a "Start from the beginning" button on top.
  Built after his yes (3 Dec): the phone shows only the user flow; 57 open choices sit in yellow "Your choice" boxes under
  their screen (Why reasons, belief screen names, card words and answers for part 1 and 2, timeline look, slip name, gum
  line), all options visible, picking changes the screen; db `choice/<id>`. Next: read his choices and highlights.

**0f. Quit Flow v2, with versions (2026-12-04).** Same link as 0. His rule: every page on one job gets versions, with a
picker on the very top (v1 = the page he marked on 3 Dec, frozen; v2 = newest), plus a "Keep in mind" list he can add to
(db `keep`). v2 part 1 = the flow with his 3-4 Dec notes in: no "Who was counted" on facts, no "Try this today" or last
line after each answer, the intro's last paragraph and steps gone, the escape and stress lines he flagged cut; a new
screen before the answers (12 wordings), 12 versions of the stress answer's second sentence, three new relax answers
that don't repeat the stress one (A is on the screen). v2 part 2 = variants: the 1-5 belief rating four ways, three
screen layouts by the belief groups, every belief he kept (38) with In / Later / Out (db `bel/<id>`), five suggestions
(Claude's). Claude found no 1-5 rating in Easy Way's saved texts or a web search; asked him where he saw it.
Next: read his marks (notes, thumbs, choice, hl, bel, keep).
- His rule (4 Dec): the flow (warrior, XP, coins, map, Back/reload behaviour) is the standing harness of this page;
  wording work happens inside it and every new version keeps it. 4 Dec: 18 flow bugs he flagged or Claude found were
  fixed in the shared quit-flow files (checks: test-warrior 50, test.cjs 190).

**0g. Quit Flow v3: Easy Way's rating (2026-12-04).** Same link; v3 on top of v2 and v1. His note: "just go use the
tool, and youll see that you rate the belief all of the time". Claude had searched Easy Way's site and book texts, not
our own 14 Nov walk of their online consultation, which has it: nine beliefs rated 1 (agree strongly) to 5, three per
screen, all required; the result email gives each belief "Answer: n" and a "you believe, but" text (1-2) or a short
"you don't believe, and you're absolutely right" text (3, and our guess 4-5). v3 copies that inside the harness: 25
nicotine beliefs rated on 7 screens (the 3 "helps me" screens, then 4 belief-group screens), then the 1-2 answers in one
run ("Belief n of N · Your answer: k"), then one "You're right about these" screen (25 short texts, Claude's drafts).
Part 2: their real screen and email, where we differ, 4 ways to change the copy, their 6 fact questions (not built),
and the v2 items still open. db as before plus `rate`/`orate` in the browser state.

**0h. Quit Flow v4 (2026-12-04, evening).** Same link; v4 on top of v3-v1. His yes to the 9 flow bugs the testers
found: real today for quit dates (no past own date), "Next" instead of "Show me the tools", ↻ asks before it starts
over, number boxes say what's wrong, zoomed map names on a backing with the warrior under the next tool, warrior in front
of the coins, review "Next screen →" works mid-walk, level banner above the map, dimmed (not blank) screen while he
walks, keyboard focus kept. The "← jumps to the map" report could not be reproduced (← and Back match on every tool
screen). Same build has two other chats' changes (price bars, map order) and Part 2 map ideas. Checks: `test-fix9.cjs`
25 plus the others. The content list went to the wordings chat; it waits for his go.

**0i. Beliefs: merge, order, shape (2026-12-04).** His ask on v3's "Belief 3 of 25": some beliefs are the same, order
"starting with the biggest, most fearsome", answers in another shape ("no1 is going to read for 30 minutes"), and a
less overwhelming way to decide; 10 Sonnet reviewers attacked Claude's draft. Own page, linked from Quit Flow v4:
"Beliefs: Merge, Order, Shape" https://claude.ai/artifact/JEEpeCTXJAehDa6XfLWxrs (db `thumbs`, `notes`, `choice`, `hl`).
Proposal: 25 become 14 (all 25 inside; coffee stays alone; new "switched to something lighter" and "my own way, no
help"; "just one" moves to the craving and slip tools), ordered by how many hold it (surveys: calm 59%, too hard 52%,
like it 51%); his top 3 as ~90-word cards with a question, "Read more" for the long one; the rest timed to the quit
date. Six yellow choices wait for him. Source and the 10 reviews (private): `~/.cache/daygame-research/quit-copy/beliefs/tool/sort1/`.
v2 on the same link (4 Dec, evening; v1 frozen in the version picker), his v1 notes built in: 13 groups with his own
names, every wording kept on 27 Nov back in with its source (6 had been dropped), "under control" off nicotine (kept
for other addictions), "only weekends" joins the lighter-version row. His picks: everyone rates all beliefs; the answers
become a short book in his inventory, read now or later, with a reading time for the user, opening "There once was a
brave warrior named [x]..." (his idea); old answer words kept, the "You believe... But" frame dropped. His call (4 Dec):
coaching is not baked into the beliefs; it sits further down or is clickable from somewhere. No video here.
Next: read his v2 marks (X wording, book voice), then write the whole book.

**0h2. Treasure map order, then the five open items (2026-12-04).** His note: a level started from the top, and "What it
costs you" was already answered. Quit Flow v5 (same link): every place climbs from the bottom; "What it costs you" left
the map (the campfire price scene is that screen; "Change the amounts" is on Your record); a "Next" glow; a place with
more than 5 tools scrolls. Order: Understand it = Beliefs, Your past attempts, How people quit; Plan it = If-then plan,
What will help you, Your quit date, then Soon ones; Get through it = Start day 1, Craving now?, What you'll feel,
Today's lesson, Daily check-in; Stay free = Your record, Had a slip?, Who you are now (Soon); Get help = What helps
besides apps, Talk to a coach (Soon). His "go ahead and build all of this, grey out what is not there" (4 Dec) built:
Start day 1 (record, check-in, lesson, slip count from the real day), What will help you and What helps besides apps
(nicotine only, grey Soon for other addictions; numbers from how.json, quitline numbers checked on CDC and NHS pages),
"When do you use it?" before the if-then plan, a first-timer path in Your past attempts, an evening check-in, a
"Next: <tool>" button at the end of each tool. Top XP level follows the open tools (nicotine 660). Not done: the live
site keeps its cost tool (ship decision); "not yet / a break" answers still change nothing after the date screen.
No independent review of this build (the reviewer agent hit the usage limit); only the prototype tests ran (211 and 53).

**0j. Belief test, 8 screens (2026-12-16).** His ask: the 7 rating screens side by side to comment on, plus an 8th
where users write and rate their own beliefs (Claude's draft: 4 starter buttons, up to 5, 1-5 rating, into the journal).
Page https://claude.ai/artifact/PV2P89ugbyyeC346Frd7ZC (db `notes`, `thumbs`, keys `bs-s<n>`, `bs-s<n>-l<j>`, `bs-page`).
Screens 1-7 are shots of round 7 (`~/.cache/daygame-research/quit-beliefs7/out`).
His 8 notes (16 Dec) built into round 8 (`~/.cache/daygame-research/quit-beliefs8`, his notes quoted in `beliefs8.js`):
6 screens (Feelings + "Life will be boring", Fun, Body, Harmless, Too hard + "I will quit when…", In your own words);
his rewordings; no "Why beliefs matter", no "Something else" box, no starter buttons; the own-words screen is now
real in the prototype. The book opens with a picture of the answers: 5 options built (wall, bars, web, bubbles,
piles; Claude's pick: wall). Page "Belief test, round 2" https://claude.ai/artifact/JfDwuSY6umQYkTnKAoh2CN (round 1
as a tab, his round-1 notes copied in; db `notes`, `thumbs`, keys `b2-*`). Waits for his OK: "Quitting will be too
hard" (his 11 Dec pick) left the test with his rewording. His yes (16 Dec, same evening): round 8 is the master list
every other belief list follows (the book session re-matches the book); "I like it." on Fun and company and "I want to
use moderately." on Harmless; every rating is the 5-stop slider (his 👍 on scale option 4, round 7 page). His round-7
"recheck: no" = no "how much now?" after answers; "habit" = already two beliefs. Next: read his marks.

**0k. The belief book (book chat, private `~/research/quit-round6/`).** The nicotine answers as a book in script view,
phone/browser frame. v6 (16 Dec morning) https://claude.ai/artifact/J4348Hx4xqzPrkeAsnmBY8; v7 (16 Dec evening, every
belief in round 8's exact words) https://claude.ai/artifact/VwUrdXBQ7tc5U97NNRbRNQ (db `hl`, `choice`): 11 new answers
and 2 new lines wait for his OK, 2 answers taken out. Answers `~/research/quit-round6/s1/book/answers-r8.json` (the tool
reads the same file); build `~/.cache/daygame-research/quit-copy/beliefs/tool/book7/build7.py`. Next: read his marks.

**0l. Beliefs that may not fit.** Round 1 (16 Dec) https://claude.ai/artifact/1SvCux9drWG4cygkkLmnVP: his 23 picks and
6 notes (17 Dec) are built in and live: the coffee belief only for cigarettes and roll-ups (hidden per way of taking it,
`hideProd`); focus, thin and the weekends line hidden where they don't fit; "Something else" sees only the beliefs every
addiction shares; "Nicotine pouches help me ..." in place of "Snus helps me ..."; no cough line for pouch users. All in
`quit-beliefs9/fit10.js` (picks as data, read through `fitText`) plus `hiddenHere` in `app.js`. The answer lines he
reworded sit on answer screens the flow does not open today. Round 2 (17 Dec) https://claude.ai/artifact/GuwrXdTkb6AQsbQpBzA9fF
(db `choice/fit2-*`): his "I only do it a little" (words, place, every screen per user, a draft answer) and 5 new checks
from a fresh read of every line (alcohol withdrawal safety, "a smoke", "overweight smoker", "Such a belief" openings,
the "Snus & pouches" button). His marks (17 Dec), live since 18 Dec: "I don't do it that much. It's not a big problem."
replaces the weekends line for every user, with the draft answer he liked; alcohol's withdrawal answer opens with "Heavy
daily drinkers: see a doctor before you stop." ("Something else": no warning, "i dont think it is our job"); vape users
read the step-out line in vape words, pouch users not at all. Also live, from his earlier notes: "You said ..." openings
for every addiction, the "Nicotine pouches" button. Open: the "stay thin" answer (his note: an honest answer with the
real weight gain and how to gain less, "open until decided on"). Round 3 (18 Dec) https://claude.ai/artifact/8GSiGEq95Ao76MbHGPoaWD
(db `choice/fit3-*`): three weight answers with sources (BMJ 2012, Cochrane 2021, JAMA 2013), whether alcohol keeps "So the
physical part is mild", and his OK on Claude's words. Check: private `~/.cache/daygame-research/quit-belief-fit/see.cjs`
(every line as each user type sees it, from the real page) and `verify.py` (his picks hold); real screens per user type:
`r3/shoot.cjs`. Next: read his round 3 marks.

**0m. Every user type, round 1 (18 Dec).** His notes on the every-screen page https://claude.ai/artifact/VQNaNH4Dr9EqQiCZqbjfSd
(db `notes/ql-*`): cost screen words (ql-03) and map (ql-05) live since 18 Dec (57b7a5c1): no "all in", no "Typical in ...",
no "Pods, liquid, a mix?", no "About $X a week"; no "Show as a list"; a small "Change" link replaces "Not nicotine? ...".
His ql-14 ("finalize the beliefs and the answers in the book for all of them ... see the differences across all the
different addictions and their choice of vape") and ql-00 (start screen space, computer look) are on
https://claude.ai/artifact/Ew5MMFxkDkuMqmLYozeCfh (db `notes/r4-*`, `choice/r4-start`, `choice/r4-line-place`): start screen
options A/B/C, every screen as each of 14 user types sees it, and the book: until now every non-nicotine user read the
same words and 10 beliefs had no answer outside nicotine. Not live: Claude's 10 drafts, and each addiction's own line
(Claude's 1 Dec drafts, his format "one general answer plus a line each") placed after paragraph 1. Found: roll-ups have
no built-in US price. Source (private): `~/.cache/daygame-research/quit-belief-fit/r4/` (`new-answers.json`,
`preview.py` = the change to ship on his OK, `walk.cjs`, `build.py`). Next: read his marks.

**0n. Round 5 (18 Dec).** His round 4 notes (db `notes/r4-*`, `hl/`): live since 18 Dec (2ea84b10): start screen A (the
scene fills the phone, a wider 4-across computer column) and one spend box per product ("What do you spend on it?", a day or
a week). Page https://claude.ai/artifact/XJMX519bLjcodkNhTwUoqC (db `notes/r5-*`, `choice/r5-*`): the Why screen as a table
(fresh research per user type: keep / add / drop, how common, sources), time-number animations T1-T3, the belief screens as
a table, the book arriving on the map (B1-B3, ending in a bag that takes the book icon's place), 5 book pictures instead of
the bricks, book tabs (Answers / Why beliefs matter / Thinking traps, placeholders), two scenes for "tried before", and the
book: beliefs 1-4 with each change, 5-30 not yet read by him, every non-nicotine answer checked so it fits each addiction
(new "not that bad" answer; one for cigarette, roll-up and cigar users waits for his OK). None of parts 2-9 is live.
Source (private): `~/.cache/daygame-research/quit-belief-fit/r5/` (`build.py`, `book-r5.json`, `reasons/`, `mock/`).
His round 5 marks (18 Dec), live the same evening (his rule that day: "make the changes we make to the live page
immediately"): the spend box without − and + ("drop the tapping"); no "book added" screen: after the last belief screen
the map shows a chest on "Understand it" and the book flies into a bag (top right, in place of the journal icon), which
opens on the book; health bars open the book; the book's tabs Answers / Why beliefs matter / Thinking traps (the trap
lines are Claude's, for his OK); "tried before" with the looking-back scene and his five answers; the round 5 book for
every addiction but nicotine ("ill just assume that they are okay"). Code: `quit-beliefs9/r5ok.js`, `r5ok.css`,
`data/r5ok-book.json`. Still open: the time animation (none liked), the Why table and belief table (to be made easier),
the "not that bad" answer for cigarette, roll-up and cigar users.

**0o. Round 6 (18 Dec, night).** Page https://claude.ai/artifact/55CXpGyjiw1qCTC5s1B761 (db `notes/r6-*`, `choice/r6-*`,
`hl/`): opens with the live /quit page itself, clickable, built from main's `public/quit-tool.html` at publish time (his
ask: "I want to see the live page at the top"); videos of what went live (book into the bag, tried before, spend box);
then only yes or no taps: the Why reasons (28), who sees which belief with each answer readable, 4 new time animations,
the thinking-traps source (FreeCBT's website guide, which he loved on 21 Nov), Claude's trap lines on the live tab, and
the "not that bad" answer for smokers. Source (private): `~/.cache/daygame-research/quit-belief-fit/r6/` (`build.py`;
rebuild after every ship so the top is live). Next: read his round 6 marks and put each yes live the same session.
Live 19 Dec (his round 6 taps, db `choice/r6-*`): Why screen: added partner/kids, anxiety, time, "Breathe and run again" (cigarette and
roll-up users), "Stop vaping in secret" and "Stop hiding it" tiles per user type; dropped "Boost my energy", "Stop planning my day around it" and
"Get in shape" (gaming) and the line "Pick all that fit"; it fits a 390x844 phone for all 14 user types (not a 360x740 one). "It is not that bad":
his four paragraphs for cigarette, roll-up and cigar/pipe users, vape and pouch users keep theirs. Source (private): `quit-beliefs9/` (`data/why.json`, `why.js`, `r6ok.js`, `whyfit.css`).
Round 7 (19 Dec) https://claude.ai/artifact/CeQXnkZMFCXBCFUvp21zjB (db `choice/r7-*`, `notes/r7-*`, `hl/`): only what he had not
marked: 22 Why changes grouped per addiction (name stays on screen while scrolling; "today" read from the live page), every belief
with "Delete this belief entirely" (`choice/r7-bel-del-*`), time animations, thinking traps. Source (private): `quit-belief-fit/r7/`.
Live 19 Dec (his round 7 marks): Why screen (weed pen users "I was high all day"; porn "Stop it getting more extreme" and "No more shame after", no
"Look women in the eye"; gambling "Stop chasing my losses"; gaming "It's not even fun anymore", no "Get my evenings back"; phone "Stop feeling
played by the apps"; the women tiles stay, "his target audience"; "To take back control" reads "Take back control, feel like myself"); the lines he cut
are gone for every user; vape and pouch words in every nicotine answer; the last Beliefs screen says "Next" and goes to the map; the book ends with
"Back to the map"; "What are you waiting for?" sits under "Not ready yet" in Your quit date; porn users see "new and exciting", "Something else"
users see pain (opioid doctor line); the time number for hours is the months of a year (his 👍 on option B). Code: `quit-beliefs9/r7ok.js` and the
files it names. Round 8 page https://claude.ai/artifact/8Ky99dyjZDpxE7YFipB6mt (db `choice/r8-*`, `notes/r8-*`, `hl/`; Claude's own changes for his OK, new wordings in script view, the belief rewrite step draft, our Thinking traps page
against FreeCBT's guide; FreeCBT is GPL-3.0, the round 5/6 "app list" was the Clarity app): source `quit-belief-fit/r8/`. Live 19 Dec (his round 8 marks): the book's Thinking traps tab is our 12 traps (credit line "Adapted from the FreeCBT guide (GPL-3.0)"); back from the book the map opens inside "Understand it" and the warrior walks to the next step; no "How we counted" anywhere; no "Porn helps me sleep"; the porn "How often" screen fits the phone, and any screen a little too tall tightens itself in up to 4 steps (`r8ok.js`, `r8ok.css`); his marked porn lines and the lines he asked to check for every addiction rewritten (Claude's words, on round 9 for his pick); the live page no longer shows visitors our review kit's "Note on this" button (`build_public.py` hides `.hl-btn`). Code: `quit-beliefs9/r8ok.js` and the files it names. Round 9 page: see 0s.

**0s. Round 9 (19 Dec).** Page https://claude.ai/artifact/B22DkWqFSgjjSx8jZD4KjG (db `choice/r9-*`, `notes/r9-*`, `hl/`):
the live tool on top, the rewritten lines in script view for his pick, a discussion of what "stays" for porn, more body and
head beliefs, variants for merging belief steps 4 and 5 into 3-4 items, variants for the map's empty space, 3 clickable
mocks of step 7 (pick up to 5 beliefs rated 4-5, own words too), Thinking traps version 2 (14 traps) beside FreeCBT and
Clarity, and the 3 round 8 questions he left open. Source (private): `~/.cache/daygame-research/quit-belief-fit/r9/`
(`python3 build.py` builds `page.html` from the live page on origin/main). Live 19 Dec (his round 9 marks, a36307cb):
"rewards spread" cut for everyone; belief steps 4 and 5 have 4 lines each ("It is not that bad. I don't do it that much."
and his own merge "Quitting will feel awful, and I don't have the willpower."; "I have an addictive personality." without
"and cannot quit"; merged lines take the higher old rating, answers joined from both); "Your next step" card under the map
(his pick C); gamers and phone users get a second Body and head belief; porn "feel good" ends on "the need for porn".
Code: `quit-beliefs9/r9ok.js`, `r9ok.css`. He did not look at Thinking traps v2 or the round 8 questions: carried to round 10.

**0t. Round 10 (19 Dec).** His ask: "decide on what features goes where + work on fixing the issues in my notes", plus
the round 9 parts he had not read. Page https://claude.ai/artifact/XcP9eXPYVhEUgdEsZxQTfM (db `choice/r10-*`,
`notes/r10-*`, `thumbs/r10-*`, `hl/`): "Where each part goes" (30 rows in his order with a new place "Decide", from his
notes on 0p and 0q; questions on how hooked, watch the urge, daily tracker, his "dont want to build a slip into the tool",
home vs inventory first), the round 9 words now live in script view, which porn belief moves, the step 7 draft in a
working phone (not live: `quit-beliefs9/step7.js`, `step7.css`, `./step7build.sh`, `node test-step7.cjs`), Thinking traps
v2 + 3 quitting traps of Claude's, the 3 open round 8 questions. Source (private): `quit-belief-fit/r10/` (`fmap.py`,
`mktexts.py`, `python3 build.py`, `node look.cjs`). His verdict (19 Dec, before marking): "you made your usual mistake, of not
showing me what it would look like on the quit tools page, and the page is way too long. Youre asking me to like so many
things, that already are as they are." Redone as **round 10b**: https://claude.ai/artifact/Ad9QUSzuBH8jdvGB8BcMJw (db
`choice/r10b-slip`, `choice/r10b-check`, `notes/r10b-*`, `hl/`): the live tool beside the same tool with its map in the new
order (6 places, a new "Decide" with What you'll feel + Your decision; quit date last in Plan it; Watch the urge new in
Understand it; How people quit off the map; Had a slip? into Get through it), "Show me" per move, How hooked in the first
screens, 2 questions that change the phone (Had a slip? keep or cut; daily check-in from day 1 or the first visit). Source
(private): `quit-belief-fit/r10b/` (`python3 build.py`, `mknew.py` patches the map, `node test.cjs`). Left for a later page:
Thinking traps v2, step 7, the porn Body and head move, the round 8 questions, Home vs inventory. His marks (19 Dec):
"the decision should come quite late, most if not everything else before"; the quit date is part of the decision, so later,
but If-then plan and What will help you earlier; Watch the urge "a step after decide. If they decide out in the future, they
can get a short page on noticing the urge"; Had a slip? and the daily check-in are "post having decided, post having tried",
offered "in a menu outside of all of this work", built into the site; 👍 How hooked in the first screens, 👍 How people quit
off the map. His order so far: Understand it → Plan it (If-then, What will help you) → What you'll feel → Decide (the
decision, its weight, the quit date) → Watch the urge (if the date is later) → day 1; slip, check-in, Craving now? in a menu
outside the steps. Nothing moved live yet. He says the belief tool is "mostly done now".
Step 7, his notes (20 Dec): "should be pick up to 5. The five or whatever amount should go first in the book"; "Let us wait with picking
them apart"; "The pick apart step should come later". Live 21 Dec: after the rating screens ("In your own words" says Next), one
screen lists the beliefs rated 4 or 5, strongest first, his own words included and marked; he picks up to 5 and goes straight on
to the map. The picks open the book as a chapter "The ones you believe most", in the order picked; the rest as before. No
rated 4 or 5 = no screen. Saved as `pick7` in the answers (checked on load). The four questions are not live (draft:
`quit-beliefs9/step7.js`). His notes (26 Dec): "i dont like this part of the book" (the belief bars) and "these chapters can
also look better": both are now one list of chapter cards, his picks named on the first; it tightens itself to fit the
phone. "when theres only one thing, there ... just immediately ope nthe book": the bag button is a glowing "Book" button
that opens the book; the bag comes back once `bagItems` (`42-snapshots.js`) holds a second thing.
Code: `quit-beliefs9/pick7.js`, `pick7.css`; the rules in `public/quit-picks.js` (tests `tests/unit/quit/quitPicks.test.ts`).

**0u. Map: start close, then zoom out (19 Dec).** His ask: "start by only showing the start here area, and be more zoomed
in, then zoom out once the 2 steps are done, so that at least the next step can be seen ... the area can then become much
higher quality, and the map can evolve into looking cooler over time. The name of the game here is to output high quality.
Give me a few variations." Claude read "the 2 steps" as Beliefs + Your past attempts; the next step shown is whatever tool
is next on the live map (How people quit today; once his 10b order is live, If-then plan). Page
https://claude.ai/artifact/S4WxPL2hoDEUsmnbAUUZpo (db `choice/mz-pick`, `notes/mz-*`, `hl/`): the live map, then 4 looks
inside the real tool, each with "Finish both steps" to play the zoom-out: 1 Fog lifts, 2 The map unfolds (paper),
3 Campfire light (torches), 4 Floating islands. Not live. Source (private): `~/.cache/daygame-research/map-zoom/`
(`core.js` swaps the map drawing, `v1..v4.js/css`, `python3 build.py`, `node pagetest.cjs`, `node see.cjs vN 1|2 W H`).
His mark (19 Dec, on look 4): "I like this idea the most, but prefer the look of number 3. I really like your work here." Built
and live: the islands in the campfire night (dark islands, the fire lights the camp, a lantern lights by each done step,
torches and lanterns light one by one along the new bridge, a fire basket lights the next island). Claude's additions: an
"All places" link by "Change" shows the old place map (the islands hide the other places, and Craving now? must stay one tap
away); the zoom-out plays once per person (saved with the answers); back from a tool the warrior walks to the next step.
Source: `quit-beliefs9/map5.js`, `map5.css` (drawing), `mapzoom.js`, `mapzoom.css` (wiring); check `node livecheck.cjs
chromium|webkit` in `map-zoom/` (MZ_URL = a local http server; file:// can lose storage on reload). Browser tests: "The map
starts close" in `tools-for-quitting.spec.ts`.
His note (21 Dec): "these buttons at the buttom is not necessary. I would rather see the world, perhaps in a smaller version
... when the user is done, they can move on through clicking on the world." Live: a tool's last screen has no Back, "Back to
the menu" or "Next: <tool>" buttons; a small world fills the room left (104-190px) with "Tap the world to go on", the hero at
this step. Screens inside a tool keep Back and Next. Code: `miniWorld2` in `src/quit/page/js/10-core.js`.

**0p. The plan as 5 steps (19 Dec, proposal).** His ask: "How people quit" feels useless (a vaper got smoker numbers); "When i
think about how to quit, i think about a plan with steps"; make the steps sequential, let users feel they move through them,
and let them skip a step they have done. Proposal: the map's five places become his 5 steps in order (1 Name it: Beliefs,
Your past attempts; 2 Your swaps: If-then plan; 3 Your date: Your quit date + a new "Write your decision", What will help
you, Free help, Soon ones; 4 Live it; 5 Stay free). A step bar over the map, a step panel under it (what to do, "Why this
step" research matched to the user, its tools, "I've done this already"), and "Where are you now?" before the map.
"How people quit" is cut; its numbers move into the steps. Found while testing, live today too: Today's lesson, What you'll
feel and Had a slip? speak of nicotine to weed, alcohol and porn users; If-then plan has nothing to tap for them.
Page https://claude.ai/artifact/EWYnYCgnS4Jcon3DfPo8Cp (db `choice/st-q1`..`st-q6`, notes `st-*`, `hl/`). Source (private):
`~/.cache/daygame-research/quit-steps/` (proto = the draft on quit-beliefs9, page, stills); research
`~/research/quit-steps-2026-12-19/`. His marks (19 Dec): "This page has not been very helpful in givign me a better overview"; keep his
order; everyone writes beliefs first; don't simplify to 5 (his book: the tools are the steps); think before cutting How people
quit; 10 papers, not one; no drug comparison trials; decision after awareness; quit date later; Get help (coaching) last; a
daily tracker; no "already quit" path; fix the wrong-addiction words as we go.

**0q. Quit steps, round 2 (19 Dec).** Page https://claude.ai/artifact/Qo1msurSVPgddXGZWwLG4Y: at-a-glance cards and a table of
his steps in his order next to 21 programs (by addiction), and three versions of How people quit inside the live tool (A six
questions, B inside the tools, C quiz), 153 facts for 8 addictions, each with its studies. db `choice/how-pick`, `notes/ov-*`,
`notes/ovf-*`, `notes/how-*`, `hl/`. Source (private): `~/.cache/daygame-research/quit-steps/r2/` (`python3 build.py`,
`pagetest.cjs`, `shot.cjs`); research `~/research/quit-steps-2026-12-19/round2/`. His marks (19 Dec): How people quit as B
(inside the tools) look, facts bunched into the book too, "i dont want to build a slip into the tool"; the decision as a page
(the weight page, 0s2 below); What you'll feel before the decision; help last is fine; build out rewards toward a Home where
the warrior lives (with the inventory, tracking, a second character for dating XP; mind the app work); a "how hooked am i"
early and "noticing the urge with curiosity" somewhere; build a daily check-in. All placed on round 10 (0t).

**0o2. Every addiction, audit (18 Dec).** His ask: "Go through every part of the quit tool ... find wordings or other things
that do not make sense in different categories of addictions ... build out the next animations needed." Claude walked all 469
screens as the 14 user types. Live since 18 Dec (7aae1ac2, 32bcb67f, then the Craving now empty-box fix), plain mistakes: the
review-only "Skip to the 10-minute mark" button hidden; nicotine aids, smoke-break and "video game" swaps only for the types they
fit; no empty if-then rows; "Today I won't watch porn / gamble / game / scroll"; gamblers' cost line; research notes gone from
Craving now; the drinkers' doctor line (his fit2-withdraw-alcohol words) on What you'll feel; the US nicotine quit line only for
nicotine; "Had a slip?"; no empty grey bar on Craving now. Page https://claude.ai/artifact/UQ4GVrAfEVtdJZrKTgazm9 (db
`choice/aud-*`, `notes/aud-*`, `hl/`): those fixes before/after; the eight craving tools working (breathe, wave, text your
people, move, an original path puzzle in place of falling blocks, bubble wrap, your reasons) to try in a phone frame; Claude's
drafts for the seven parts that showed nicotine text to everyone (How people quit, What you'll feel, 17 lessons, days before
day 1, Craving now, past tries, slip), per addiction, with sources and doubts; 37 book lines that read as written for smokers
(36 from the round 5 drafts, plus the live "just one" answer), each with a pick; 3 questions. None of the drafts is live.
Source (private): `~/.cache/daygame-research/quit-audit/` (`content/<add>.json` drafts, `page/build.py`, `walkall.cjs`); the
draft build is `DRAFT12=1 python3 build.py` in the prototype (`draft12.js`, `sos12.js`, `sos12.css`; writes `out/draft12.html`,
never `out/index.html`). Next: read his picks, then move the picked drafts from `draft12.js` into the live data.
19 Dec, his note on that page (before any mark): "too many choices for me. I need to see stuff more sequentially". He picked
"walk as one user", drinkers first; the audit page stays as the reference, unmarked.

**0p2. Walk as a drinker (19 Dec).** Page https://claude.ai/artifact/SFuqAAAHbanV5fQridJwYb: every screen a drinker meets,
in order (52: start, beliefs, the book's 5 changed answers, past tries, how people quit, plan, craving now, all 17 lessons,
check-ins, slip), each the real screen with Claude's new words boxed yellow, a Draft / Today switch, 👍 and a note, and the
6 picks under their screen (timeline look, quit-group line, craving tools live, puzzle tile, voice, where numbers are kept).
db `thumbs/walk-alc-<step>`, `notes/walk-alc-<step>`, `choice/walk-alc-*`, `hl/`. Found on the way, live today: every user
sees all three timeline looks (A, B, C) in a row, a leftover of the look choice; his pick is on the page. Source (private):
`~/.cache/daygame-research/quit-audit/walk-r1/` (README = rebuild steps). Next: read his marks; put each 👍 screen live for
drinkers; carry his notes to the other six addictions and show him only where they differ.

**0q2. Your story, round 1 (19 Dec).** Page https://claude.ai/artifact/HVNncoUXkZNKmob6A2hYw3: the past-tries part redone
to his brief (more visual, no useless typing, ages optional, a picture of the habit growing, a range for how long he stayed
quit, what made him quit, how, what pulled him back, all feeding the if-then plan). On the page: today's part, 9 picture
looks, 7 screens each with variants in working phones (switch the addiction at the top), the chip lists with Delete, 5
changes that wait for his OK, 2 questions. db `choice/s1-*`, `notes/s1-*`, `thumbs/s1-*`, `hl/`. Source (private):
`~/.cache/daygame-research/quit-story/r1/` (`./mk.sh` builds the draft, `python3 build.py` the page; the prototype build
writes `out/story1.html` only, never `out/index.html`). His marks (19 Dec): one try at a time with an "add a try" button,
the valley picture, the name "Your story", changes 1, 3, 4, 5 OK; the rest went into round 2.

**0r. Your story, round 2 (19 Dec).** Page https://claude.ai/artifact/5WPqG5CjaAYLkuNLhQmJAv: ages (started, habit, now),
an overview of tries with "Add a try", per try: when (4 ways), how long (his stops, 3 ways), "What made you able to stop
for 1 week back then?" (own words first, a few to tap), what pulled you back (fill-in sentence first), then what you can
learn, each line tagged with its try. A walk phone saves his own story per addiction (db `story/<who>`), every screen
phone opens with it. db `choice/s2-*`, `notes/s2-*`, `thumbs/s2-*`, `hl/`, `story/`. Source (private):
`~/.cache/daygame-research/quit-story/r2/` (`./mk.sh` builds `out/story2.html`; `build.py` is made from `build_head.py`,
`build_mid.py`, `build_css.py`, `build_tail.py`; tests `flowtest.cjs`, `pagetest2.cjs`). Nothing live yet: the OK'd
name and lines describe the new part, so they ship with it. Round 2 went unmarked (7 screens x 2-4 variants).

**0r2. Your story, round 3 (19 Dec).** His ask: "We should work on the your story now, and decide on what to do there".
Page https://claude.ai/artifact/Lt88u144ABk4E9boK9gnj5: one phone with Claude's pick on every screen, his story per
addiction (db `story/<who>`), "Skip ahead" outside the phone (fills the screen, taps Next), "Start of the whole tool",
live switches only for how long a try lasted (3) and what pulled you back (3), each screen a row with Open, 👍, note.
db `choice/s3-*`, `notes/s3-*`, `thumbs/s3-*`, `hl/`. Source (private): `~/.cache/daygame-research/quit-story/r3/`
(`../r2/mk.sh` builds the draft, `python3 build.py`, `node test.cjs`). Next: his marks, then put Your story live.

**0s2. What will help you → Give your decision weight, round 1 (19 Dec).** His ask: the page should follow his book, a
committed decision and what makes it stronger. Draft: 3 screens (5 weight cards: tell someone, money, real help, make it
hard to get, something new; then "If you slip"; then the decision with its weight), every addiction, no quit-pill numbers.
Page https://claude.ai/artifact/Lnqdo84orULeWA8btfDdy6 (db `choice/w1-*`, `notes/w1-*`, `hl/`). Source (private):
`~/.cache/daygame-research/quit-weight/r1/` (`python3 build.py`, `node test.cjs`; research per card in `research.json`).
His marks (19 Dec): build it in place of What will help you, with his notes in; title kept (👍), opening line B (his book:
"We have to make a decision to change ..."), weight bar dropped, craving line kept, card 4 kept; "inspirational, rather than
derogatory"; never name their past tries, nor tell them to add "one thing you've never done" (using the tool already is);
tell card: a line on hiding it from a partner, friends or family ("that pain turns into resolve"); money: a charity hold (money
goes to a charity if they use, back if not); no "soon" anywhere ("there will be no users until it is ready"); card 4 in his
words "clear out any stash, make it harder to access if possible" plus the habit loop; slip: stronger words, more actions, his
line "having a plan for a slip up, is just smart strategy"; unsure the decision belongs here; every addiction, differences
easy to see. Round 2: https://claude.ai/artifact/Xr3UdG4LAvpo8AKDpW8wu1 (db `choice/w2-*`, `notes/w2-*`, `hl/`): all 15 user types, cards open as sheets (fits 360x640),
the loop picture (Trigger, Urge, Action, Payoff), 7 slip buttons + 1-2 per addiction, a per-addiction section; placement, slip plan and
charity timing asked only on the hub page (https://claude.ai/artifact/6aSpR7Qdm7B1SkLetT2kqV). Source (private): `quit-weight/r2/` (`python3
build2.py`, `node test2.cjs`; `research2.json`: loop, slip actions, charity stakes). Charity hold: charge only on failure
(stickK's way) so we never hold money; legal check and payment service need his OK first.
**Live 21 Dec** (his ask: from now he tests only the live tool). Built in place of What will help you, for all 15 user types. Plan it =
If-then plan, Give your decision weight (5 cards, then Plan for a slip), What you'll feel, then Your decision and quit date (the
decision first, then the date). His 20 Dec note "it seems the decision here is preset?": the decision box starts empty; he writes it
himself, or taps one of 3 lines to start from and edits it; "I'm not ready to decide" goes straight to the date. The decision shows
again on the date screen, the slip plan on the saved-slip screen. The grey Clear-out list, Tell someone and Money on the line rows left
the map (the cards are them). Charity hold: only the idea and a saved wish ("I'd want a charity hold"); nothing is charged, held or
promised, and the unit test guards that. Still needs his OK before any real money: the legal check and the payment service. Source
(private): `quit-weight-live-src/kit/` (`apply_weight.py` puts it on the prototype source). Tests:
`tests/e2e/quit/decision-weight.spec.ts`, `tests/unit/quit/decisionWeight.test.ts`.

**0u2. Things to do instead, round 2 (19 Dec).** Round 1 (research list, https://claude.ai/artifact/SrPfJwyF7UpfPD9PGike93;
private `~/.cache/daygame-research/quit-insteads/`) got his OK: "it looks good to me", then "bunch them up a little bit, make sure
users can add their own", a line like "having 2-5 alternatives is great", a page with Claude's pick and a few variations. Page
https://claude.ai/artifact/DXsRevu2bwkr5aVBGFtrr8 (db `choice/iv2-pick`, `notes/iv2-*`, `thumbs/iv2-*`, `hl/`): the real tool on its
If-then plan in a phone, per addiction; A (Claude's pick): one risky moment per tab, 6 kinds as tiles (Move, Eat or drink, Keep your
hands busy, Calm your mind, Reach out, Something else) plus "For this moment" (smokers) and "Your own", a sheet per kind, picks in a
box, the 2-5 line with 5 dots; B most-said first; C kinds as tabs; D one go-to list. Each fits a 360x640 phone. Today's screen
in A's phone on a switch. Found: today only smokers get moments; others get none. Source (private): `quit-insteads/r2/`
(`python3 mkdata.py`, `python3 build.py`, `node test.cjs`; `patch.js` is the new screen). Live on 21 Dec, see "The If-then plan is live" below.

**0v. Part by part (19-20 Dec).** His note on the hub page (6aSpR7Qdm7B1SkLetT2kqV): too hard to see the differences, "a
bunch of text boxes", the Your story revamp not visible; "I need to see the different choices, while being able to understand
what each tool currently is, what it is meant to do, and then swap the order around"; skips must jump, not tap. Page
https://claude.ai/artifact/QtAaJG25mbgdZHsP2NALiK (db `order/parts` = his order, `choice/qp-*`, `notes/qp-*`, `hl/`): every
part in his round 10b order with ↑ ↓, what it is meant to do, today's screen, every built version as a full-size phone that
turns into the working tool; "Next part ⏭" opens the next part in his order at once (the tool's own functions, no taps). It
replaces the hub and the Your story round 3 page for review. Source (private): `~/.cache/daygame-research/quit-parts/`
(`python3 build.py --files`, `node shots.cjs`, `python3 build.py`, `node test.cjs`). Live the same night (his ask): the hero
levels have no names ("Level 2", the level-up says "Level up"); Your heroes no longer says "NaN tools done".
20 Dec, his note on First screens: "i still cannot use the tool, see what is going on, or see the new execution of how hooked
am i". Version 2, same link: a tap on a phone picture now opens the working tool (AnyNote had turned it into a spot note; spot
notes stay on "✎ Note on a spot"); "Next part" also works in Safari's locked frame. His note the same day: "This is not a step i want. Lets just remove it entirely from everywhere": How hooked are you? is
cut (never went live; off the page; its draft and test research moved to `~/research/backups/how-hooked-cut-2026-12-20/`).
Version 3, same link: the working phones scroll on iPhone (his "i also cannot scroll on screen 7"; rule in review-pages.md).
Version 4, same link (20 Dec), his notes on Your story: today's version "Lets just remove it" (off the page); the new one "he cannot go
down the mountain, before we have inputs. The first page makes no sense". Now: the phone opens at the start of the part (no made-up
example story); the picture draws only what he entered (no ages: summit, ground and a still warrior; the slope with his first age and
age now; habit label only if given; the walk only on the overview screens when something changed); no picture on the three try screens,
4 tap options under his own words, every screen fits 360x640; his story is kept per user type (db `story/<vape|weed|...>`, "Clear my
story"); found and fixed: an old storage hook in the draft meant nothing typed in this phone was kept or carried on. Source: r2
`story2.js`, `storypic2.js`, `story2.css` (`./mk.sh`), then copy `quit-tool-live/out/story2-public.html` to `quit-parts/src/story-drsrc.html`.
Backup of the sources before: `~/research/backups/your-story-r4-2026-12-20/`.
21 Dec: the weight step and the decision are live (0s2); that page's weight and decision phones now show the live tool.
21 Dec (his ask): a first card "I’ve decided, for good" ("I know how a relapse starts, and I won’t follow that thought."), ticked by default, untick with one tap; the grey line is now his book's "A real decision does most of the work. The firmer it is, the less a craving can pull you."
21 Dec, his last notes on this page (9 notes: symptoms, story, step 7, if-then A, decision) are all live, see below. Then he ended
this way of working: "the way we're working on the quit tool is not useful ... In the future, i will be using the live quit tool
more, and just sending you notes". This page is retired: do not send him this link again. From now on, his notes on the live tool
come in chat; every change goes straight into the live tool (rule in `review-pages.md`).

**Your story is live (21 Dec).** It replaced the old past-attempts screens in `public/quit-tool.html`. The page is a built file, so the story's source is
in the repo (`src/quit/story/`: `core.ts` data and read functions, `page.js` screens, `picture.js`, `story.css`) and `node scripts/quit/inject-story.mjs`
puts it into the page (`--check` says if the page is out of date; `npm run quit:build` runs it with the rest of the page). Saved in the
browser value `qfstory` (synced like the other `qf*` answers), one story per kind of user; shape in `core.ts`; the If-then plan reads it with
`storyForPlan(readStory(answers, userType))` (in the page: `QuitStory.forPlan(QuitStory.current())`).
21 Dec, his note on the picture: tries looked like age 27 when they were at 30 and 31; "a simpler time line ... start from 'you were born' ... each thing that happened be dots on that line, with some callout". Now: one straight line, Born to Today, small ages under it (every 10 years), Started/Habit/Today named under it, each try a green dot at its age with a stretch as long as it lasted and a callout ("At 30 · 67 days"; the longest gold); no try without an age is drawn. "How old were you?" is now needed on a try (within started and now); an old try with no age says "Add your age then" in the list.

**The If-then plan is live (21 Dec): his pick A, with his story in it.** Source `src/quit/ifthen/` (`core.ts` what it shows and keeps, `page.js` the screen,
`insteads.json` the researched lines, `ifthen.css`), put into the page by `node scripts/quit/inject-ifthen.mjs` (`--check`; `npm run quit:build` runs it too). Every addiction gets moments (smokers: the ones they ticked; then what pulled them back in Your story; then defaults up to 3).
What helped them before is the first tile (ready to tap); a strip on top shows it. Picks are kept as `it2` in `qf4`; the old one-pick answers carry over once.
21 Dec, his note on "When do you usually use nicotine?": "i use it all of the time"; ask instead which hard moments he expects in the first days or weeks, and use his past tries (e.g. back after a party, after seeing a friend take snus). Now the screen before the plan is "Which moments will be hardest in your first weeks?" for every addiction: what pulled him back in Your story on top, ticked; 6 expected moments per addiction; his own (up to 4). Each ticked one is a tab of the plan. Kept as `hard` in `qf4`; smokers' old ticks carry over (`planMoments`, `src/quit/ifthen/core.ts`).
Open: belief-based rows and the old timeline rows are gone (the story replaces the timeline). 320x568 phones fit since 21 Dec (the screen tightens in steps `ifit1` to `ifit6`, like the rating screens).

**0w. Decision and day 1 on one screen (21 Dec).** His notes on Make your decision: "it should have a date show up, and
the information for a craving should be a popup ... after we input our date and click next ... with our default
line/lines, and then an option to input themselves what they will say. ... they may want to remind themselves of what to
do. The date is important, because it should feed into the tracker system"; on Your quit date: "this page should be
removed". Built: the decision screen has a Day 1 date box (a date written in the words, "30th of january", fills it while
none is picked by hand); Next needs words and a day, then opens "When a craving comes" (3 lines, his first, or own words;
"Then I will…" picks or own); its button goes to Until day 1. "I'm not ready to decide" opens a popup with "What are you
waiting for?". The day is stored as before, so Until day 1, Start day 1 and Your record count from it; Craving now? shows
the line and the picks. Claude's picks (his to change): lines 2-3 and the 5 "Then I will" picks; Stop for good / A break
first are gone with the screen. Tests: `tests/e2e/quit/decision-weight.spec.ts`.

**0x. His preview notes (21 Dec, `~/research/quit-preview/notes.jsonl`).** (1) What pulled you back: "a popout ... that then
gets folded back in" was already live 4 minutes after his note (e05ada37). (2) What you can learn from your past tries: "I
would rather see the positive and negative for each attempt, then the next attempt": one card per try, in his order, What
helped then What pulled you back (`tryLessons` in `src/quit/story/core.ts`); the plan still reads the merged lines.
(3) Map, "why is the hero blacked out": not seen in Chrome, Firefox or WebKit; found and fixed that the map's hero took his
colours from the hidden menu copy of the hero (same ids), which a browser may not paint. Same note, open: the next island
should show every step of its place, and the move to it should send the first island into the background: built the same
day. One island per place (the start camp, then each place's other steps), a stone and its own sign for every step; the
island he is on stands big in front, the one before small and hazy behind, the next place far off ("Further on"). When an
island is done the bridge builds, he crosses, the old island sinks back and the new one comes forward (about 6.5 s, once
per island: `mzIsle` in the hero's saved state). Short maps (small phones) show the next step's name only. Code: `render`
in `src/quit/page/js/46-map-zoom-r9.js`; tests: "after the move to the next island" and "the Plan it island" in
`tests/e2e/quit/tools-for-quitting.spec.ts`.

**0y. His second round of preview notes (21 Dec, evening, notes 3-35 of `notes.jsonl`; chat "Quit notes").** Built by
7 parts in parallel, merged on branch `n1221-all`. In the tool:
- If-then: past-try moments read forward ("Past tries show these may be hard"), near-duplicates merge, up to 6 start ticked;
  one-off starters (a trip, clearing the house) stay in the story strip, never in a moment; "Worked before" shows only what fits;
  every moment, every addiction gets "For this moment" lines (party: "Tell the people there that I'm not vaping tonight"); own
  line 140 letters. `src/quit/ifthen/core.ts` (`forward`, `sameKey`, `helpedFor`, `momentLines`), fit steps `ifit1`-`ifit8`.
- If-then, 26 Dec (his note: "not obvious enough" that each moment must be tapped in turn): the moments are numbered, a filled one
  gets a tick, the top line counts them ("1 of 3 done"), and the bottom button is "Next: Lonely" until every moment was shown.
  The small world sits under it from the first moment on, so he can go on with nothing filled in (his ask, 26 Dec; `canLeave`). `nextMoment` in `src/quit/ifthen/core.ts`.
- Decision weight: no prescriptive lines; "Get real help" and "Put money on it" open with "From us" (coaching, charity wish); no
  gum/patches/lozenges anywhere (also Craving now); "Clear it out" is now "Change your surroundings" (take it out, make it harder
  to get, change your path; per user type, sourced, `env` in `weight.json`); slip plan support per addiction (AA/SMART, MA,
  GA, quitline). Craving lines are a list (`S.wt.says`, `sayMine`); "Then I will" moved to Until day 1's gap tab (`S.wt.act`).
  Until then facts only where a finding points one way (his note, 22 Dec): nicotine (no better to cut down first; the
  biggest trial favoured stopping at once, Lindson-Hawley 2016) and alcohol (Dawson 2007); weed and porn have none. Start day 1 with day
  1 ahead shows the countdown and lets him go on; on the day it asks to start (`SCR.day1`, `QuitPrep.today()`).
- Craving now: 2-minute guided breathing (5 in, 7 out, or own pace), then "How is the craving now?"; back goes to the tools,
  the menu's button says "Back to map"; own thought at the top of "What is it telling you?"; bubble wrap pops on finger-down;
  15 fixed path puzzles, all proven solvable (`tests/unit/quit/pathPuzzle.test.ts`). Spec `tests/e2e/quit/sos.spec.ts`.
  After "I'm through it" (his pick, 26 Dec, page https://claude.ai/artifact/QjMCeoficq2ZMpgic6LKP4, option 3): "How strong is it
  now?", five taps; gone or weak is counted with his hero's win, stronger offers two untried tools and "Text your people". The old
  four-step list is gone, "Change where you are" and the quit line with it. Code: `SCR.sosmore` in `js/20-screens.js`.
  The craving clock counts up (his pick, 22 Dec), no end time, no auto-jump; lead: "Most cravings pass within 15 minutes"
  (NHS "up to 15", the only official number; sourced for cigarettes only). Research: `notes-1221/sos-craving-clock.md`.
- Slip: own words only, last earlier slips shown again (`S.slips`); check-in shows the morning promise before 5 pm, the evening
  result after, no "just as you guessed"; Your record's check-in button shows the day's state and fits small phones. "What helps
  besides apps" is deleted everywhere. Spec `tests/e2e/quit/days-tools.spec.ts`.
- Map: a step used early (Craving now before Start day 1) is no longer skipped (`finishTool2`, `S.early`); no XP or "Done" on
  the islands; short names on the map (`SHORT`, `isleName` in `46-map-zoom-r9.js`); map height up to 700px.
- Talk to a coach: 5 short screens (`js/22-coach.js`, words `data/coach.json`, price from `offer.json`), application to a new
  table `coaching_applications` (`POST /api/quit/coach`, service role only, consent tick, 90 days). Hidden unless `?coach=1`
  (the preview sets it). What it takes to get paid: `~/.cache/daygame-research/notes-1221/earning-money.md` (Stripe Payment
  Link after the free call). 24 Dec, the safety review's four items, built (his "do this work now"): applying needs a free
  account with a confirmed email (the email stored is the account's, so nobody applies in a stranger's name, and a script
  needs a real inbox per try: the bot check; Cloudflare's check waits on bot-protection O1); signed out, the name screen
  offers "Sign up free" (the save sheet, `window.QuitSave.signUp`) or log in; one open application per account; his own
  "I am 18 or older" tick (the table refuses a row without it); accepted rows go a year after the application, others after
  90 days, all with the account. Migration renamed `20261224120000_coaching_applications.sql` (live since 25 Dec, his yes).
  25 Dec: a new application emails support@ (never who or what; `src/quit/coachMail.ts`, sender `src/email/sendEmail.ts`, needs
  `RESEND` on Vercel). `/withdraw` is the online withdrawal the law asks for (forbrugeraftaleloven § 20 a). The two
  popups offer our coach only when `coachOn()`.
  26 Dec, his note ("coaching needs to be sold here, as a really good option"): "Get real help" shows the full offer (what you
  get, the guarantee, "Start with a free 15-minute call", which picks it and opens the coach; Back returns to the cards).
Pages: "Quit world, round 2" https://claude.ai/artifact/X4f6zG4QopzB1CbYpXK5zG (order of the journey: 3 proposals, db
`picks/qw2-order`; looks `picks/qw2-look`; source `~/.cache/daygame-research/quit-world-proto/r7/`). His marks (21 Dec): 👍
order 1, "this is a clean overview that i can understand"; look "Glide": "lets do this one, but ... the planet youre currently
on should be even more visible ... the past and future are like more distant islands ... it is hard to see the character
when he goes on to worl nr 2". Live (22 Dec): order 1 (`GROUPS` in `20-screens.js`): Your swaps is a step after the If-then
plan (the 80% exercise and "then I will", `js/23-swaps-gate.js`; the gap tab of Until day 1 only reminds); Start day 1 is a
gate on the bridge, walked only once `S.start` is set, opens by itself on his date, "Start today instead" opens it early,
"Wrong day? Clear it" keeps it shut for that date (`S.d1Clear`); "Your day" is one hub island (Your record in the middle,
the options `OPTS` around it, never "the next step"). The world is Glide (`46-map-zoom-r9.js`, "The world, round 2"): the
camera holds only his island or bridge stop, close; the others are fainter in the mist (`mz6-dist`), a dark rim follows him,
"See the whole world" pulls back. Not built: "Who you are now" stays a "soon" stone in the hub. "Your story look" v2,
same link as before, change 6 = one steady, bigger picture (proposal patch in `quit-story/r5-look/`; 7 `storyPicture` tests
need rewriting if it ships). "Lessons and quotes" https://claude.ai/artifact/4ycpMreeLwhMzGENJNFaCp: only days -3 to 14 exist. Round 2 (22 Dec, his
notes of 21 Dec: "more inspirational, over prescriptive"; "the study shown fits to the particular addiction"; celebrate day 7)
is live: no "Do this"; one text for every addiction ({it}/{X}); a fact only where a checked study fits (`by.<add>`, from the
audit drafts `quit-audit/content/<add>.json`); his picked quote; the user's own words on some days (`mine`: why, dec, swap,
ifthen). Words `src/quit/page/data/live.json` "lessons" (the old `lessons` in `src/quit/data/nicotine.json` are not shown);
spec `tests/e2e/quit/lessons.spec.ts`. Celebration research: no study tests it directly; praise as "who you are now", not
"you earned a break" (Fishbach & Dhar 2005: progress framing can license a lapse). Page source `notes-1221/lessons/build2.py`
(db `notes/ls2-*`). Days 15-90 (24 Dec, his "Lessons for days 15-90 ... Should I start?" then "do this work now"): 14 more, on days
15, 17, 19, 21, 24, 27, 30, 35, 42, 50, 60, 70, 80, 90; milestones 21, 30, 60, 90 celebrate "who you are now". Why fewer than daily
(Claude's pick, his to change): the biggest text-message quit trial (txt2stop, 5,800 smokers, Lancet 2011) sent 5 a day for
5 weeks, then 3 a week; the withdrawal weeks are over by about day 28; a daily lesson for 90 days would repeat itself. A day
between lessons shows the latest with "next lesson on day N"; after day 90 day 90 stays. Facts reuse only the tool's checked
findings (feel/how data, `quit-audit/content`), themes from his book v13 (willpower only at the start, a habit not a flaw, the
thought as an echo, the 80-year-old, help is strategy). Same rules as round 2. Tests in `lessons.spec.ts`; on his review page.
22 Dec, his round 2 notes on day -3 ("let today's story be a light one ... is just AI speak") and day -1 ("remember the reasons, not
the rules" and "and smile" too AI): both rewritten in plain words from his book v13 (willpower for a few days, "don't make it
bigger than it needs to be", the decision already made, "I'm glad I'm done with {it}"). Every lesson, days -3 to 14, now fits a
320x568 phone too: steps `lfit1`-`lfit6` (`99-fit.js`, base.css), test in `lessons.spec.ts`.
Round 3 (25 Dec, his "every day until day 90 needs a lesson"; "show me the original and your slightly changed text ... use
what the users have input in the tool"): a lesson for every day -3 to 90 (62 new, live). His notes: day -3 shows all
reasons (`mine: "whyall"`), day -1 the line he picked for a craving (`say`). New `mine` kinds: `say`, `act`, `name`,
`slip` (from `window.__quitCraving` / `__quitWeight`, js/47-weight.js). Sources read (free ones only): private,
`~/research/daily-lessons/` (sources/*.md with originals and licences; quote-pool.md, 442 public-domain quotes checked word
for word). Copyrighted sources (AA, NA, Hazelden, most sites) give the idea only; our text is written fresh. Review page,
same link: each day beside its originals, a proposed new version for the 31 older days, other quotes to pick (db
`notes|thumbs/ls3-*`); builder `~/research/daily-lessons/r3/build3.py`.
His marks and "these generally seem fine ... implement them onto the real site" (25 Dec, evening): the new versions are live on
27 older days; days -1 and 1 keep the text he gave a thumbs up. Days 2 and 10 lost their facts (the new text no longer talks
about moving or appetite). His "Make sure there are no nicotine if i had picked weed earlier": swaps picked for another
addiction are filtered (`swapLines`, js/21-prep.js), a starting line of another addiction leaves the decision (`__quitDec`,
js/47-weight.js); tests in `lessons.spec.ts`. No other quote was picked, so his stay.

**0z. Your story, round 3 (22 Dec), shipped.** He picked the hills (of 3 looks, page https://claude.ai/artifact/XhgoPR1FbmiFAFPdyDETuw); the other two looks are gone. What pulled you back is "I was / and I told myself / Then" (list `after`; feelings folded into `where`, old `feel` still read). His note on "What they teach you": "Dunno if everything they could write would always make sense": `fitOwn` in `src/quit/story/core.ts` cleans typed words (tests: story.test.ts, "his own words in the sentence"). The plan names places by their `moment` words (options.json). Old draft folder `~/.cache/daygame-research/quit-story/r6/` can go once this is live.

**1. Your try of the 13 live tools,** best once the fix round ships. Tasks for 11 of them are on your daily page
under 2026-11-20 and 2026-11-22. None is ticked, and the quit notes board has no notes yet.
- 2026-11-30, his ask: "make a page where i can look at it, as if it was both on browser and phone, swapping around.
  then ill give my comments". Page "Quit Tools Look" https://claude.ai/artifact/NLN93X9Ym5xvfyp2TSdtsV: 95 screens of
  the live site (signed out) plus the belief tool draft, each in a phone and a browser frame, 👍 + notes per screen
  and per tool (db `notes/<tool>-<key>`, `thumbs/<...>`, whole tool `tool-<id>`). Read his marks before any quit
  fix. It replaces the quit notes board below (that board never got a note). Rebuild after changes: see "Where things are".
- Next step for Claude: put the untried tools on a coming day of the daily page, a few per day, with the link
  and "say done or tell Claude what's wrong" (Claude's proposal).
- When you leave a note: read the Quit Tools Look page first, fix only that tool, re-check it, ask you again.
- When you say "done": add the tool id to `src/quit/data/finished.json` and write the date and your words in the
  table above.

**2. Our own belief tool.** Claude studied about 25 real belief tools and put all their beliefs (592) on one list.
- 2026-11-25 to 11-27, you marked them in three rounds (the strikes, the Belief Map, then the Belief List, all
  open). 130 beliefs kept (records `v5/round1-decisions.md`, `v5/round2.json` in the belief study). Left on the
  list: 425 life beliefs and 163 non-beliefs, no addiction beliefs.
- 2026-11-27: the **Belief Picker** groups the 130 into 59 common beliefs (25 pillars across addictions, 7
  thinking traps, porn-only, gambling-only, ideas, later). Per belief you pick the best words and answer, and
  switch addictions on or off. Grouping `v6/groups.json`. Your notes: the free open-source thought diary explained
  thinking traps best. Say "refresh" and Claude rebuilds it without the lines you cut.
- 2026-11-27, our tool started as a clickable draft. Screen 1: a grid of addictions with our own drawings
  (layout idea from tool r1's grid). Nicotine then asks how you take it (smoking, vaping, snus). Screen 2: "X helps
  me…" with short cards. Screen 3: one answer at a time.
- Agreed with you (2026-11-27): the screen 1 layout; all 9 "X helps me…" cards stay; "stay thin" is hidden for
  porn, gaming, phone and gambling, "be social" for porn. Not agreed yet: each card's words and each answer.
- **Your move: the decision page.** First the answer style once (voice, length, extras, your voice or not), then
  the 9 cards, each with the real tools' words, their answers and our draft; Claude's pick is pre-selected, so
  one tap agrees.
- Then Claude writes the 9 answers in our words in your style, then the other common beliefs (willpower, hard to
  quit, can stop anytime…), then the lines per addiction. It goes into the site once you say done.
- The 12 lies test stays as it is until you decide (see question 7).
- 2026-12-03, his ask "what are the real categories of beliefs? as MECE as possible": 6 groups, 16 smaller ones, plus labels (trap, root, medical, crisis, image, other habit). Nine attackers in four rounds
  found no 5%+ belief outside them. Life areas add a 7th group ("I shouldn't") and 2 smaller ones.
  His note: "would not call it need at all"; names redone and blind-tested (strangers sorted beliefs by name alone:
  59% old, 89% new): Harmless, or under control / Gives more than it costs / Too hard, or not cut out for it / Later,
  or just this one / Turning down help, or a flawed method / Reasons that won't last; each with his own words. Page "Belief Categories"
  https://claude.ai/artifact/LiTNB4zsV78LgVa7AukbYq (db `thumbs`, `notes`, keys `bc-*`). Private files: ~/research/belief-categories/ (v5.md).

## How a tool gets to "done"

- Done means: every flow works on a phone (390 wide, touch), on a computer (1280 wide) and on the Android phone
  emulator; three reviewers (bugs; feel and look; content and sources) find nothing that blocks or "should fix";
  it uses the shared record and never asks what another tool already asked; then you try one link on phone and
  computer and say "done".
- After three fix rounds still not clean: stop and write why here. Then a task on your daily page. Fix list: the
  review reports of 2026-11-19 (private folder below).
- Built and open: list the id in `src/quit/data/liveTools.json`. Done: also in `finished.json`, only on your word.
  A menu row not in `liveTools.json` is grey "Soon" and its page is "not found".
- Data: clean runs and slips live in the Black Box (`src/vice/blackbox/`, `/api/black-box`) and reach your
  account when signed in. The live page's answers save to `quit_answers` only after the tick (18 Dec, see above).
- Every data file is checked by `src/quit/validate.ts` against the RULEBOOK rules. Every number shows who was
  counted, how many, and what it does not mean.

## Questions only you can answer

**Parked by him (21 Dec: "i defer these to later, so just remind me when we get to working on that step").** Raise each
one, as a question, when work reaches its step; not before.
- Charity: decided 25 Dec. We never hold or charge money for a charity, and the coaching offer says nothing about donating
  (a sale that names a cause needs a permit, Indsamlingsloven § 1 stk. 3 and § 3). Who picks "Money to a charity if I slip" gets
  links to the Red Cross's own Ukraine and Gaza pages on the saved-slip screen (`charity_*` in `weight.json`).
  The pick is saved as `wt.give`; the older `wt.charity` was only a wish and is ignored (his note, 26 Dec).
- Coaching page: drafted 21 Dec on his ask (0y), hidden behind `?coach=1`. 25 Dec, his note: "a 50 min call, and 3 more calls. Price will be 500 usd" (built). The whole path (every way in, each screen, each step after send, what is missing) waits for his taps on https://claude.ai/artifact/6cnGAC6r9C2ZUj2cFxxLV4 (builder: scratchpad, rebuild from `src/quit/page/js/22-coach.js`). 25 Dec, his note there: drop the Questions screen, the rest is fine (no option taps); done, its doctor line moved to the first coach screen. Missing before it opens: the applications table on the live database, an alert to him plus a list page, terms with a 14-day withdrawal form and seller details, a payment link; until then the two popups should hide "Talk to a coach".

Your answer of 2026-11-28, "do all other things you want to recommend", is a yes to B4, B2, 5 and 8 below.

1. **B1, save to your account.** Keep quit date, unit, price and the tools' answers on the server (one small new
   table in the live database)? **His yes, 4 Dec** (👍 on "Save the quit answers (quit date, amount, price) to the user's
   account", page "Your Eight Documents"). Not built yet; it is the next live-site quit job.
   XP rule for when the warrior XP reaches the real site (his 2 Dec): real users always keep their XP. It is saved
   with the account in this same table, never only in the browser, and no new version or storage change resets it.
   Only the prototype resets XP, for his testing.
2. **B4, database fix: yes (2026-11-28), live since 2026-11-28.** The fix stops two phones overwriting each other's
   Black Box rows (`supabase/migrations/20261120090000_vice_rows_newer_wins.sql`, undo file in
   `supabase/migrations/rollback/`). Tests: `tests/integration/db/viceRowsNewerWins.integration.test.ts`.
3. **B3, coaching: price set 25 Dec, $500** (his note: "a 50 min call, and 3 more calls. Price will be 500 usd").
   His yes, 25 Dec: guarantee "one more month of calls, free"; 3 later calls of 30 minutes in weeks 1, 2 and 4; daily check-in on
   WhatsApp. Opening is two stages: applications and free calls first, payment after. Opening the page needs his go.
4. **B2, privacy email: yes (2026-11-28), being filled in** with the support@ address (`src/quit/data/contact.json`).
5. **How people quit: lead with "About 84 in 100": yes (2026-11-28), being done.**
6. **Next addiction, and when.** Recommendation (Claude's proposal): weed next (Claude's reading of your CLAUDE.md list), once
   2 or 3 nicotine tools are done, so their fixes carry over.
7. **Belief tool and the 12 lies test.** When our new belief tool is ready, does it replace the 12 lies test?
   Recommendation: keep the 12 lies test untouched until then, and you choose with both in front of you.
8. **The ~70 small choices in the old plan: dropped (2026-11-28).** You raise what you dislike while you try each
   tool. Old text: `git show 18efdb10:Plans/quit-finish.md`.
9. **12 lies test: does "Somewhat" count?** Decided by Claude on 2026-11-28 (he: the open questions "might be
   irrelevant"): "Somewhat" means the belief still partly holds him; all-"Somewhat" no longer says "none hold you".
   Being built in the fix round. He can reverse it while trying the tool.
10. **Does a slip day count as clean?** Decided by Claude on 2026-11-28: no. Days and money both leave the slip day
   out, with one short line saying so. Being built in the fix round. He can reverse it.

## Where things are

- Live: https://10kdaysclub.com/quit (Tools for quitting).
- Waiting changes (2026-12-26, his ask: he accepts each change before it merges): the preview shows main plus every branch on
  the list, and /changes has Show me / Yes / Not yet per change (`scripts/quit/waiting.mjs`; rules: `docs/tech/shipping.md`,
  "He says yes first"). It runs as `quit-waiting` (`systemctl --user status quit-waiting`) from `~/.cache/daygame-research/waiting/repo`
  on port 4310, which it makes again itself: never work in there. Your own work goes on your own branch, then on the list.
- Preview (2026-12-21, his ask: no ship per small change; "always like the live version"; notes not on live): work on the
  quit page in the worktree `~/.cache/daygame-research/quit-preview/repo` (branch `quit-preview`). `npm run quit:preview`
  there serves it on port 4310, rebuilds on each save (the phone reloads), follows GitHub's main every minute, never
  writes to the database. Phone link: `ngrok http 4310` gives https://uncalcined-tribadic-carma.ngrok-free.dev, opened
  once with `/quit?k=<key>` (key: `~/.cache/daygame-research/quit-preview/key`). His notes (orange tab, right edge):
  `~/research/quit-preview/notes.jsonl` (each note says where: `place`, `tool`, `stage`, `aim` = what he tapped or pointed at, `words`; a copy of the screen in `shots/<id>.html`); read them before each change. Blue tab: skip (a tool, the next tool on the map, or one screen before the map). On a computer: Phone / Small phone / Browser switch (bottom left; cookie `pvv`). After a reboot both must be started again.
- His notes (21 Dec: "From now on, ill be using the preview tool to gather all my notes"): no new review pages for the quit
  tool. He leaves notes on the preview; a chat reads `~/research/quit-preview/notes.jsonl`, changes the tool on its own branch, puts it on the list, and
  ends its report with the preview link.
- Feedback flag (his picks 25 Dec, review page https://claude.ai/artifact/2d7zQyDh5P2s7X9bn5UW4d): `public/feedback.js`, loaded by
  `app/layout.tsx` and `src/quit/page/shell.html`, so every page but the front page has it by itself. Notes: `/api/feedback` into
  table `feedback`; he reads them at `/admin/feedback` (Home tile "Feedback"). Off in automated browsers unless a test sets
  `__feedbackAnywhere` (keeps the Time Log's approved photos). Tests: `tests/e2e/feedback-flag.spec.ts`, `tests/unit/feedback/`.
  Since his note of 25 Dec ("too weird or big"): smaller, it hangs from the top of the screen inside the top bar, left of Save, the same spot on every screen; "Give feedback" shows under it.
- Your swaps (his note, 26 Dec: "more that are not just exercise", one box to write on): 4 mixed ideas at a time, "More ideas" shows
  the next 4. Order: `tabs.gap.best` in `data/prep.json`; never reorder `data/pool.json` (saved picks point at places in it). The 3 moments:
  his first 3 taps on "Order the most important beliefs", then his highest ratings.
- The beliefs page (his ask, 30 Dec: "a sort of page in a book", only "the left side of the paper initially"): the last belief
  screen (`own8`, `js/41-cost6-beliefs.js`) is a lined left page, "Beliefs currently keeping me addicted": a bullet per belief
  rated 4 or 5, and a line at the top for his own (up to 5; each counts as a 5, no rating). The right page (the reframes, as in
  his book's two-column exercise) is not built.
- The book (his ask, 26 Dec: "make the book more obvious", "send the book to them on email with their answers"): once the
  level-up scene is over, "Your book is ready" shows once (`js/51-book-ready.js`; it replaced the "Keep your journal?" sheet,
  now offered after the first read). An account that saves its answers is emailed its book once, and again on "Email it to me"
  (`app/api/quit/book`, `src/quit/bookMail.ts`). Without `RESEND` on the server no page promises an email; the
  first visit after the key is set sends it. After a sign-up the page asks `/api/quit/signup/check` and logs itself in when
  the email's link was tapped in another browser (his note: "it still says check email").
- Code: `src/quit/` (the live page's source in `src/quit/page/`, data in `src/quit/data/`; the old React tools were deleted 21 Dec), Black Box in
  `src/vice/blackbox/`, tests in `tests/unit/quit/` and `tests/e2e/quit/`.
- Content rules: `docs/research/addiction-one-pagers/RULEBOOK.md`; private appendix
  `~/.cache/daygame-research/one-pagers-v2/rulebook-private.md`. Source data: `docs/research/addiction-one-pagers/08-v3/`.
- Quit Flow prototype: source `~/.cache/daygame-research/quit-flow/` (data/*.json, `app.js`, `build.py`, `test.cjs`).
  Rebuild: `python3 build.py`, `node test.cjs`, copy `out/index.html` to the scratchpad and publish to the same URL.
  Research behind it (private): `~/research/quit-flow-2026-12-01/` (craving and quit date in real apps, what quitters
  say each addiction gives them plus 248 alternatives, the stats rewrite, the part-2 answers).
- Live quit tool: `public/quit-tool.html`, served at /quit by a rewrite in `next.config.mjs`. **One source, in the repo (21 Dec): `src/quit/page/`**
  (`shell.html`, the styles, `data/<part>.json`, `js/NN-*.js` in load order, `notes-kit.js`). Change the source, run `npm run quit:build`
  (puts the page together, then Your story and the If-then plan from `src/quit/story/` and `src/quit/ifthen/`), commit both. Never edit
  `public/quit-tool.html` by hand: `tests/unit/quit/pageBuild.test.ts` (`npm run quit:check`) fails when the page is not exactly what the
  source builds, so the page and its source cannot drift apart. The page loads `public/quit-save.js` (saving), `public/app-widget.js`,
  `public/app-buzz.js` (app only) and `public/quit-picks.js` (the belief pick's rules); the tags sit in `shell.html`, tests fail if one is lost.
  The first repo build of 21 Dec is byte for byte the page that was live (plan and reasons: `Plans/quit-page-source.md`, deleted once shipped; find it with `git log --diff-filter=D -- Plans/quit-page-source.md`). The old private route (the prototype `quit-beliefs9/` plus
  `quit-tool-live/build_public.py`) is history now: do not rebuild from it, it lacks the live patches of 21 Dec. The page's code has no
  comments (the old clean-up removed them) and the code files are cut by content, not by the prototype's files. Keep private names
  out of `src/quit/page/` (the same test checks it). Check: `node walk2.cjs` is retired with the prototype; use the e2e specs in `tests/e2e/quit/`.
  Belief rating screens fit every phone (his ask 19 Dec: "it should be on all phones ... app or a browser"): `fit13.css`
  and `fit13.js` in the prototype tighten each screen in up to 6 steps until Back and Next are on screen. Hard check: the
  test "every belief rating screen fits on one phone screen" (14 user types x 10 phone sizes). Any new rating screen or
  belief wording must pass it.
- How people quit (26 Dec): one page per addiction in `src/quit/page/data/how.json` (its `_who` holds the rules), own facts per kind
  of nicotine and weed (`for`). Five rows on one phone screen; a tap opens all facts with who was counted and the studies. No
  "Don't taper" for drinkers (stopping heavy drinking at once can be dangerous); they get the doctor line. Pouches lean on snus
  studies: no quit study of pouches found. Research: `~/research/quit-how-2026-12-21/`. Tests: `howPages.test.ts`, `how-people-quit.spec.ts`.
- What you'll feel, and when (21 Dec, his notes: bunch them up, less red, never one study; then "I dont like the different tabs,
  the things to expect are not highlighted in a very visual way"): one timeline, no tabs. Each stage (feelings that peak together,
  2 to 3 per addiction) shows its feelings as icon chips and a one-line "how long" (`fade`); the stage of the user's day (`span`)
  is marked "You are here"; a tap opens a sheet with the findings, what helps and every study (2+ per claim). Small phones shrink
  in steps ff1 to ff9 (`99-fit.js`), last step folds the other stages to one line. Tests `tests/unit/quit/feelScreen.test.ts`,
  the phone-fit test and the sheet test in `tools-for-quitting.spec.ts`. Words and sources: `src/quit/page/data/feel2.json` (made from the checked
  research in `~/.cache/daygame-research/symptoms/research/`); the screen `SCR.feel` is in `src/quit/page/js/20-screens.js`, its look in `feelgroups.css`.
  26 Dec, his note: "people will still have an urge a long time ahead. We do not need to mention studies ... There's always a
  long tail with addictions of it was serving a purpose, and if we cannot serve it later on, then our past thing will return ...
  Check these for all addictions": every addiction's stages now run from day 1 with no end (weeks, months, then "when it comes
  back"), the last stage points to Your swaps, no line the user reads talks about studies, and the sources sit folded at the
  bottom of Details. Basis: long follow-ups plus our own counts of forum posts by days since quitting
  (`~/.cache/daygame-research/forums/`). Tests: "the long tail" in `feelScreen.test.ts`.
  28 Dec, his note: "should be more granular ... the first few days, the first few weeks, and then the months to come": every
  addiction has the same four stages (days 1 to 3, day 4 to week 4, months 2 to 3, month 4 on). Same sources, no new ones.
- Quit tools archive (2026-12-16, his ask before the belief tool takes /quit/nicotine): the live menu and all 13 tools,
  clickable, frozen at 854703fa, https://claude.ai/artifact/2YSQccLoWSTC7Z53hTjVTV. Source and rebuild steps:
  `~/.cache/daygame-research/quit-archive-2026-12-16/build/` (build.mjs, test.cjs).
- Quit Tools Look page (his look notes): source `~/.cache/daygame-research/quit-look/` (BRIEF.md, `capture.mjs`,
  one flow per tool in `flows/`, `build.py`, `test.cjs`). Re-shoot a tool: `flock browser.lock node capture.mjs <id>`,
  then `python3 build.py`, `node test.cjs`, copy `page/` to the scratchpad and publish to the same URL.
- Your pages: daily page https://claude.ai/artifact/FJPtUMkjkJnEtwvn5J6M1t; old quit notes board (unused, replaced)
  https://claude.ai/artifact/E2ThcB2qrCmcbCyJVhVdDJ (source `~/.cache/daygame-research/quit-finish/board/`);
  belief tools look page https://claude.ai/artifact/AdANNvEXV3dMFoZsC3WrtF; our belief tool, clickable draft
  https://claude.ai/artifact/6D37ACGmteUj5e3A8eTJki (`~/.cache/daygame-research/quit-copy/beliefs/tool/v1/`, `v2/`);
  its decision page https://claude.ai/artifact/AU2uQbdexwCYpsnn1onmoE (`tool/decide1/`: build.py, test.cjs); Belief Picker https://claude.ai/artifact/VKfBXHKWF9nzGNH8sHT176
  (`build6.py`, tests `test8.cjs`); Belief List, all open https://claude.ai/artifact/PmCDKP6rqMKBgnVkMsv6TX
  (`build5.py` on top of `build4.py`, tests `test7.cjs`); Belief Map
  https://claude.ai/artifact/55QSbJEd4RUizQfr9AwoWn (built by `round3/beliefs/page/build4.py`, tests `test6.cjs`, in
  the belief study); older belief list https://claude.ai/artifact/JZf7qwpmp45tzpVRhastfx (`build3.py`).
- Private folders (they name other products; never copy into the repo): review reports of 2026-11-19
  `~/.cache/daygame-research/quit-review-2026-11-19/` (A–E, F1, F2 `-report.md`); build notes and fetched sources
  `~/.cache/daygame-research/quit-finish/`; belief study `~/.cache/daygame-research/quit-copy/beliefs/round3/`.
- Competitors you want to beat on everything (your ask, 2026-11-26): one private file each in
  `~/research/competitors/` (README says how to revisit). Read the matching file before building a tool they also have.
- Old texts (briefs, review rounds, small choices): `git show 18efdb10:Plans/quit-finish.md` and
  `git show 18efdb10:Plans/beliefs-rethink-r3.md`. The app plan: `docs/tech/app.md`.
