# Tech: build, test, ship, keep the data safe

For Claude sessions. His CLAUDE.md ("Technical safety") comes first. Read this before coding.
Lines marked (Claude) are Claude's engineering safety rules; lines with a date in quotes are his.

Sub-docs. The ones with `paths:` load by themselves when you touch those folders (`.claude/rules/`):
- `database.md`: database code (`src/db/**`, `supabase/**`).
- `testing.md`: every test rule (`tests/**`).
- `ui.md`: screens, look rules R1-R5 (`src/**/components/**`, `app/**`).
- `finished-work.md`: before calling work done (`src/`, `app/`, `Plans/`, `supabase/`, `components/`).
- `data.md`: bulk-generated data and the old pipeline (replaces `generated-data.md` + `pipeline.md`).
- `plans.md`: writing plans (`Plans/**`).
- `docs/tech/live-site.md` (no auto-load): the live site, deploy checks, the servers on his PC.
- `timelog.md`: the Time Log's safety nets and his Time Log rules (`src/timetrack/**`, `tests/e2e/timelog-guard/**`).
- Older code comments that say "docs/tech.md section 6" mean the Time Log (`timelog.md`); "section 2" in a test
  comment means the test-database traps (`testing.md`). The Time Log guard files are locked, so their comments stay.
- Private, outside the repo: `~/research/private-docs/tech/machine-and-accounts.md` (his PC, accounts, secrets paths)
  and `~/research/private-docs/tech/weak-spots.md`.

## 1. Safety goals (his CLAUDE.md)

- "There are some safety items we still need to finalize, like database backups, user token limits, RLS and more."
  Where each stands: backups, section 5; RLS, section 4; AI spend per user is capped by one guard (`src/api_ai/aiGuard.ts`).
- "Tests never write to the live database (it holds my real data). Reading it is fine; writes go to the test database."
- "Never loosen GitHub's protection on `main` or its required checks ("CI passed", "E2E passed")."
- "Next.js here is newer than your training. Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code."
- Raise engineering health without being asked: test and build time, cost, backups, errors. He cannot know to ask. (Claude)

## 2. How a change reaches the live site

There is one way: `node scripts/ship.mjs`, run from your own branch.
- It puts your commits on top of the newest main, on a `ship-*` branch, and waits for "CI passed" and "E2E passed".
  Both green: main moves to that commit and Vercel puts it live. Red: main stays as it was.
- GitHub refuses every other push to main, his account included.
- Only a full run is named "E2E passed". A plain branch push is "E2E quick passed" and never stands in for it.
- A red test is fixed, or its change is reverted. Never skipped. (Claude)
- "everything should be committed, always" (2026-11-20): commit everything you write in the same turn, plans too, and ship without asking.
- Never weaken a gate to get a commit through; ask instead. (Claude)
- Before shipping: `node scripts/typecheck-ratchet.mjs` and `npm run lint:ratchet`. The pre-commit hook runs the related
  unit tests and lints staged files. The pre-push hook runs gitleaks and refuses the push if gitleaks is missing.
- The repo is public, and stays public: "we cannot make the repo private due to costs" (2026-11-28). Commit messages say what
  was added, never what was open. No source quotes, links or private data in any file or commit. (Claude)
- Commits keep the `Co-Authored-By` line. The old idea of dropping it (originality D11) only mattered for a private repo. (Claude)

Working in the shared folder (Claude):
- Several sessions share one checkout; its local main can be old. Build on your own branch in a worktree from GitHub's main:
  `git fetch origin && git worktree add -b <b> <dir> origin/main`, then symlink `node_modules`.
  Multi-hour worktrees go in `~/.cache/daygame-research/<topic>/`, never `/tmp` (a crash wiped `/tmp` on 2026-11-10).
- An old worktree holds the docs of its own commit: rebase it on `origin/main` before you read its rules.
- In the shared folder commit with `git commit --only <paths>`. Never `git add -A`, never `git stash`.
- Clean up only your own branches and worktrees, once their commits are on main: `git branch -d` (never `-D`), then
  `git worktree prune`. Never `git worktree remove --force` before checking that its last commit landed.

Claude Code setup (`.claude/settings.json`): on session start `scripts/ci/sync-checkout.sh` and `scripts/ci/main-status.mjs`
(red workflows on main); before an Artifact publish `scripts/content/reel-gate.mjs`. Denied: `.env*`, `git reset --hard`,
`git clean`, force push, `supabase db reset`.

## 3. Traps that cost real time before (Claude)

- Vercel's deploy limit: about 60 pushes a day gave "retry in 24 hours". Batch commits. If it returns, `vercel ls daygame-coach`:
  rows of 20-second "Error" deploys mean a CLI loop runs somewhere.
