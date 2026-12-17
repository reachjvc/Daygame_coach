-- ============================================================================
-- THE WAY BACK FROM 20261218100000_save_with_consent.sql.
--
-- DESTRUCTIVE: DELETES EVERY RECORDED YES (consents) AND THE WORDINGS.
-- Run only on the owner's word. The schema returns to 20261217100000_quit_answers.sql
-- (visitor column, one-owner check, claim function, nightly visitor clean-up);
-- the visitor rows themselves are gone for good. The old page code needs them back too.
-- ============================================================================

select cron.unschedule('quit-answers-forget-unconfirmed')
  where exists (select 1 from cron.job where jobname = 'quit-answers-forget-unconfirmed');

-- handle_new_user as in 20260917110000_timezone_source.sql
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
  return new;
end;
$function$;

drop function if exists public.forget_quit_answers(uuid);
drop function if exists public.save_quit_answers(uuid, jsonb, timestamptz);
drop function if exists public.give_consent(uuid, text);
drop table if exists public.consents;
drop table if exists public.consent_wordings;

alter table public.quit_answers alter column user_id drop not null;
alter table public.quit_answers add column if not exists visitor_id uuid unique;
alter table public.quit_answers
  add constraint quit_answers_one_owner check ((visitor_id is null) <> (user_id is null));

-- As in 20261217100000_quit_answers.sql:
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
