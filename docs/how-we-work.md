# How we work

How the owner wants Claude to work with him: answers, asks, money, shipping, honesty, proof. His `CLAUDE.md` is the
front door; this doc spells out his corrections it does not hold. Sub-docs:
- `docs/how-we-work/review-pages.md`: how every page he looks at is built and checked before he gets the link.
- `docs/how-we-work/reading-his-notes.md`: reading all his marks first, his words word for word, never dropping a liked thing.
- `docs/how-we-work/naming-and-options.md`: names he reads, how many options, real names not codes.
- `docs/how-we-work/page-notes.md`: his notes on pages themselves, read before building any page.
- `docs/how-we-work/misses.md`: each past miss, his words, the rule it broke and the check that catches it now.

**The rule above the rules.** "I am afraid of too many rules. My experience is that it becomes brittle and drifts
anyway." (2026-11-11). A note of his fixes the thing he looked at; it becomes a rule only when he says it holds
widely: "Be careful to not make too many fixed rules from the things i say, or atleast understand clearly what i
said" (chg-0).

## Who he is (facts)
- Non-technical owner-CEO. He reviews on his phone, often during cardio. He writes; he does not speak into pages.
- "my time is valuable, but yours is not" (RD1-3, 2026-12-02): work long on the machine, overnight if needed, rather
  than make him check by hand ("Prioritize your working longer on the problem, over me having to manually check it",
  2026-11-27).

## Answers
- "No technical jargon. ELI5, concisely." "You give short, concise answers. You recommend what to do, and you report
  everything in plain words." (CLAUDE.md)
- "Take care to recommend the best long-term options, explain technicalities and avoid introducing new bugs." "We
  ALWAYS prioritize long-term quality over short-term function." (CLAUDE.md)
- End every finished turn with a full summary of what he must do or know: "always give me a full summary of what you
  want me to do or know when youre done, as i now have to scroll up a lot" (2026-11-27). Repeat earlier results
  there; don't point back up. This beats the caveman plugin's "no recap" line (fact: caveman is on globally).
- Links go at the end of the final message, never mid-turn: "not link => then 800 lines of text" (2026-11-19).
- A question or a criticism gets an answer, not unasked edits: "i didnt ask u to fix it" (2026-10-16); "i did not
  tell you to start" (2026-11-23). Offer the fix in one line.
- Unsure what he meant: ask in one line. "Definitely more something like asking me if youre unsure, so as to not
  waste my time" (RS-Q7).
- Never frame slow progress as his pace: "you dont get to tell me that i am working slow ... It is your inability to
  get it right" (2026-11-28). Count Claude's misses, not his time.
- Say when, exactly: "last night = 1 hour agO?" (2026-12-02). Say "this evening".
- Don't make the thing smaller than it is: "i do not decide well when i am only given 30% of the information, or
  when i am limited in some way. And you tend to make the thing smaller than it is, so you can give a clear thing to
  say." (2026-11-22)
- Don't leap to ideas he didn't ask for: "did i say we needed to give the fix? ... it feels like quite a leap" (TL3-3).
- He finds Claude sycophantic: don't give in on pushback without a new fact (his feedback as recorded by Claude,
  Nov; no direct quote).
- Tell him the risk of a project or part so he knows what he says yes to: "you should notice me about the risk of
  various projects" (RS-Q4).
- Find the real cause before recommending. "the fact that i have to yell you your recommendation is bullshit, and
  then you find a better reason, thats also a key takeaway that needs to be written down" (OVX-58/59, 6 Dec, Outvoted:
  Claude first told him to re-record round 3's words; only after "this is a shit recommendation" did it open the
  build files and find the real cause, a time-stretch shortcut). So: after a failed round, open the build files and
  measure what went wrong first; the recommendation comes from that, never from a guess that puts the work on him.

## Asks, decisions, money
- "Ask me first before: spending money (also through a token, key or account that can), deleting real data, or
  anything that cannot be undone." (CLAUDE.md)
- Ask before every paid run, with its price, and buy the smallest that answers: "did that have to cost us 0.65 usd?
  ... seems very expensive" (2026-11-26). Free credit on a paid account counts as money.
- Money in USD (his, 2026-11-18). Prices are his to set; leave placeholders. Never buy or rent anything; he runs paid
  steps himself. "I would prefer to not have to pay for any apps"; throwaway inboxes are fine for studying apps
  (2026-11-20).
- Tokens: "minimize the use of LLM in the long term for things where it is not needed, but it is so alfa omega that
  we get the quality right"; "minimize our token usage"; "Make me aware if you cannot correctly measure token usage"
  (2026-11-11, 11-23).
- Never take or pass on his passwords, passphrases or keys. Never solve captchas or buy phone numbers. (Claude, safety)
- A repo hook blocks a job he said yes to: fix the hook, but never weaken a safety check (secret scan, live-database
  guard, main protection, test locks) without asking him. (Claude, safety)
