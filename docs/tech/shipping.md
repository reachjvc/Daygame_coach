# Shipping: how a change reaches the live site

Linked from `docs/tech.md`. Lines with a date in quotes are his; lines marked (Claude) are Claude's engineering safety rules.

## He says yes first (his ask, 2026-12-26)
Commit, he looks, and his yes does both: merge, then go live. Never ask him a second time ("lets not have rules that make me
have to say it twice", 2026-12-28). Any clear yes counts ("yes", "do it", "lets do this", "go live"). Main holds only what he accepted.
1. Anything he or a visitor can see is committed on your own branch and not shipped. Do not touch `go-live.yml`.
2. Show it. Quit tool: `node scripts/quit/waiting.mjs add <branch> "<title>" "<what to look at>" '<answers>'` puts it on
   the preview's list (/changes), where he taps Yes or Not yet. The Before / After switch on the left edge compares a screen with main's. Other pages: a link to that branch on his PC (a free port,
   the test database, `.claude/rules/testing.md`).
3. Quit tool, after his answers: `waiting.mjs list`, then `waiting.mjs accepted` makes one branch of every yes; ship that
   one, then `waiting.mjs remove` each. A "Not yet" with a note is work for that branch. Never ship quit branches one by one:
   each ship runs every test, and ten at once filled the queue for over an hour.
4. `ship.mjs` refuses a site change without `--yes "<his words>"`. `--unseen "<why>"` is for site code that changes nothing
   he or a visitor can see. Notes, tests and tools need neither.
5. The live site is broken: fix it, ship with `--unseen "<why>" --now`, tell him after. Nothing else goes live unasked.

## The one way
- `node scripts/ship.mjs`, run from your own branch, one ship per chat. It puts your commits on top of the newest main, on a `ship-*` branch,
  and waits for "CI passed" and "E2E passed". Both green: main moves to that commit. Red: main stays.
- Ships go through a queue on this PC (`scripts/ci/ship-queue.mjs`): one run at a time, and everything that waits is tested
  together in the next one. A red run is split in halves until the ship that breaks is alone; only its chat is told. So a ship
  can take two runs, about 20 minutes. Do not start a ship by hand beside it. `--now` skips the queue. (his yes, 2026-12-30)
- GitHub refuses every other push to main, his account included.
- Only a full run is named "E2E passed". A plain branch push is "E2E quick passed" and never stands in for it.
- The Time Log's browser tests run only when the change reaches the Time Log (`scripts/ci/timelog-affected.mjs`; the job
  summary says why), and every night. (Claude)
- A change to only the quit tools runs their browser tests and the sweeps of every page, not the rest
  (`scripts/ci/quit-only.mjs`; the job summary says why). Any doubt runs everything, and so does every night (his yes, 2026-12-31).
- Main runs no browser test twice: on a push to main, `scripts/ci/e2e-proven.mjs` finds the ship run that already passed
  every browser job on that exact commit, and main's run skips them and passes (his yes, 2026-12-17). The nightly run is
  the full run on main; it keeps the failing-tests list that session start reads. (Claude)
- Before shipping: `node scripts/typecheck-ratchet.mjs` and `npm run lint:ratchet`. The pre-commit hook runs the related
  unit tests and lints staged files. The pre-push hook runs gitleaks and refuses the push if gitleaks is missing.
- Commits keep the `Co-Authored-By` line. The old idea of dropping it (originality D11) only mattered for a private repo. (Claude)

## When main goes live: on his yes, without asking again (his ask, 2026-12-28)
- "I would like to review changes, accept them, and then it can all just be committed and then deployed whenever."
- Nothing starts a build by itself: no push, no timer, no preview (`vercel.json`, `.github/workflows/go-live.yml`).
- After his yes and a green ship: `gh workflow run go-live.yml` once for everything he accepted in that go, wait until healthz shows main's commit, tell him. Everything he accepted
  goes out together. Main can be ahead of live by work nobody sees; that is normal.
- A Vercel preview costs a build: only when he asks for one; show work from his PC. By hand: `vercel deploy`.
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
publish (the Artifact tool or `publish_files`) `scripts/content/reel-gate.mjs` (content pages only, and any page with a reel script but no film; a page with clips that is not content carries
`<meta name="not-content">` and names each clip's source in `media-sources.json`). Denied: `.env*`, `git reset --hard`, `git clean`, force push, `supabase db reset`.

## Traps that cost real time before (Claude)
- Vercel's deploy limit: about 60 pushes a day gave "retry in 24 hours". Batch commits. If it returns, `vercel ls 10kdaysclub`:
  rows of 20-second "Error" deploys mean a CLI loop runs somewhere.
- Late deploy: a push without a Vercel status can go live late, over newer code. After "live", check healthz again later;
  if it is not live 15 minutes after the go-live run started, read the last "Go live" run.
- Known flaky test: `tests/e2e/audit-ping.spec.ts` F12 fails between 00:00 and 01:00 UTC and blocks every ship in that hour.
- Never `pkill -f <pattern>`: it kills your own shell. Kill by PID, wait on a PID.
- `/security-review` fails here (no `origin/HEAD`). Run the review through a subagent on `<start>..HEAD`.
- Test database and dev-server traps: `.claude/rules/testing.md`.
