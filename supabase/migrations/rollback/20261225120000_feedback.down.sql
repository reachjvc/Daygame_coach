-- Undo 20261225120000_feedback.sql. Drops the feedback table and every note in it.
select cron.unschedule('feedback-forget-old')
  where exists (select 1 from cron.job where jobname = 'feedback-forget-old');
drop function if exists public.feedback_forget_old();
drop table if exists public.feedback;
drop function if exists public.feedback_ceiling();
