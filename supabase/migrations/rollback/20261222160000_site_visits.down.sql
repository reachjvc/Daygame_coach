-- Undo 20261222160000_site_visits.sql. Drops the visitor tables and every count in them (anonymous; nothing personal).
select cron.unschedule('site-visits-roll-up')
  where exists (select 1 from cron.job where jobname = 'site-visits-roll-up');
drop function if exists public.site_visits_roll_up();
drop function if exists public.site_visit_add(uuid, text, text, text, text, text, text, text);
drop table if exists public.site_visits;
drop table if exists public.site_daily_visits;
drop table if exists public.site_daily_screens;
drop function if exists public.site_visits_ceiling();
