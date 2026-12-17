---
paths:
  - "src/db/**"
  - "supabase/**"
---
# Database code

The one home of the rules for database code. Reading the live database, the two CLIs and keys: `docs/tech/database-and-backups.md`.
All lines are Claude's engineering safety rules unless marked his.

- All database access goes through `src/db/*Repo.ts`.
- What a person enters is kept on the server, never only in the browser (Claude's summary of his 2026-11-18 ask, after a plan
  was lost to browser-only storage). Exception: health answers (Tools for quitting) reach the server only after the
  person ticks the yes box (GDPR Art. 9); before that they live in the open tab. Each yes is a row in `consents`
  with the exact wording id; `save_quit_answers` refuses without one.
- A new table people write to calls `public.attach_storage_count('<table>', 'user_id')` in its migration (storage
  allowance; `storageAllowanceCatalog.integration.test.ts` fails until it does).
- Tables holding earned or computed data are system-only. Ask him before adding any INSERT/UPDATE/DELETE RLS policy.
- RLS binds only the app's client. The service-role key, the SQL editor and scripts bypass it. A rule that must always hold
  is a `CHECK`, `NOT NULL`, foreign key or trigger.
- Live writes happen only through a migration or the app. Never from a test or a script.
  One exception, his yes (2026-11-26, backups D7): the backup login is made by his own script, not a migration.
- Migrations: write `supabase/migrations/<timestamp>_*.sql`, then ask him before applying. Run `supabase migration list --remote`
  first (CLI 3.x: without `--remote` both commands target the local database). `db push --remote` applies every pending
  migration, other sessions' too. Undo files go in `supabase/migrations/rollback/`.
- Reads stop at 1,000 rows without a warning. Use `readAllRows` from `src/db/paging.ts`, order by a unique key, and `chunkIds`
  for large `in (...)` filters.
- A screen that saves back what it loaded must load its own data, and refuse to open when that read fails.
- "It won't save" reports: check the database itself with a read-only query.
- Never run `20261030120000_thought_frequencies.down.sql` or `20261030130000_thoughts_clock.down.sql` (they drop Time Log tables).
