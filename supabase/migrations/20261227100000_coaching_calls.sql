-- Booking coaching calls on the site (his ask, 2026-12-26: "i think we should build our own booking tool for my
-- coaching calls"; "He has a "bank" of calls, and he books the first one immediately").
-- Undo: rollback/20261227100000_coaching_calls.down.sql
--
-- WHAT IS HERE
--   coaching_calls        one call: whose, when, what became of it
--   coaching_weekly_off   hours he is never free ("every Tuesday 9-15")
--   coaching_day_hours    one date's hour that differs from the week: off, or open after all
--   coaching_settings     one row: his video link. No link, no booking
--   coaching_applications gets extra calls he gives away, and when a "book your next call" email last went
--
-- THE RULES are worked out in src/coaching/calls/ (pure code, tested). The database holds only what two taps at the
-- same moment could break: two calls never overlap (with the break after each), at most N a day, one call ahead per
-- person, a bank never spent twice, and never in an hour he blocked. `coaching_book_call` takes one lock for
-- everybody, because there is one coach.
--
-- ACCESS. Row security on, NO policies, no rights for browsers: only the server, holding the service key.
-- KEPT HOW LONG. A call goes with its application (90 days, or a year once accepted) and with the account.

create table if not exists public.coaching_settings (
  only_row boolean primary key default true check (only_row),
  meet_link text check (meet_link ~ '^https://[^[:space:]]+$' and length(meet_link) between 12 and 320),
  updated_at timestamptz not null default now()
);

create table if not exists public.coaching_weekly_off (
  weekday smallint not null check (weekday between 1 and 7),
  hour smallint not null check (hour between 0 and 23),
  primary key (weekday, hour)
);

create table if not exists public.coaching_day_hours (
  day date not null,
  hour smallint not null check (hour between 0 and 23),
  off boolean not null,
  primary key (day, hour)
);

alter table public.coaching_applications
  add column if not exists extra_calls smallint not null default 0 check (extra_calls between 0 and 50),
  add column if not exists calls_until timestamptz,
  add column if not exists nudged_at timestamptz;

create table if not exists public.coaching_calls (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.coaching_applications (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('free', 'first', 'follow')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- the end plus his break: what the next call may not touch
  busy_until timestamptz not null,
  -- his own time zone, for the emails
  time_zone text not null check (length(time_zone) between 1 and 64),
  -- booked: on, or over and held. used: cancelled too late. returned: he gave it back.
  status text not null default 'booked' check (status in ('booked', 'used', 'moved', 'cancelled', 'returned')),
  -- the same event in both calendars after a move
  calendar_uid uuid not null default gen_random_uuid(),
  calendar_sequence integer not null default 0 check (calendar_sequence between 0 and 1000),
  day_reminder_at timestamptz,
  soon_reminder_at timestamptz,
  created_at timestamptz not null default now(),
  constraint coaching_calls_in_order check (starts_at < ends_at and ends_at <= busy_until),
  constraint coaching_calls_no_overlap exclude using gist (tstzrange(starts_at, busy_until) with &&) where (status = 'booked')
);

create index if not exists coaching_calls_application_idx on public.coaching_calls (application_id);
create index if not exists coaching_calls_user_idx on public.coaching_calls (user_id);
create index if not exists coaching_calls_starts_idx on public.coaching_calls (starts_at) where status = 'booked';

alter table public.coaching_settings enable row level security;
alter table public.coaching_weekly_off enable row level security;
alter table public.coaching_day_hours enable row level security;
alter table public.coaching_calls enable row level security;
revoke all on public.coaching_settings, public.coaching_weekly_off, public.coaching_day_hours, public.coaching_calls from anon, authenticated;

comment on table public.coaching_calls is
  'Booked coaching calls. Written only by the server. Service-role access only: RLS on, no policies.';
comment on table public.coaching_settings is
  'The coach''s video link, one row. Service-role access only: RLS on, no policies.';
comment on table public.coaching_weekly_off is
  'Hours (Copenhagen) the coach is never free. Service-role access only: RLS on, no policies.';
comment on table public.coaching_day_hours is
  'One date''s hour (Copenhagen) that differs from the week. Service-role access only: RLS on, no policies.';

-- Book a call, or move one (`p_replaces`). The server has already worked out that this time is on offer; this checks
-- again, under one lock, everything another tap could have changed since. `p_spent` is how many calls of this
-- application the server counted, so two tabs cannot spend the same one.
create or replace function public.coaching_book_call(
  p_application uuid, p_user uuid, p_kind text, p_starts timestamptz, p_ends timestamptz, p_busy_until timestamptz,
  p_time_zone text, p_spent integer, p_max_per_day integer, p_replaces uuid default null, p_move_before timestamptz default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  zone constant text := 'Europe/Copenhagen';
  old public.coaching_calls;
  made public.coaching_calls;
  refused text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('coaching_book_call'));

  if p_replaces is not null then
    select * into old from public.coaching_calls c
     where c.id = p_replaces and c.application_id = p_application and c.user_id = p_user
       and c.status = 'booked' and c.starts_at > p_move_before;
    if not found then
      return jsonb_build_object('result', 'late');
    end if;
  end if;

  -- Every check looks past the call being moved; it is only let go once all of them pass.
  if exists (select 1 from public.coaching_calls c
              where c.application_id = p_application and c.status = 'booked' and c.ends_at > pg_catalog.now()
                and c.id is distinct from old.id)
     or p_spent <> (select count(*) from public.coaching_calls c
                     where c.application_id = p_application and c.status in ('booked', 'used')
                       and (c.kind = 'free') = (p_kind = 'free') and c.id is distinct from old.id)
  then
    refused := 'already';
  elsif p_max_per_day <= (select count(*) from public.coaching_calls c
                           where c.status = 'booked' and c.id is distinct from old.id
                             and (c.starts_at at time zone zone)::date = (p_starts at time zone zone)::date)
     or exists (
       select 1 from generate_series(date_trunc('hour', p_starts at time zone zone),
                                     (p_ends at time zone zone) - interval '1 microsecond', interval '1 hour') as t(at)
        left join public.coaching_day_hours d on d.day = t.at::date and d.hour = extract(hour from t.at)
        left join public.coaching_weekly_off w on w.weekday = extract(isodow from t.at) and w.hour = extract(hour from t.at)
       where coalesce(d.off, w.hour is not null))
     or exists (
       select 1 from public.coaching_calls c
        where c.status = 'booked' and c.id is distinct from old.id
          and tstzrange(c.starts_at, c.busy_until) && tstzrange(p_starts, p_busy_until))
  then
    refused := 'taken';
  end if;
  if refused is not null then
    return jsonb_build_object('result', refused);
  end if;

  if old.id is not null then
    update public.coaching_calls c set status = 'moved' where c.id = old.id;
  end if;
  insert into public.coaching_calls (application_id, user_id, kind, starts_at, ends_at, busy_until, time_zone, calendar_uid, calendar_sequence)
  values (p_application, p_user, p_kind, p_starts, p_ends, p_busy_until, p_time_zone,
          coalesce(old.calendar_uid, gen_random_uuid()), coalesce(old.calendar_sequence + 1, 0))
  returning * into made;
  return jsonb_build_object('result', 'booked', 'call', to_jsonb(made));
end;
$$;

revoke execute on function public.coaching_book_call(uuid, uuid, text, timestamptz, timestamptz, timestamptz, text, integer, integer, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.coaching_book_call(uuid, uuid, text, timestamptz, timestamptz, timestamptz, text, integer, integer, uuid, timestamptz) to service_role;

-- One more call from him (1), or one that came back (0): either way at least 30 days from now to use it.
create or replace function public.coaching_give_call(p_application uuid, p_calls integer)
returns void
language sql
set search_path = ''
as $$
  update public.coaching_applications
     set extra_calls = extra_calls + p_calls,
         calls_until = greatest(calls_until, pg_catalog.now() + interval '30 days')
   where id = p_application and status = 'accepted' and p_calls in (0, 1);
$$;
revoke execute on function public.coaching_give_call(uuid, integer) from public, anon, authenticated;
grant execute on function public.coaching_give_call(uuid, integer) to service_role;

-- THE EMAIL CLOCK. Every 5 minutes, and only when a reminder may be due (or once an hour, for "book your next call"),
-- it calls the same address as the notifications clock, with the same secret (app/api/notifications/tick).
create or replace function public.coaching_clock_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  token text;
begin
  if not exists (
       select 1 from public.coaching_calls c
        where c.status = 'booked' and c.starts_at > pg_catalog.now()
          and ((c.soon_reminder_at is null and c.starts_at <= pg_catalog.now() + interval '2 hours')
            or (c.day_reminder_at is null and c.starts_at <= pg_catalog.now() + interval '24 hours')))
     and not (extract(minute from pg_catalog.now()) < 5
              and exists (select 1 from public.coaching_applications a where a.status = 'accepted'))
  then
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
revoke all on function public.coaching_clock_tick() from public, anon, authenticated, service_role;

select cron.schedule('coaching-clock', '*/5 * * * *', 'select public.coaching_clock_tick()');

-- Past dates in his calendar say nothing any more.
select cron.schedule('coaching-day-hours-forget-old', '40 3 * * *', $$delete from public.coaching_day_hours where day < current_date - 30$$);

notify pgrst, 'reload schema';
