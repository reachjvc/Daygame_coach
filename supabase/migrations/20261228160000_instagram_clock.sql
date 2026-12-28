-- The Instagram bot's own clock (his ask, 2026-12-28: comments that say QUIT are answered without him).
-- Undo: rollback/20261228160000_instagram_clock.down.sql
--
-- The notifications clock calls the site only when one of its own reminders is due, so the bot would almost never run.
-- This job calls the same address with the same secret (app/api/notifications/tick) and leaves that clock untouched.
-- Before the server has found the account's key: every ten minutes, to notice it. After that: every minute.

create or replace function public.instagram_bot_due(p_now timestamptz)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.instagram_bot where setting_hash is not null)
      or extract(minute from p_now)::integer % 10 = 0
$$;
revoke all on function public.instagram_bot_due(timestamptz) from public, anon, authenticated;
grant execute on function public.instagram_bot_due(timestamptz) to service_role;

create or replace function public.instagram_clock_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  token text;
begin
  if not public.instagram_bot_due(pg_catalog.now()) then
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
revoke all on function public.instagram_clock_tick() from public, anon, authenticated, service_role;

select cron.schedule('instagram-clock', '* * * * *', 'select public.instagram_clock_tick()');

notify pgrst, 'reload schema';
