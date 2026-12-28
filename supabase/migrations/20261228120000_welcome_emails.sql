-- The welcome email: one to every new account, within a minute or two of confirming its address (his ask, 2026-12-28:
-- "tell me what i need to do to actually make sure it is always sent").
-- Undo: rollback/20261228120000_welcome_emails.down.sql
--
-- HOW IT IS ALWAYS SENT. Nothing is sent from the sign-up page itself, where a closed tab or a busy mail service would
-- lose it. The database's minute clock (`notifications-clock`) asks who has not had it, and calls the site to send.
-- A try that fails is made again: after 5 minutes, then 10, 15 and so on, at most an hour apart, for 30 days.
--
-- WHAT A ROW IS. An account the site has tried to welcome: how many tries, when the next may be, when it went. No
-- address and no text. `skipped` marks accounts that were here before this email existed: they never get it.
--
-- ACCESS. Row security on, NO policies, no rights for browsers: only the server and the clock.

create table if not exists public.welcome_emails (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tries integer not null default 0 check (tries >= 0),
  next_try_at timestamptz not null default now(),
  sent_at timestamptz,
  skipped boolean not null default false,
  constraint welcome_emails_skipped_is_not_sent check (not (skipped and sent_at is not null))
);

alter table public.welcome_emails enable row level security;
revoke all on public.welcome_emails from anon, authenticated;

comment on table public.welcome_emails is
  'Who has had the welcome email, and the tries so far. Written only by the server. Service-role access only: RLS on, no policies.';

insert into public.welcome_emails (user_id, skipped)
select id, true from auth.users where email_confirmed_at is not null
on conflict (user_id) do nothing;

-- WHO IS WAITING. Confirmed in the last 30 days, not sent, not skipped, and the next try is due. The hidden copy-space
-- accounts (src/db/planSandbox.ts) have an address nobody can receive at, so they are left out.
create or replace function public.welcome_emails_due(p_limit integer)
returns table (user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
    from auth.users as u
    left join public.welcome_emails as w on w.user_id = u.id
   where u.email_confirmed_at > pg_catalog.now() - interval '30 days'
     and u.email is not null
     and u.email <> ''
     and u.email not like '%.invalid'
     and (w.user_id is null or (w.sent_at is null and not w.skipped and w.next_try_at <= pg_catalog.now()))
   order by u.email_confirmed_at, u.id
   limit greatest(coalesce(p_limit, 0), 0)
$$;
revoke all on function public.welcome_emails_due(integer) from public, anon, authenticated;
grant execute on function public.welcome_emails_due(integer) to service_role;

-- TAKE THE NEXT ONES. The try is written down before the email goes, so two clock calls at once never take the same
-- person, and a server that stops halfway only delays the next try.
create or replace function public.welcome_emails_claim(p_limit integer)
returns table (user_id uuid, email text)
language sql
security definer
set search_path = ''
as $$
  with taken as (
    insert into public.welcome_emails as w (user_id, tries, next_try_at)
    select d.user_id, 1, pg_catalog.now() + interval '5 minutes'
      from public.welcome_emails_due(p_limit) as d
    on conflict (user_id) do update
       set tries = w.tries + 1,
           next_try_at = pg_catalog.now() + least((w.tries + 1) * interval '5 minutes', interval '1 hour')
     where w.sent_at is null and not w.skipped and w.next_try_at <= pg_catalog.now()
    returning w.user_id
  )
  select u.id, u.email::text from taken join auth.users as u on u.id = taken.user_id
$$;
revoke all on function public.welcome_emails_claim(integer) from public, anon, authenticated;
grant execute on function public.welcome_emails_claim(integer) to service_role;

-- THE ALARM'S QUESTION: has somebody waited more than two hours?
create or replace function public.welcome_emails_late()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from auth.users as u
      left join public.welcome_emails as w on w.user_id = u.id
     where u.email_confirmed_at between pg_catalog.now() - interval '30 days' and pg_catalog.now() - interval '2 hours'
       and u.email is not null
       and u.email <> ''
       and u.email not like '%.invalid'
       and (w.user_id is null or (w.sent_at is null and not w.skipped))
  )
$$;
revoke all on function public.welcome_emails_late() from public, anon, authenticated;
grant execute on function public.welcome_emails_late() to service_role;

-- The clock: 20261110130000_council_week_and_reminder.sql's version, with only the gate widened to the welcome email.
create or replace function public.notifications_clock_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  token text;
begin
  if not exists (select 1 from public.audit_pings_due(1)) and not exists (select 1 from public.audit_ends_due(1)) and not public.timetrack_alert_due() and not exists (select 1 from public.plan_reviews_due(1)) and not exists (select 1 from public.council_reminders_due(1)) and not exists (select 1 from public.welcome_emails_due(1)) then
    return null;
  end if;

  select decrypted_secret into target from vault.decrypted_secrets where name = 'notifications_clock_url';
  select decrypted_secret into token from vault.decrypted_secrets where name = 'notifications_clock_secret';
  if target is null or token is null or target not like 'https://%' then
    return null;
  end if;

  return net.http_post(
    url := target,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || token),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
end
$$;

revoke all on function public.notifications_clock_tick() from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
