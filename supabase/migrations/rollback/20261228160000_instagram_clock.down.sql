-- Undo 20261228160000_instagram_clock.sql: the bot's clock stops. No data is lost.
select cron.unschedule('instagram-clock');
drop function if exists public.instagram_clock_tick();
drop function if exists public.instagram_bot_due(timestamptz);
notify pgrst, 'reload schema';
