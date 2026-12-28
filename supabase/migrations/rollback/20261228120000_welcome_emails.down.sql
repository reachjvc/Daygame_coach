-- Undo 20261228120000_welcome_emails.sql: the clock's earlier version back, then the functions and the table.
-- Forgets who has had the email: putting the migration back marks every account of that moment as skipped.

create or replace function public.notifications_clock_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  token text;
begin
  if not exists (select 1 from public.audit_pings_due(1)) and not exists (select 1 from public.audit_ends_due(1)) and not public.timetrack_alert_due() and not exists (select 1 from public.plan_reviews_due(1)) and not exists (select 1 from public.council_reminders_due(1)) then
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

revoke all on function public.notifications_clock_tick() from public, anon, authenticated, service_role;

drop function if exists public.welcome_emails_late();
drop function if exists public.welcome_emails_claim(integer);
drop function if exists public.welcome_emails_due(integer);
drop table if exists public.welcome_emails;

notify pgrst, 'reload schema';