- Late deploy: a push without a Vercel status can go live late, over newer code. After "live", check healthz again later;
  if its buildId is older than main, redeploy main.
- Known flaky test: `tests/e2e/audit-ping.spec.ts` F12 fails between 00:00 and 01:00 UTC and blocks every ship in that hour.
- Never `pkill -f <pattern>`: it kills your own shell. Kill by PID, wait on a PID.
- `/security-review` fails here (no `origin/HEAD`). Run the review through a subagent on `<start>..HEAD`.
- Test database and dev-server traps: `testing.md`.

## 4. The live database

Supabase, Free plan. It holds his real data and every user's: sex life, addiction, health and mood. That is special-category
data under EU law (GDPR Article 9). Code rules: `database.md`.
- Reading is fine: `npx supabase db query --remote --read-only "<select>"`, from a linked scratch folder (the checkout is
  not linked). SELECT only. Never add `--yes`: it runs the statement with full write rights.
- Two CLIs: `npx supabase` is 3.x (`--remote`); the installed `~/.local/bin/supabase` is 2.120.0 (`--linked`). The backup
  scripts and the GitHub backup job need 2.120.0: do not upgrade it until they change.
- Never run `supabase projects api-keys`, never open `.env.local`: both show service keys.
- Never add `net` or `extensions` to the exposed schemas in the Supabase dashboard.
- No password, passphrase or private key passes through a Claude session. Never take his passwords.
- RLS is on for all 98 public tables in the production schema copy and in every newer migration that makes a table (checked 2026-11-26).
- Known weak spots: Claude's private notes only, never this repo. (Claude)

## 5. Backups

- Supabase's Free plan makes no backups.
- Nightly 03:00 on his PC: `plan-backup.timer` (`scripts/backup/plan-backup.sh`) copies the life-plan tables, encrypted, to the
  PC and OneDrive. A failure goes only to its log. Nothing is ever deleted (his answer; auto-delete removed in a7ee20e7).
- Time Log by hand: `npx tsx scripts/backup-timetrack.ts`. Put back: `scripts/restore-timetrack.ts` (dry run unless `--confirm`;
  overwrites every live row the file holds). Try restores on the test database only.
- Content text files: nightly 03:30 `content-backup.timer` copies his notes, briefs and research (text only) to a private
  GitHub repo (his yes 2026-11-30). Failures go only to its log.
- Being built, "lets go ahead with the entire plan" (2026-11-26): each night GitHub copies the whole database with a read-only
  login, proves it row by row and locks it with a key only he holds; his PC keeps a copy and puts one on OneDrive. $0.
  A failure must reach his phone. Plan and build rules: `Plans/database-backups.md`. When done, delete it and leave 1-3 lines here,
  including the restore steps (no separate runbook file).
- Before making any repo private, re-check the GitHub Actions minute budget. (Claude)

## 6. The live site and servers on his PC

Vercel from main (https://10kdaysclub.com), Supabase for data and login. What is live, crashes, the notifications clock,
rollbacks never to run, and the two servers on his PC that use the LIVE database: `live-site.md`.

## 7. The app

The app is "one of the next big priorities" (his CLAUDE.md). Nothing built yet.
- What it must do (his examples, 2026-09-26): a real installed app; notifications arrive when it is closed; a timer runs
  "with the screen dark or the phone in a pocket while it keeps counting". Build for the app from the start, so login is not built twice.
- "I carry an android, app must work for both" (2026-11-28). His Android is the test device.
- Next step (Claude): a small proposal, for example an Expo app on today's Supabase. The AWS plan was withdrawn on 2026-11-21.

Role-model library agents follow `scripts/role-models/prompts/_rules.md` (stays with the code). His bar there: "we cannot
accept anything that could be argued against strongly".

## Questions for him

1. **Save quit answers to the account (B1).** Asked 2026-11-19, no answer. His XP rule (2 Dec, in Claude's summary in Plans/quit-finish.md): real users always keep their XP, saved with the account in that same table. Recommend yes: one new table. Cost if wrong: a user who changes phone loses his quit date and answers.
2. **Did you buy Vercel Pro?** You said "As it looks now, i will buy vercel pro" (2026-11-28). No record says it happened. Cost if not: the free plan's terms forbid a site that sells.
3. **Bot protection plan waits for your yes on O1-O3** (private notes). Recommend: read its one-page summary first. Cost if it waits: sign-up spam and AI cost from bots.
4. **Time Log: your 10 everyday tasks.** The guard tests use Claude's list "until he checks it". Recommend: tick or fix the list once (5 min). Cost if wrong: the tests guard the wrong things.
5-6. Two more are in the private `weak-spots.md` (they name live weak spots, so they stay out of the repo).
