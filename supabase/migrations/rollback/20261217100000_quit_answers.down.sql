-- ============================================================================
-- THE WAY BACK FROM 20261217100000_quit_answers.sql.
--
-- DESTRUCTIVE: DELETES EVERY SAVED "TOOLS FOR QUITTING" ANSWER.
-- Run only on the owner's word.
-- ============================================================================

select cron.unschedule('quit-answers-forget-visitors') where exists (select 1 from cron.job where jobname = 'quit-answers-forget-visitors');
drop function if exists public.claim_quit_answers(uuid, uuid);
drop table if exists public.quit_answers;

notify pgrst, 'reload schema';