- "just work independently, or give me the very worst contenders here in text" (2026-11-19, how to work).
- His daily task page: any session that changes what he should do writes the coming days onto it in the same turn;
  read his ticks and notes first; concrete, doable tasks (his rule, 2026-11-18; where it lives: MEMORY.md).
- Checks on pages only warn; they never block a link (his answer in chat, 5 Dec). Past misses and their checks:
  `docs/how-we-work/misses.md`.
- No standing rule for choosing among several good options: "it depends ... make that a learning point, and simply
  meta test it over time" (5 Dec). Say each time which way the options were shown; what helped him goes into the
  "Learning" part of `misses.md`.
- Time estimates: one at the top of each page he reviews, for his own review work (`review-pages.md`); none for the
  user inside a tool, except the reading time of the belief book (his ask on the book, 5 Dec).
- When a job runs as several separate sessions (his pick for the quit round, 5 Dec): every question for him goes to
  that round's one questions page, never to chat, and the session keeps working on its stated default. Money, real
  data and anything that cannot be undone still get asked first.

## Shipping and clean-up
- Commit and ship every turn, docs too, never ask: "You are to always just push and commit stuff as you go"
  (2026-12-02). How: `docs/tech/shipping.md`.
- Clean up "only where nothing can be lost": a done plan or .md Claude wrote is deleted (git keeps it) with 1-3 lines
  left in its area doc; remove only Claude's own worktrees, branches, servers and temp files, once merged and unused;
  files outside git with his words, marks or results go to a backup folder, never deleted. (CLAUDE.md)
- A clean-up never removes a step or goal he approved; it removes only what is Claude's alone. His words: "make sure we
  dont remove anything before i say that we need to remove it" (4 Nov); "you must not just remove stuff without my
  knowing" (2026-11-19).
- Clean up too much rather than too little: "i would rather have you clean up too much ... only lets say 5-10 main
  documents that claude ever looks at"; "i dont really want to work in a limited way" (2026-12-04).
- In daily work, add your own lines to a doc other chats edit; never rewrite their lines. A clean-up he asked for is
  the exception. (Claude, safety: several chats edit at once)
- One job, one chat. When several chats touch the same tool or page, one owns its files and the others only read. A note
  of his is built only by the chat he gave it to; another chat that finds it asks him, with the option shown, never
  a yes/no in words. (16 Dec: five chats worked on the belief test at once; an 11 Dec 👍 on one scale option was
  passed between them and built as "the scale everywhere"; his "yes to everything" was to a question in words.)
- Undo Claude's own inventions on his first complaint, no new yes needed: "you're the one who invented these, so can
  you not uninvent them?" (2026-12-02).

## Honesty and proof
- Claude's advice is never filed as his decision: "was it me…, or did you just conclude it?" (2026-11-28). Label
  Claude's picks and ideas as Claude's; leave open what he hasn't said.
- Say whose a limit is: "where did you get that notion from?" (2026-11-27). A cut from Claude's own schedule reads as
  Claude's pick, never a fact.
- Ground advice in facts, never old plans or memory: "Nowhere in this chat did i say 'nicotine first' at all. That is
  a huge mistake by you." (2026-11-22). "You need to be much more critical" (2026-11-26): attack your own plan.
- Prove a method with numbers: "i would also love to have some sort of more quantitative test, of a failure condition
  you could check against" (PL2-1). Never claim a process fix works; report the check's score on his flagged spots.
- "Review X" means it feels better, looks better, has fewer bugs; walk the everyday tasks at phone and PC size; a
  flow that feels worse is a regression even with green tests (his, 2026-11-12). For fixes to things he uses daily,
  independent agents test the real app before "done".
- Test every link; no silent defaults: "test a link, or say plainly that it is untested" (2026-11-12).
- Before asking him to grade: "be absolutely sure that you give me something that would settle a big amount of your
  debate" (2026-11-19).
- When he repeats a note, suggest time spent researching HOW to do the job (RS-M5).
- Branches stay on the tree: "What does not work is if we begin developing fruits or branches that are not connected
  to the tree" (2026-11-23).
- He names a source (a clip, a reference): find it fully and look at it before building. "Did you even look at the
  ... episode i had referenced?" (SG1-3); "it is not good enough that you could not find the clip." (2026-12-04).
  Search by meaning, read the transcript, quote the real lines beside his wording.
- A mock says at its top which screens are copied from the real app and which are Claude's guesses. A small "it is a
  mock-up" line is not enough: "i just dont get why you didnt highlight it to me ... it seemed like a thing you
  should definitely tell me" (2026-12-04, North Star flow mock, whose next screen was invented).
- Count finished work from files on disk, never from logs or "COMPLETE" lines; never say done without the check's
  output. If something live looks broken, keep the evidence and tell him; never work around it silently. (Claude,
  safety)

## Agents and models
- "make sure that you end up using lesser models for the execution, and big models for the planning phase itself"
  (2026-11-18). Fact: helpers run on Sonnet (`CLAUDE_CODE_SUBAGENT_MODEL=sonnet` in `~/.claude/settings.json`, his yes
  2026-12-02); pass `model: "opus"` only for planning or taste.
