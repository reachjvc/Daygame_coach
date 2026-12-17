-- SAVING ONLY WITH THE PERSON'S YES (his ask, 2026-12-17: "a user should see a
-- button, that will have them make an account and then save the data, and we
-- shouldnt save it unless they want"). Plan: Plans/save-with-consent.md.
--
-- Answers about an addiction are health information, and about porn also sex
-- life (GDPR Article 9). We may keep them only with an explicit yes: a box the
-- person ticks, next to plain words. This migration:
--   1. ends saving for visitors without an account (`quit_answers.visitor_id`,
--      its cookie and its nightly clean-up; 0 visitor rows existed),
--   2. keeps every yes: the exact words (`consent_wordings`) and who ticked
--      them when (`consents`), and takes a yes back (`withdrawn_at`),
--   3. saves quit answers only while the account's "quit" yes stands
--      (`save_quit_answers`), and erases them for real when it is taken back
--      (`forget_quit_answers`),
--   4. records a yes sent with sign-up (`handle_new_user`),
--   5. deletes, nightly, the answers of sign-ups never confirmed within 7 days.
--
-- ACCESS: RLS on and no policies on both new tables, like quit_answers. Only
-- the service role reaches them, through src/db/consentRepo.ts and
-- src/db/quitAnswersRepo.ts.

-- 1. NO MORE VISITOR SAVING ---------------------------------------------------

select cron.unschedule('quit-answers-forget-visitors')
  where exists (select 1 from cron.job where jobname = 'quit-answers-forget-visitors');
drop function if exists public.claim_quit_answers(uuid, uuid);
delete from public.quit_answers where visitor_id is not null;
drop index if exists public.quit_answers_visitor_updated_idx;
alter table public.quit_answers drop constraint if exists quit_answers_one_owner;
alter table public.quit_answers drop column if exists visitor_id;
alter table public.quit_answers alter column user_id set not null;

comment on table public.quit_answers is
  'Tools for quitting: an account''s saved quit-page answers, kept only while its "quit" consent stands (consents). Service-role access only: RLS on, no policies.';

-- 2. THE WORDS, AND EVERY YES -------------------------------------------------

create table if not exists public.consent_wordings (
  -- e.g. 'quit-v1'. A changed wording gets a new id; old ones stay, so every
  -- yes keeps the words it was given to.
  id text primary key check (id ~ '^[a-z]+-v[0-9]+$'),
  -- What a yes to these words allows: 'quit' (Tools for quitting answers),
  -- 'tools' (what a person enters in the site's other tools).
  purposes text[] not null check (cardinality(purposes) > 0 and purposes <@ array['quit', 'tools']),
  wording text not null check (length(wording) between 20 and 600),
  created_at timestamptz not null default now()
);

create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('quit', 'tools')),
  wording_id text not null references public.consent_wordings(id),
  given_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  constraint consents_withdrawn_after_given check (withdrawn_at is null or withdrawn_at >= given_at)
);

-- One standing yes per purpose; old, taken-back ones stay as the record.
create unique index if not exists consents_one_standing
  on public.consents (user_id, purpose) where withdrawn_at is null;

alter table public.consent_wordings enable row level security;
alter table public.consents enable row level security;
revoke all on public.consent_wordings from anon, authenticated;
revoke all on public.consents from anon, authenticated;

comment on table public.consent_wordings is
  'The exact words a person said yes to, one row per version. Never edited: a new wording gets a new id.';
comment on table public.consents is
  'Every yes: who, to which words, for which purpose, when, and when taken back. Service-role access only: RLS on, no policies.';

-- Claude's wording (Plans/save-with-consent.md). The quit page and the sign-up
-- page show exactly these words; src/shared/consentWordings.ts holds the same
-- text and a test keeps the two in step.
insert into public.consent_wordings (id, purposes, wording) values
  ('quit-v1', array['quit'],
   'Save my answers in Tools for quitting to my account. They are health information. They stay private to me, and I can delete them any time.'),
  ('site-v1', array['tools', 'quit'],
   'Keep what I enter in the tools in my account. This can include health, habit and dating information. It stays private to me, and I can delete it any time.')
on conflict (id) do nothing;

-- A yes to `p_wording`, for every purpose those words cover. A purpose that
-- already has a standing yes keeps it. Returns how many new rows were made.
create or replace function public.give_consent(p_user uuid, p_wording text)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  w public.consent_wordings;
  made integer;
