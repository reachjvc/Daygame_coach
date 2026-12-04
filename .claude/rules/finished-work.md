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
- "everything should be committed, always" (his, 2026-11-20): commit what you wrote in the same turn and ship it (`docs/tech.md` section 2).
- Something he uses every day: walk his everyday tasks at phone and PC size before saying done (rule lives in doc 3, HOW WE WORK).
- Then delete only the branches and worktrees you made, once their commits are on main (`git branch -d`, never `-D`;
  then `git worktree prune`). Never `git worktree remove --force` before checking its last commit landed. (Claude)
