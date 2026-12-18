-- Undo of 20261219100000_storage_allowance_and_earned_numbers.sql.
-- Removes the storage allowance and the size signal, and gives people back the right to write
-- their own xp, level and scenarios_completed. Deletes no data of anybody's.

select cron.unschedule('user-storage-recount')
 where exists (select 1 from cron.job where jobname = 'user-storage-recount');

do $$
declare
  t record;
begin
  for t in select table_name from public.user_storage_tables loop
    execute format('drop trigger if exists zz_count_user_storage on public.%I', t.table_name);
  end loop;
end
$$;

drop function if exists public.storage_needs_attention();
drop function if exists public.recount_user_storage();
drop function if exists public.attach_storage_count(text, text, text);
drop function if exists public.count_user_storage();
drop function if exists public.storage_owner(jsonb, text, text);
drop function if exists public.user_storage_allowance();
drop table if exists public.user_storage_tables;
drop table if exists public.user_storage;

grant update (xp, level, scenarios_completed) on public.profiles to authenticated;

notify pgrst, 'reload schema';
