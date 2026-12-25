-- Undo 20261225180000_coaching_payments.sql. Drops the table and every payment record in it: export real payments
-- first, bookkeeping law wants them kept.
select cron.unschedule('coaching-payments-forget-old');
drop table if exists public.coaching_payments;
notify pgrst, 'reload schema';
