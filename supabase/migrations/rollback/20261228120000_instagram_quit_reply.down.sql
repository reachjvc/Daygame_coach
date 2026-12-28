-- Undo 20261228120000_instagram_quit_reply.sql. The bot forgets who it answered: remove INSTAGRAM_ACCESS_TOKEN first.
select cron.unschedule('instagram-replies-forget-old');
drop table if exists public.instagram_replies;
drop table if exists public.instagram_bot;
notify pgrst, 'reload schema';
