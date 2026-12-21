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
- Commit and ship in the same turn: `docs/tech.md`, "Every session must know" item 2 (how: `docs/tech/shipping.md`).
- Something he uses every day: walk his everyday tasks at phone and PC size before saying done (rule lives in doc 3, HOW WE WORK).
- Then clean up as `CLAUDE.md` ("Rules", "Clean up after yourself") says. How: `git branch -d`, never `-D`; then
  `git worktree prune`. Never `git worktree remove --force` before checking its last commit landed. (Claude)
