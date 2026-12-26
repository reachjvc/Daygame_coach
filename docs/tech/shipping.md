# Shipping: how a change reaches the live site

Linked from `docs/tech.md`. Lines with a date in quotes are his; lines marked (Claude) are Claude's engineering safety rules.

## He looks first (his ask, 2026-12-26)
"i look at stuff, then agree with it, and then it goes live, not just some random build hours."
1. A change a visitor or he can see (look, words, what a tap does) is committed on your own branch and NOT shipped.
   Main holds only what he agreed to, because any build takes all of main with it.
2. Give him a link that opens the change itself: that branch on his PC, on a free port and the test database
   (`.claude/rules/testing.md`), started with `systemd-run --user --unit=look-<topic>` so it outlives the chat.
   The quit page has its own preview, with a phone link (`Plans/quit-finish.md`, "Preview").
3. His yes in chat: `node scripts/ship.mjs --now`, wait until healthz shows it, tell him it is live, stop the look server.
4. Not seen by anyone (docs, tests, tools, safety and bug fixes that change no look or words): ship without asking.
   Something broken on the live site: fix it at once, tell him after.

## The one way
- Prototype work does not ship per change: the quit page has a private preview (Plans/quit-finish.md, "Preview"). Ship
  when he says so or at the end of a session (his ask, 2026-12-21).
- `node scripts/ship.mjs`, run from your own branch. It puts your commits on top of the newest main, on a `ship-*` branch,
  and waits for "CI passed" and "E2E passed". Both green: main moves to that commit. Red: main stays.
- GitHub refuses every other push to main, his account included.
- Only a full run is named "E2E passed". A plain branch push is "E2E quick passed" and never stands in for it.
- The Time Log's browser tests run only when the change reaches the Time Log (`scripts/ci/timelog-affected.mjs`; the job
  summary says why), and every night. (Claude)
- Main runs no browser test twice: on a push to main, `scripts/ci/e2e-proven.mjs` finds the ship run that already passed
  every browser job on that exact commit, and main's run skips them and passes (his yes, 2026-12-17). The nightly run is
  the full run on main; it keeps the failing-tests list that session start reads. (Claude)
- Before shipping: `node scripts/typecheck-ratchet.mjs` and `npm run lint:ratchet`. The pre-commit hook runs the related
  unit tests and lints staged files. The pre-push hook runs gitleaks and refuses the push if gitleaks is missing.
- Commits keep the `Co-Authored-By` line. The old idea of dropping it (originality D11) only mattered for a private repo. (Claude)

## When main goes live: builds cost money (his yes, 2026-12-25)
- Vercel builds nothing by itself, previews included (`vercel.json`). `.github/workflows/go-live.yml` orders each build:
  only when the site changed (the list of what does not count: `scripts/ci/go-live.mjs`), at most one every 2 hours.
  The run waits inside its own job, and what waits goes out together. So main can be ahead of live; that is normal.
- One ship per chat, not one per small fix. What he said yes to goes with `--now`: he does not wait for the 2 hours.
- Something broken on the live site: `node scripts/ship.mjs --now`, or `gh workflow run go-live.yml -f now=true`.
- A Vercel preview costs a build: only when he asks for one; show work from his PC ("He looks first"). By hand: `vercel deploy`.
- The order goes through a deploy hook on Vercel, its address in the GitHub secret `VERCEL_DEPLOY_HOOK`. Never print it.
- Weekly until 2027-01-25 (promised to him): `vercel billing usage`; tell him only when the month heads above $20.

## Working in the shared folder (Claude)
- Several sessions share one checkout; its local main can be old. Build on your own branch in a worktree from GitHub's main:
  `git fetch origin && git worktree add -b <b> <dir> origin/main`, then symlink `node_modules`.
  Multi-hour worktrees go in `~/.cache/daygame-research/<topic>/`, never `/tmp` (a crash wiped `/tmp` on 2026-11-10).
- An old worktree holds the docs of its own commit: rebase it on `origin/main` before you read its rules.
- In the shared folder commit with `git commit --only <paths>`. Never `git add -A`, never `git stash`.
- Clean-up of your own branches and worktrees: `.claude/rules/finished-work.md`.

## Claude Code setup (`.claude/settings.json`)
On session start `scripts/ci/sync-checkout.sh` and `scripts/ci/main-status.mjs` (red workflows on main); before an Artifact
publish `scripts/content/reel-gate.mjs` (content pages only; a page with clips that is not content carries
`<meta name="not-content">` and names each clip's source in `media-sources.json`). Denied: `.env*`, `git reset --hard`, `git clean`, force push, `supabase db reset`.

## Traps that cost real time before (Claude)
- Vercel's deploy limit: about 60 pushes a day gave "retry in 24 hours". Batch commits. If it returns, `vercel ls 10kdaysclub`:
  rows of 20-second "Error" deploys mean a CLI loop runs somewhere.
- Late deploy: a push without a Vercel status can go live late, over newer code. After "live", check healthz again later;
  if site changes on main are still not live after 2.5 hours, read the last "Go live" run.
- Known flaky test: `tests/e2e/audit-ping.spec.ts` F12 fails between 00:00 and 01:00 UTC and blocks every ship in that hour.
- Never `pkill -f <pattern>`: it kills your own shell. Kill by PID, wait on a PID.
- `/security-review` fails here (no `origin/HEAD`). Run the review through a subagent on `<start>..HEAD`.
- Test database and dev-server traps: `.claude/rules/testing.md`.