begin
  select * into w from public.consent_wordings where id = p_wording;
  if not found then
    raise exception 'unknown consent wording' using errcode = '22023';
  end if;
  insert into public.consents (user_id, purpose, wording_id)
    select p_user, p, w.id from unnest(w.purposes) as p
    on conflict (user_id, purpose) where withdrawn_at is null do nothing;
  get diagnostics made = row_count;
  return made;
end;
$$;

-- 3. SAVE ONLY WHILE THE YES STANDS; ERASE WHEN IT IS TAKEN BACK -----------------

-- Save `p_answers` for the account, only if its "quit" yes stands and the
-- saved copy is still the one the browser last saw (`p_base`: its save time,
-- null when it saw none). Returns 'no-consent', 'conflict', or the new save
-- time (ISO text). The lock makes a save and a forget for one account wait in
-- line, so a save can never bring back answers that were just erased.
create or replace function public.save_quit_answers(p_user uuid, p_answers jsonb, p_base timestamptz)
returns text
language plpgsql
set search_path = ''
as $$
declare
  stamp timestamptz := date_trunc('milliseconds', clock_timestamp());
  saved timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended('quit_answers:' || p_user::text, 0));
  if not exists (
    select 1 from public.consents
    where user_id = p_user and purpose = 'quit' and withdrawn_at is null
  ) then
    return 'no-consent';
  end if;

  if p_base is null then
    insert into public.quit_answers (user_id, answers, updated_at)
      values (p_user, p_answers, stamp)
      on conflict (user_id) do nothing
      returning updated_at into saved;
  else
    update public.quit_answers
      set answers = p_answers, updated_at = stamp
      where user_id = p_user and updated_at = p_base
      returning updated_at into saved;
  end if;

  if saved is null then
    return 'conflict';
  end if;
  return to_char(saved at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
end;
$$;

-- Erase the account's saved quit answers and take back its "quit" yes. The
-- row is deleted, not hidden. Returns true when there was a standing yes.
create or replace function public.forget_quit_answers(p_user uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  taken integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('quit_answers:' || p_user::text, 0));
  delete from public.quit_answers where user_id = p_user;
  update public.consents set withdrawn_at = now()
    where user_id = p_user and purpose = 'quit' and withdrawn_at is null;
  get diagnostics taken = row_count;
  return taken > 0;
end;
$$;

revoke all on function public.give_consent(uuid, text) from public, anon, authenticated;
revoke all on function public.save_quit_answers(uuid, jsonb, timestamptz) from public, anon, authenticated;
revoke all on function public.forget_quit_answers(uuid) from public, anon, authenticated;
grant execute on function public.give_consent(uuid, text) to service_role;
grant execute on function public.save_quit_answers(uuid, jsonb, timestamptz) to service_role;
grant execute on function public.forget_quit_answers(uuid) to service_role;

-- 4. A YES SENT WITH SIGN-UP --------------------------------------------------
-- The sign-up form sends `consent: '<wording id>'` when its box is ticked. The
-- value is whatever the client sent, so only a known wording id counts; any
-- other value is ignored and the account starts with no yes (it is asked later).
-- Otherwise unchanged from 20260917110000_timezone_source.sql.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  claimed text := new.raw_user_meta_data->>'timezone';
  known boolean := claimed is not null
    and exists (select 1 from pg_timezone_names where name = claimed);
  said text := new.raw_user_meta_data->>'consent';
begin
  insert into public.profiles (id, email, full_name, timezone, timezone_source)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', null),
    case when known then claimed else 'UTC' end,
    case when known then 'detected' else 'signup_default' end
  )
  on conflict (id) do nothing;

  if said is not null and exists (select 1 from public.consent_wordings w where w.id = said) then
    perform public.give_consent(new.id, said);
  end if;
  return new;
end;
$function$;

-- 5. NIGHTLY: ANSWERS OF SIGN-UPS NEVER CONFIRMED -------------------------------
-- The quit page's sign-up stores the answers at the tap, before the email is
-- confirmed (the confirming link often opens in another tab, where the open
-- tab's answers are out of reach). Not confirmed within 7 days: deleted.
select cron.schedule(
  'quit-answers-forget-unconfirmed',
  '20 3 * * *',
  $$delete from public.quit_answers q using auth.users u
    where u.id = q.user_id and u.email_confirmed_at is null and u.created_at < now() - interval '7 days'$$
);

notify pgrst, 'reload schema';
