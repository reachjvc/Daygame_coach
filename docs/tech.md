# Tech: build, test, ship, keep the data safe

For Claude sessions: read this before coding. Lines with a date in quotes are his; lines marked (Claude) are Claude's
engineering safety rules. Detail lives in the sub-docs at the bottom.

## His safety rules (CLAUDE.md)
- "Ask me first before: spending money (also through a token, key or account that can), deleting real data, or anything that cannot be undone."
- "There are some safety items we still need to finalize, like database backups, user token limits, RLS and more."
  Where each stands: backups and RLS, `docs/tech/database-and-backups.md`; AI spend per user is capped by one guard (`src/api_ai/aiGuard.ts`).
- "Tests never write to the live database (it holds my real data). Reading it is fine; writes go to the test database."
- "Never loosen GitHub's protection on `main` or its required checks ("CI passed", "E2E passed")."
- "Next.js here is newer than your training. Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code."
- Raise engineering health without being asked: test and build time, cost, backups, errors. He cannot know to ask. (Claude)

## Every session must know
1. One way to the live site: `node scripts/ship.mjs`, from your own branch. GitHub refuses every other push to main.
2. "everything should be committed, always" (2026-11-20): commit everything you write in the same turn, plans too, and ship without asking.
3. A red test is fixed, or its change is reverted. Never skipped. Never weaken a gate to get a commit through; ask instead. (Claude)
4. Several sessions share one checkout: work in your own worktree from GitHub's main. In the shared folder commit with
   `git commit --only <paths>`; never `git add -A`, never `git stash`. (Claude)
5. The live database holds his and every user's most private data (sex life, addiction, health, mood). Read it SELECT-only.
   Never open `.env.local`, never take his passwords.
6. The repo is public, and stays public: "we cannot make the repo private due to costs" (2026-11-28). No source quotes, links
   or private data in any file or commit. Commit messages say what was added, never what was open. (Claude)

## Map
In `docs/tech/` (read when the job touches it):
- `shipping.md`: ship.mjs, checks before shipping, the shared folder, Claude Code setup, traps that cost time before.
- `database-and-backups.md`: reading the live database, the two Supabase CLIs, keys, RLS status, every backup and restore.
- `live-site.md`: what is live, crashes, the notifications clock, rollbacks never to run, the two servers on his PC (LIVE database).
- `app.md`: the app plan and his asks for it.

In `.claude/rules/` (each loads by itself when you touch its folders):
- `database.md` (database code), `testing.md` (every test rule, the test database, dev servers), `ui.md` (screens, look
  rules R1-R5), `finished-work.md` (before calling work done, clean-up), `data.md` (bulk-generated data, old pipeline),
  `plans.md` (writing plans), `timelog.md` (his Time Log rules and its safety nets).

Elsewhere: role-model library agents follow `scripts/role-models/prompts/_rules.md` (his bar there: "we cannot accept
anything that could be argued against strongly"). Claude's private notes (his PC, accounts, weak spots): `~/research/private-docs/tech/`.

Old code comments: "docs/tech.md section 6" means `timelog.md`; "section 2" in a test means the test-database traps
(`testing.md`); "(The live site)" means `docs/tech/live-site.md`; "(Backups)" means `docs/tech/database-and-backups.md`.
The Time Log guard files are locked, so their comments stay.

## Questions for him
1. **Save quit answers to the account (B1).** Asked 2026-11-19, no answer. His XP rule (2 Dec, in Claude's summary in Plans/quit-finish.md): real users always keep their XP, saved with the account in that same table. Recommend yes: one new table. Cost if wrong: a user who changes phone loses his quit date and answers.
2. **Did you buy Vercel Pro?** You said "As it looks now, i will buy vercel pro" (2026-11-28). No record says it happened. Cost if not: the free plan's terms forbid a site that sells.
3. **Bot protection plan waits for your yes on O1-O3** (private notes). Recommend: read its one-page summary first. Cost if it waits: sign-up spam and AI cost from bots.
4. **Time Log: your 10 everyday tasks.** The guard tests use Claude's list "until he checks it". Recommend: tick or fix the list once (5 min). Cost if wrong: the tests guard the wrong things.
5-6. Two more are in the private `weak-spots.md` (they name live weak spots, so they stay out of the repo).
