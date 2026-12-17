-- "Tools for quitting" answers, saved as the visitor goes (his ask, 2026-12-17:
-- "save immediately for the user, and on signup save for the account").
--
-- WHAT A ROW IS. Everything the quit page keeps in the browser (its `qf*`
-- storage keys, as the raw strings the page wrote) for ONE owner. The owner is
-- either a visitor without an account (`visitor_id`, a random id the server
-- put in an http-only cookie) or an account (`user_id`), never both. When a
-- visitor signs up or logs in, `claim_quit_answers` moves their row into the
-- account.
--
-- ACCESS: RLS is ON and there are NO POLICIES, so the anon and authenticated
-- roles can do nothing with this table. Visitors without an account write here,
-- so the only way in is the service role, held by `/api/quit/answers` and
-- `/auth/confirm` through `src/db/quitAnswersRepo.ts` (the plan_snapshots
-- pattern, 20260814_create_plan_snapshots.sql).
--
-- PRIVACY: this is health data (what somebody is addicted to, how much, why
-- they want to stop). A visitor row holds no name, email or IP: only the random
-- id. An account's row goes when the account goes (on delete cascade). A
-- visitor row nobody has saved to for 400 days (the cookie's own lifetime, so
-- nobody can reach it any more) is deleted by the nightly job at the end.

create table if not exists public.quit_answers (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid unique,
  user_id uuid unique references auth.users(id) on delete cascade,
  -- { "<storage key>": "<the string the page stored>" }
  answers jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quit_answers_one_owner check ((visitor_id is null) <> (user_id is null)),
  constraint quit_answers_is_object check (jsonb_typeof(answers) = 'object'),
  -- The route refuses a body over 256 KB; this holds even for a write that
  -- skips it, with room for the spaces the stored form adds.
  constraint quit_answers_size check (octet_length(answers::text) <= 1048576)
);

alter table public.quit_answers enable row level security;
revoke all on public.quit_answers from anon, authenticated;

comment on table public.quit_answers is
  'Tools for quitting: the quit page''s saved answers, per visitor (cookie id) or per account. Service-role access only: RLS on, no policies.';

-- MOVE A VISITOR'S ANSWERS INTO AN ACCOUNT, in one step.
--   No visitor row: nothing to do ('none').
--   The account has no row yet: the visitor row becomes the account's ('moved').
--   The account already has answers: they stay, and the visitor row is deleted
--   ('kept'). A browser can carry somebody else's visitor answers (a shared
--   phone), so they never overwrite what an account already holds.
-- The lock on the account id makes two claims for one account wait in line, so
-- the second one finds the first one's row instead of tripping the unique index.
create or replace function public.claim_quit_answers(p_visitor uuid, p_user uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v public.quit_answers;
  u public.quit_answers;
begin
  perform pg_advisory_xact_lock(hashtextextended('quit_answers:' || p_user::text, 0));

  select * into v from public.quit_answers where visitor_id = p_visitor for update;
  if not found then
    return 'none';
  end if;

  select * into u from public.quit_answers where user_id = p_user for update;
  if not found then
    update public.quit_answers set visitor_id = null, user_id = p_user where id = v.id;
    return 'moved';
  end if;

  delete from public.quit_answers where id = v.id;
  return 'kept';
end;
$$;

revoke all on function public.claim_quit_answers(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_quit_answers(uuid, uuid) to service_role;

-- NIGHTLY: delete visitor rows nobody has saved to for 400 days. Account rows
-- are never touched here.
create index if not exists quit_answers_visitor_updated_idx
  on public.quit_answers (updated_at) where visitor_id is not null;
select cron.schedule(
  'quit-answers-forget-visitors',
  '15 3 * * *',
  $$delete from public.quit_answers where visitor_id is not null and updated_at < now() - interval '400 days'$$
);

notify pgrst, 'reload schema';