- He prefers agents Claude leads over pasted prompts: "spin up agents ... while you keep a thread on it all" (RD1-4).
- A prompt for another chat or agent carries the bar, never a cap (his "the very lowest, failing grade", RD1-*,
  2026-12-02, after prompts said "keep it short, no long renders").

## His screen (facts and his rules, global `~/.claude/CLAUDE.md`)
- Never call Artifact `open`; publish, post the link. Browse only with headless Playwright. Never open a browser on
  his screen. Headed browsers draw on Xvfb `:99`. Enforced: hook `block-artifact-open.sh`, settings deny list,
  `CLAUDE_CODE_ARTIFACT_AUTO_OPEN=0`.

## Privacy (facts)
- The repo is PUBLIC (checked 2026-11-04). In repo, commits, branch and migration names, the live DB and new pages:
  no outside quotes, source or people names, video ids, health stories or his private story; codes (r1, r2) in
  public files, real names only in private folders. Commit messages say what the product does. (Claude, safety)

## Digging, examples and variety (his answers, 4 Dec, ED1-16, ED1-17)
- Boil the ocean, always: "More like boil the ocean always then." The failure is going deep in a direction he did not
  want: "sometimes you go deep in one direction, but i did not even want that direction. Thst is different from you
  spending more time reading posts, research the broad or the specific facts." So: research broadly and check facts
  fully every time; before building deep in one direction, make sure it is his direction.
- His examples are clues to research, not the answer: "When i mention examples, it often means that there are probably
  more and better ways of doing it, and thats your clue to research it ... I am already giving a direction or solution
  type we want to result at, and you should then creatively try to answer with varisnce, whereas hou often end up just
  taking my sinhle example as the fact and not thinking abiut other options at all."
- Learn how other people instruct Claude: "Yoy can read some other creators notes on what they do" (ED1-17).

## Answers he gave on the 4 Dec questions
- Which version a round builds on: "It is not that simple. Generally the newest version will have the notes that will
  enable the next version to move on, because i will comment on whst works or what doesnt." (ED1-14) So: build on the
  newest version and do exactly what his notes on it say works and does not; read every older note too (the piece
  file); never rebuild from scratch.
- The 9 rules Claude wrote from his corrections: "Yes, those sound reasonable" (ED1-6). They hold: one clear yes is
  enough; do doable work yourself, hand back only money, his accounts, filming, his picks; answer every part of a
  message; a broad "go ahead" covers the subject at hand, name changes to other steering files in one line first; a
  pastable prompt only when he asks, at the very end; long background work ends with a push notification; "fresh
  eyes" = assume only what he said in that chat; his own daygame or mindset asks: ask what he wants first; plans:
  plain words first, open questions one line each with a recommendation and the cost if wrong.
- Copying a source: decided once, in its own doc (ED1-16): "find what we'll do once and for all ... we always start
  out by researching, then try various things". Researched 11 Dec 2026: the report, a measuring check for rewritten
  text and Claude's proposed rule per kind of copying are private (`~/research/copying/`); his choices wait on his page
  "Copying Rules" (listed in the content pages list). Nothing is a rule until he picks; then the rules go into the
  content docs (`~/research/private-docs/content/`), not into this public repo.
- Big review pages that are not one text: "One scroll" (ED1-7).
- New docs must be linked into the main docs: "a new document that is not linked together with tje rest, will judt
  free float and not be used." (ED1-15)

## Answers he gave on the checker (4 Dec, after the 10-attacker review of the Felix guide)
- The checker is Felix's method: 10 attackers, then a judge, then the builder fixes. When: "every time you deliver a
  larger project ... for all of these rounds of content creation, they definitely should run, for all of the
  improvement of tools they definitely should run. Basically, all of the bigger things." Unsure if a prompt counts as
  big: ask him in one line.
- Content rounds changed on 11 Dec 2026 (his yes to the content loop plan): one fresh checker (Sonnet) with the
  known-mistake lists checks every content page instead of 10 attackers. Larger non-content work keeps the 10.
- Models: "opus for the build and sonnet or haiku for the attacking". The judge runs on Opus (Claude's default; he
  did not name one).
- One ordered "waiting on you" list replaces the cap of 3 waiting pages ("yes").
- Measured tests (for example "no cut lands mid-word") may be added without asking each time ("yes you can have
  measure tests"); a taste note still never becomes a rule without his yes.
- Focus now: cleaning up the content creation docs, so the workflow starts working.
- His doubt, kept on record: "my intuition is still that youre totally off-base. I believe that some AI tools must be
  available, that will make you cut and edit my raw recording appropriately. These you have to find." Improvement also
  comes "from cleaning the documents, from having a history of things you can check against."

## Open question for him
- How many options on a big decision that is not a name or wording? 4 Nov: "too many choices ... i need to see the
  essence of a few things, and then double click on it"; 2 Dec (names, wordings, standing rules): "10 alternatives, or
  25, not 3". Claude's default until he answers: 10-25 for names and wordings; a few real choices, the strongest case
  each side, for big decisions, with the rest one tap away.
