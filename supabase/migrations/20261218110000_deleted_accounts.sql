-- THE LIST OF DELETED ACCOUNTS (his yes, 2026-12-18 18:52 CET: "Take all your
-- recommendations, as i am not reading it on an ongoing basis", on Plans/app.md Q7).
--
-- WHY. A person who deletes their account is gone from the live database at
-- once, but encrypted backup copies made before that still hold them. If a
-- copy is ever put back, the deleted person would be back too. So we keep a
-- bare list: after any restore, every account on the list is deleted again.
--
-- WHAT A ROW IS. The account's id and the time it was deleted. Nothing else:
-- no name, no email, no answers. The id points at nothing (no foreign key), so
-- it survives the account it names.
--
-- HOW A ROW IS WRITTEN. By a trigger, inside the very statement that deletes
-- the account, so an account cannot be deleted without being listed, and a
-- delete that fails lists nobody. Deleting the login (`auth.users`) cascades to
-- the person's `profiles` row; the trigger sits there because `auth.users` is
-- owned by another role and a trigger on it could not be dropped again by a
-- migration. The check against `auth.users` means a profile row removed on its
-- own, with the login still alive, lists nobody.
--
-- ACCESS: RLS is ON and there are NO POLICIES, and anon/authenticated have no
-- privileges at all: only the service role (and the trigger) touch it. The
-- column is `account_id`, not `user_id`, on purpose: it is not a row the person
-- owns (tests/integration/db/userDataCascades.integration.test.ts).
-- Undo: rollback/20261218110000_deleted_accounts.down.sql.

create table if not exists public.deleted_accounts (
  account_id uuid primary key,
  deleted_at timestamptz not null default now()
);

alter table public.deleted_accounts enable row level security;
revoke all on public.deleted_accounts from anon, authenticated;

comment on table public.deleted_accounts is
  'Ids of deleted accounts and when, nothing else. Re-delete these after any backup restore. Service-role access only: RLS on, no policies.';

create or replace function public.record_deleted_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from auth.users where id = old.id) then
    insert into public.deleted_accounts (account_id) values (old.id) on conflict (account_id) do nothing;
  end if;
  return old;
end;
$$;

revoke all on function public.record_deleted_account() from public, anon, authenticated;

drop trigger if exists record_deleted_account on public.profiles;
create trigger record_deleted_account
  after delete on public.profiles
  for each row execute function public.record_deleted_account();
