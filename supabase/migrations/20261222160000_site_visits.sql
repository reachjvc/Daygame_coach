-- The visitor dashboard: how people move through the site (his ask, 2026-12-22: "how many went to the site, how many
-- walked through each step, how long it took, where they got stuck").
-- Undo: rollback/20261222160000_site_visits.down.sql
--
-- WHAT A ROW IS. One visit: one open tab of the quit tool, or one tab of the rest of the site. Its id is a random
-- number the page makes and keeps in memory only (never in a cookie or the phone's storage), so it ends when the tab
-- closes. No IP address, no browser string, no account id, no answer the visitor typed or picked (only which habit), and the start time
-- only to the hour. A browser that asks not to be tracked (Global Privacy Control, Do Not Track) sends nothing.
-- The law check of 2026-12-22 (Danish cookie order §3, the 2025 Datatilsynet/Digst guide p.9, EDPB 2/2023 ¶33) reads
-- even own statistics as needing a yes. His note (22 Dec): "I would prefer to just store it, but lets check it
-- thoroughly". So it counts without asking, inside these limits
-- (~/research/private-docs/business/data-protection.md).
-- `steps` is a compact log, one line per step: "ms|kind|tool|place|what" (ms since the tab opened). Kinds:
--   s  a screen shown (place = the screen's key, e.g. "ans:calm")     b  went Back
--   x  tapped Next while it was still grey                             h  tab hidden (left, or switched app)
--   v  tab visible again                                               o  the screen was taller than the phone
--   a  an action (what = e.g. "sos:breathe", "save:phone", "signup")  p  a page of the rest of the site
-- The server builds the lines from checked parts (src/visits/events.ts); the column refuses anything else.
--
-- WHY ONE ROW PER VISIT. The database is on the Free plan (500 MB for everything; 348 MB used on 2026-12-22). A row
-- per step would fill it. A visit is about 0.5 KB.
--
-- ACCESS. Row security on, NO policies, no rights for the public or logged-in roles: only the server, holding the
-- service key, writes (`/api/visits`, through `site_visit_add`) or reads (the dashboard). Same setting as
-- `error_reports`.
--
-- A CEILING, BY BYTES. The route is open to anyone, so `site_visit_add` takes nothing once the table (with its index
-- and overflow storage) passes 30 MB, and no NEW visit past 2,000 in the last hour. One visit holds at most 4,000
-- characters (about 150 steps; a long walk through every tool is about half that). Space freed by the nightly delete
-- is used again, so the table stays near its size. The dashboard shows how full it is (`site_visits_bytes`).
--
-- KEPT HOW LONG. Step by step for 30 days, then only as daily totals (`site_daily_visits`, `site_daily_screens`),
-- nightly. Claude's pick, sized to the Free plan; written in data-protection.md.

create table if not exists public.site_visits (
  id uuid primary key,
  kind text not null check (kind in ('quit', 'site')),
  -- Rounded down to the hour, so a visit cannot be matched to an account by the minute it signed up.
  started_at timestamptz not null default date_trunc('hour', now()) check (started_at = date_trunc('hour', started_at)),
  src text check (src ~ '^[a-z0-9-]{1,20}$'),
  ref text check (ref ~ '^[a-z0-9.-]{1,60}$'),
  device text check (device in ('phone', 'tablet', 'computer')),
  country text check (country ~ '^[A-Z]{2}$'),
  addiction text check (addiction ~ '^[a-z]{1,20}$'),
  steps text not null default '' check (
    length(steps) <= 4000
    and steps ~ '^([0-9]{1,8}\|[sbxhvoap]\|[a-z0-9]{0,20}\|[a-z0-9/_:.-]{0,80}\|[a-z0-9_:-]{0,40}\n)*$'
  )
);

create index if not exists site_visits_started_idx on public.site_visits (started_at desc);

alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

comment on table public.site_visits is
  'Visitor dashboard: one row per anonymous visit (random in-memory id, no IP, no answers), its steps as a compact log. Service-role access only: RLS on, no policies.';

-- ADD STEPS TO A VISIT (one call per batch the page sends). A new id starts a visit; a known one gets the lines
-- appended, while it is of the same kind, under a day old and under 4,000 characters. Where the visit came from is
-- kept from its first batch; the habit picked is the latest. False when the batch was dropped (the table is full,
-- the hour's new visits are used up, or the visit is full).
create or replace function public.site_visit_add(
  p_id uuid, p_kind text, p_src text, p_ref text, p_device text, p_country text, p_addiction text, p_steps text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  if pg_catalog.pg_total_relation_size('public.site_visits') > 30 * 1024 * 1024 then
    return false;
  end if;

  update public.site_visits as v
     set steps = v.steps || p_steps,
         addiction = coalesce(p_addiction, v.addiction)
   where v.id = p_id
     and v.kind = p_kind
     and v.started_at > pg_catalog.now() - interval '25 hours'
     and length(v.steps) + length(p_steps) <= 4000;
  if found then
    return true;
  end if;
  if exists (select 1 from public.site_visits where id = p_id) then
    return false; -- full, too old, or another kind: dropped
  end if;

  select count(*) into recent
    from (select 1 from public.site_visits
           where started_at >= pg_catalog.date_trunc('hour', pg_catalog.now()) - interval '1 hour'
           limit 2000) as r;
  if recent >= 2000 then
    return false;
  end if;

  -- Two first batches at the same instant: the second one's lines are appended, not lost.
  insert into public.site_visits as v (id, kind, src, ref, device, country, addiction, steps)
  values (p_id, p_kind, p_src, p_ref, p_device, p_country, p_addiction, p_steps)
  on conflict (id) do update set steps = v.steps || excluded.steps
   where v.kind = excluded.kind and length(v.steps) + length(excluded.steps) <= 4000;
  return true;
end;
$$;

revoke execute on function public.site_visit_add(uuid, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.site_visit_add(uuid, text, text, text, text, text, text, text) to service_role;

-- How full the table is, in bytes, for the dashboard.
create or replace function public.site_visits_bytes()
returns bigint
language sql
security definer
set search_path = ''
as $$ select pg_catalog.pg_total_relation_size('public.site_visits') $$;

revoke execute on function public.site_visits_bytes() from public, anon, authenticated;
grant execute on function public.site_visits_bytes() to service_role;

-- DAILY TOTALS, kept after the visits themselves are gone. '' stands for "not known".
create table if not exists public.site_daily_visits (
  day date not null,
  kind text not null,
  src text not null default '',
  ref text not null default '',
  device text not null default '',
  country text not null default '',
  addiction text not null default '',
  visits integer not null check (visits >= 0),
  primary key (day, kind, src, ref, device, country, addiction)
);

create table if not exists public.site_daily_screens (
  day date not null,
  addiction text not null default '',
  tool text not null default '',
  place text not null,
  reached integer not null check (reached >= 0),
  left_here integer not null check (left_here >= 0),
  primary key (day, addiction, tool, place)
);

alter table public.site_daily_visits enable row level security;
alter table public.site_daily_screens enable row level security;
revoke all on public.site_daily_visits from anon, authenticated;
revoke all on public.site_daily_screens from anon, authenticated;

-- NIGHTLY: visits past 30 days become daily totals, then go.
create or replace function public.site_visits_roll_up()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cutoff timestamptz := pg_catalog.now() - interval '30 days';
begin
  insert into public.site_daily_visits as d (day, kind, src, ref, device, country, addiction, visits)
  select (started_at at time zone 'Europe/Copenhagen')::date, kind, coalesce(src, ''), coalesce(ref, ''), coalesce(device, ''), coalesce(country, ''),
         coalesce(addiction, ''), count(*)
    from public.site_visits
   where started_at < cutoff
   group by 1, 2, 3, 4, 5, 6, 7
  on conflict (day, kind, src, ref, device, country, addiction) do update set visits = d.visits + excluded.visits;

  with old as (
    select id, (started_at at time zone 'Europe/Copenhagen')::date as day, coalesce(addiction, '') as addiction, steps
      from public.site_visits where started_at < cutoff and kind = 'quit'
  ), shown as (
    select o.id, o.day, o.addiction,
           split_part(line, '|', 1)::bigint as ms, split_part(line, '|', 3) as tool, split_part(line, '|', 4) as place
      from old o, pg_catalog.string_to_table(o.steps, E'\n') as line
     where split_part(line, '|', 2) = 's'
  ), last_shown as (
    select distinct on (id) id, tool, place from shown order by id, ms desc
  )
  insert into public.site_daily_screens as d (day, addiction, tool, place, reached, left_here)
  select s.day, s.addiction, s.tool, s.place, count(distinct s.id),
         count(distinct s.id) filter (where l.id is not null)
    from shown s
    left join last_shown l on l.id = s.id and l.tool = s.tool and l.place = s.place
   group by 1, 2, 3, 4
  on conflict (day, addiction, tool, place) do update
    set reached = d.reached + excluded.reached, left_here = d.left_here + excluded.left_here;

  delete from public.site_visits where started_at < cutoff;
end;
$$;

revoke execute on function public.site_visits_roll_up() from public, anon, authenticated;

select cron.schedule('site-visits-roll-up', '35 3 * * *', $$select public.site_visits_roll_up()$$);

notify pgrst, 'reload schema';
