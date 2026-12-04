# Big clean-up: 8 main documents

Status (2026-12-04 ~09:15): docs 3, 4, 5, 7, 8 placed and committed; memory slimmed to facts; 16 piece files in
`~/research/content/pieces/` (all pass the gate's status check); gate locks shipped with tests. His page "Your Eight
Documents" (https://claude.ai/artifact/1QAdF8vMYs2t1jC91nfAfe): 8 doc cards + 15 questions. Open: doc 6 (quit plan,
another session in it), his answers, walk-take transcript (running), stale worktrees (39; list in
`~/research/cleanup-2026-12-04/drafts/5-tech/ROWS.md` appendix A), pipeline's 8 questions on its next page.

## What he asked (2026-12-04, chat)

"i would rather have you clean up too much. I would like to know that in total, after all of this, there are only lets
say 5-10 main documents that claude ever looks at, including memory.md and the different claude branches, the different
business information documents, tech docs, and then content docs. Then there's sub documents, like one per content doc.
Then i see no reason why i could not say, we have lets say 8 open content pieces right now." He will run Outvoted in a
new chat. "i dont really want to work in a limited way". He cannot speak into pages; he writes.

## Target (Claude's proposal, sent to him in chat 2026-12-04)

1. `CLAUDE.md` (his): front door, points to the other 7.
2. `MEMORY.md`: private facts only (accounts, folders, where things live). No rules.
3. How we work: all his rules for Claude + how review pages are built.
4. Business (private): company, customer, strategy, brand look, competitors.
5. Tech (`docs/tech.md`): `.claude/rules/*` fold in as its sub-docs.
6. Quit tools.
7. Content: sub-docs cutting, sound, text, picture, one per track, one per piece (private), board.
8. Coach-video pipeline (private: `~/research/private-docs/pipeline/README.md`; his 4 Dec rule: nothing about it in the public repo).

Everything else that steers Claude goes to an archive folder (never deleted). No cap on open pieces: every piece open
now stays open, each gets its own piece file. His correction (2026-12-04): "i did not say 'up to 8 content pieces'. I
said 'like 8 or whatever, because thats what we currently have'".

## Steps

1. Outvoted piece file: `~/research/content/pieces/outvoted.md` (private): every note, versions, status per note.
2. Read every waiting page's marks once; save notes word for word; retire the pages list.
3. Ledger: every rule line in every steering file, and where it goes.
4. Write the 8 docs from the ledger; archive the rest; slim memory to facts.
5. Locks: gate loopholes closed (`scripts/content/reel-gate.mjs`, `kits/run_checks.py`); notes ledger check per piece;
   change list; red box.
6. One short page: each new doc as one card, 👍 or note.

## Rules for this job

- Archive, never delete. His words verbatim. Claude's ideas marked as Claude's.
- Worktrees/branches: remove only Claude's own, merged, unused by other sessions.
