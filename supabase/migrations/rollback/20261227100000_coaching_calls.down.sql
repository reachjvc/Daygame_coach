-- Undo 20261227100000_coaching_calls.sql. DELETES every booked call and his blocked hours: export them first.
select cron.unschedule('coaching-clock') where exists (select 1 from cron.job where jobname = 'coaching-clock');
select cron.unschedule('coaching-day-hours-forget-old') where exists (select 1 from cron.job where jobname = 'coaching-day-hours-forget-old');
drop function if exists public.coaching_clock_tick();
drop function if exists public.coaching_give_call(uuid, integer);
drop function if exists public.coaching_book_call(uuid, uuid, text, timestamptz, timestamptz, timestamptz, text, integer, integer, uuid, timestamptz);
drop table if exists public.coaching_calls, public.coaching_day_hours, public.coaching_weekly_off, public.coaching_settings;
alter table public.coaching_applications drop column if exists extra_calls, drop column if exists calls_until, drop column if exists nudged_at;
notify pgrst, 'reload schema';
