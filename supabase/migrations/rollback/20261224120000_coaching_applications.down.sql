-- Undo 20261224120000_coaching_applications.sql. Drops the table and every application in it
-- (back up the rows first if any real ones exist: they hold people's emails and health answers).
select cron.unschedule('coaching-applications-forget-old')
  where exists (select 1 from cron.job where jobname = 'coaching-applications-forget-old');
drop table if exists public.coaching_applications;
drop function if exists public.coaching_applications_ceiling();
