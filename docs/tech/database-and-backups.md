# The live database and its backups

Linked from `docs/tech.md`. Rules for database code: `.claude/rules/database.md`. Lines marked (Claude) are Claude's
engineering safety rules; lines with a date in quotes are his.

## The live database
Supabase, Free plan. It holds his real data and every user's: sex life, addiction, health and mood. That is special-category
data under EU law (GDPR Article 9).
- Reading is fine: `npx supabase db query --remote --read-only "<select>"`, from a linked scratch folder (the checkout is
  not linked). SELECT only. Never add `--yes`: it runs the statement with full write rights.
- Two CLIs: `npx supabase` is 3.x (`--remote`); the installed `~/.local/bin/supabase` is 2.120.0 (`--linked`). The backup
  scripts and the GitHub backup job need 2.120.0: do not upgrade it until they change.
- Never run `supabase projects api-keys`, never open `.env.local`: both show service keys.
- Never add `net` or `extensions` to the exposed schemas in the Supabase dashboard.
- No password, passphrase or private key passes through a Claude session. Never take his passwords.
- RLS is on for all 98 public tables in the production schema copy and in every newer migration that makes a table (checked 2026-11-26).
- Storage allowance: 10 MB per person, kept by the database itself (`user_storage`; recount nightly 03:40). A save past
  it is refused with SQLSTATE 54000; deleting always works. `/api/healthz/storage` says "ok" or not; a daily job in the
  private `daygame-backups` repo opens an issue assigned to him when it does not (database past 400 MB, or a person past 8 MB).
- Consent (GDPR Art. 9): `consent_wordings` holds each exact wording (today one: `site-v1`, on every sign-up box); `consents` holds who said yes
  to which, when, and when they took it back. Only server functions write them. A new wording is a new id, never an edit.
- The sign-up, reset and "you already have an account" emails live in `supabase/templates/confirm-signup.html`, `recovery.html` and
  `existing-account.html` (the last is the magic-link slot: `mailer_templates_magic_link_content`, live 2026-12-24) (token links, so they work in any
  browser). The test stack reads all three; production gets them by the Management API: PATCH `/v1/projects/<ref>/config/auth` with
  `mailer_templates_confirmation_content` / `mailer_templates_recovery_content` = the files. Change the file, then send it; the
  dashboard copy is not the source. All live (sign-up 2026-12-18, reset 2026-12-19, existing account 2026-12-24).
- Known weak spots: Claude's private notes only, never this repo. (Claude)

## Backups
- Supabase's Free plan makes no backups.
- Nightly 03:00 on his PC: `plan-backup.timer` (`scripts/backup/plan-backup.sh`) copies the life-plan tables, encrypted, to the
  PC and OneDrive. A failure goes only to its log. Nothing is ever deleted (his answer).
- Time Log by hand: `npx tsx scripts/backup-timetrack.ts`. Put back: `scripts/restore-timetrack.ts` (dry run unless `--confirm`;
  overwrites every live row the file holds). Try restores on the test database only.
- Content text files: nightly 03:30 `content-backup.timer` copies his notes, briefs and research (text only) to a private
  GitHub repo (his yes 2026-11-30). Failures go only to its log.
- Being built, "lets go ahead with the entire plan" (2026-11-26): each night GitHub copies the whole database with a read-only
  login, proves it row by row and locks it with a key only he holds; his PC keeps a copy and puts one on OneDrive. $0.
  A failure must reach his phone. Plan and build rules: `Plans/database-backups.md`. When done, delete it and leave 1-3 lines here,
  including the restore steps (no separate runbook file).
- Before making any repo private, re-check the GitHub Actions minute budget. (Claude)

## After any restore: delete the deleted accounts again
His yes (2026-12-18, Plans/app.md Q7: "Take all your recommendations, as i am not reading it on an ongoing basis"): every backup
copy is kept. A person who deleted their account must not come back when a copy is put back. So:
- `public.deleted_accounts` (`20261218110000_deleted_accounts.sql`) holds the id and time of every deleted account, nothing
  else (no name, no email). A trigger writes it inside the same delete. RLS on, no policy: service role only.
- The delete page and the delete box tell people that backup copies may still hold their data, and that a restored copy is
  cleaned again. Keep both true.
- **Right after a restore, before anyone logs in** (a restore of the Time Log or life-plan tables alone is safe: their rows
  point at the login, and a row for a deleted login is refused):
  1. Get the list. Whole database restored: export `select account_id from public.deleted_accounts` from the live database
     BEFORE restoring, if it still answers. If it does not, use the list inside the copy you restore: the newest backup holds
     it too. Deletions made after that copy are then missing, and cannot be recovered from the list: say so to him, and
     check support mail and Stripe cancellations for later delete requests.
  2. In the restored database run: `delete from auth.users where id in (select account_id from public.deleted_accounts);`
     (the saved export first goes into the table with `insert ... on conflict do nothing`). An id that is not there is skipped.
     Every table cascades from the login, so nothing of theirs stays. The delete writes each id back onto the list.
  3. Check: `select count(*) from auth.users where id in (select account_id from public.deleted_accounts);` answers 0.
  4. Stripe is not part of a restore: subscriptions were ended at delete time and stay ended.
- Try it on the test database only: `tests/integration/db/deletedAccounts.integration.test.ts` runs step 2.
