---
paths:
  - "src/**"
  - "app/**"
  - "Plans/**"
  - "supabase/**"
  - "components/**"
---
# Before calling work done

- Code: run `/code-review`. Add a security review for RLS, auth, payments or permissions (`/security-review` fails here:
  run it through a subagent on `<start>..HEAD`). (Claude)
- Commit in the same turn; ship once, when the chat's work is done: `docs/tech.md`, "Every session must know" item 2 (how: `docs/tech/shipping.md`).
- Something he uses every day: walk his everyday tasks at phone and PC size before saying done (rule lives in doc 3, HOW WE WORK).
- Then clean up as `CLAUDE.md` ("Rules", "Clean up after yourself") says. How: `git branch -d`; then
  `git worktree prune`. Never `git worktree remove --force` before checking its last commit landed. (Claude)
- `ship.mjs` re-makes your commits on top of main, so `git branch -d` calls a shipped branch "not merged". Check each
  commit's title is on `origin/main` (`git cherry` plus the titles), then keep a copy and delete:
  `git update-ref refs/archive/<date>/<b> <b> && git branch -D <b>`. Unsaved changes go to a patch in
  `~/research/cleanup-<date>/` first. (Claude)

## Periodic clean-up
His ask (2026-12-24): "This is a periodic assignment for us to do, so that our project doesnt bloat with old stuff."
Ask him questions at the end, and say what was done. Checklist (Claude):
1. Worktrees and branches, as above. Also GitHub's `ship-*` branches: a failed ship leaves its branch behind.
2. Loose files in the repo root, `.playwright-mcp/` files older than 2 days, `.git/lost-found/` (from `git fsck`).
3. Tracked files nothing reads (grep each name), and stale pointers in the main docs.
4. `~/research/` and `~/.cache/daygame-research/`: move to `~/research/cleanup-<date>/`; never delete his words.
Skip anything a running process or an open chat uses. Last run: notes in `~/research/cleanup-<date>/README.md`.
