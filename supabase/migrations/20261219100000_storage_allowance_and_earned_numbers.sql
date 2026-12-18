-- A storage allowance per person, a daily size signal, and earned numbers made system-only.
-- The owner's yes: 2026-12-19 ("fix the rest").
-- Undo: rollback/20261219100000_storage_allowance_and_earned_numbers.down.sql
--
-- 1. A STORAGE ALLOWANCE PER PERSON.
--    The database is on Supabase's Free plan: 500 MB for everything, and a full database stops
--    every save on the site. Row security decides WHOSE rows a person may write, not how much.
--    So every table a signed-in person may write to now counts the bytes of each row against
--    its owner in `user_storage`, and a write from a signed-in client that would take its
--    owner past the allowance is refused (SQLSTATE 54000, program_limit_exceeded).
--    - The allowance is 10 MB per person (`user_storage_allowance()`). The heaviest real
--      account holds about 2.1 MB after a year of daily use (checked 2026-12-18).
--    - Only a write that GROWS the total can be refused: deleting or shortening always works,
--      so a full account can always make room.
--    - The server key (service_role), the nightly jobs and migrations are counted but never
--      refused: a refusal there would break a job, not stop a person.
--    - Each table names its owner column. `workout_sets` has none; its owner is the owner of
--      its `workout_logs` row.
--    - The count is the row's stored size (`pg_column_size` of the row as kept, after
--      compression). Indexes come on top, so the disk share per person is roughly two to three
--      times the counted bytes.
--    - The running count can drift (a set deleted together with its workout is not found
--      once the workout row is gone). `recount_user_storage()` rebuilds every count from the
--      tables themselves; it runs now and every night at 03:40.
--    - A new table that people write to must call `attach_storage_count`; the test
--      `storageAllowanceCatalog.integration.test.ts` fails until it does.
--
-- 2. A DAILY SIZE SIGNAL.
--    `storage_needs_attention()` answers one yes/no: is the database past 400 MB, or is any
--    person past 80% of the allowance? Only the server key may ask it. The site's public
--    `/api/healthz/storage` passes the answer on as one word; a daily job in the owner's
--    private backup repository asks that page and opens an issue assigned to him when the
--    answer is not "ok".
--
-- 3. EARNED NUMBERS ARE SYSTEM-ONLY.
--    `profiles.xp`, `level` and `scenarios_completed` are earned numbers. Nothing in the app
--    writes them today (checked 2026-12-19); a later feature writes them with the server key.

-- 1 -------------------------------------------------------------------------------------------
create table if not exists public.user_storage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  bytes bigint not null default 0,
  updated_at timestamptz not null default now()
);
-- Deleting an account deletes this row with the rest. The rows deleted with it only ever
-- UPDATE this count (a delete never inserts one), so the order of the deletion does not matter.
alter table public.user_storage enable row level security;
revoke all on public.user_storage from public, anon, authenticated;
grant select on public.user_storage to service_role;

create table if not exists public.user_storage_tables (
  table_name text primary key,
  owner_column text not null,
  parent_table text
);
alter table public.user_storage_tables enable row level security;
revoke all on public.user_storage_tables from public, anon, authenticated;
grant select on public.user_storage_tables to service_role;

create or replace function public.user_storage_allowance()
returns bigint
language sql
immutable
set search_path = ''
as $$ select (10 * 1024 * 1024)::bigint $$;

-- The owner of a row: its own column, or (with a parent table) the `user_id` of the parent row
-- that column points to.
create or replace function public.storage_owner(row_data jsonb, owner_column text, parent_table text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  key text := row_data ->> owner_column;
  owner uuid;
begin
  if key is null then
    return null;
  end if;
  if parent_table is null then
    return key::uuid;
  end if;
  execute format('select user_id from public.%I where id = $1', parent_table) into owner using key::uuid;
  return owner;
end
$$;
revoke all on function public.storage_owner(jsonb, text, text) from public, anon, authenticated, service_role;

create or replace function public.count_user_storage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_column text := tg_argv[0];
  parent_table text := nullif(tg_argv[1], '');
  new_owner uuid;
  old_owner uuid;
  new_size bigint := 0;
  old_size bigint := 0;
  grow bigint;
  total bigint;
begin
  if tg_op <> 'DELETE' then
    new_owner := public.storage_owner(to_jsonb(new), owner_column, parent_table);
    new_size := pg_catalog.pg_column_size(new);
  end if;
  if tg_op <> 'INSERT' then
    old_owner := public.storage_owner(to_jsonb(old), owner_column, parent_table);
    old_size := pg_catalog.pg_column_size(old);
  end if;

  -- What leaves the old owner (a delete, or a row that changed owner).
  if old_owner is not null and old_owner is distinct from new_owner then
    update public.user_storage
       set bytes = greatest(bytes - old_size, 0), updated_at = pg_catalog.now()
     where user_id = old_owner;
    old_size := 0;
  elsif old_owner is null then
    -- A row that had no owner (a template's NULL user_id) was never counted.
    old_size := 0;
  end if;

  if new_owner is null then
    return null;
  end if;

  grow := new_size - old_size;
  if grow <= 0 then
    update public.user_storage
       set bytes = greatest(bytes + grow, 0), updated_at = pg_catalog.now()
     where user_id = new_owner;
    return null;
  end if;

  insert into public.user_storage as s (user_id, bytes) values (new_owner, grow)
  on conflict (user_id) do update set bytes = s.bytes + excluded.bytes, updated_at = pg_catalog.now()
  returning s.bytes into total;

  if total > public.user_storage_allowance()
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'user_storage: this account has used its % MB of storage',
      public.user_storage_allowance() / (1024 * 1024)
      using errcode = '54000';
  end if;
  return null;
end
$$;
revoke all on function public.count_user_storage() from public, anon, authenticated, service_role;

-- Puts the count on one table and records how to find its owner, for the nightly recount.
create or replace function public.attach_storage_count(target text, owner_column text, parent_table text default null)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('drop trigger if exists zz_count_user_storage on public.%I', target);
  execute format(
    'create trigger zz_count_user_storage after insert or update or delete on public.%I '
    'for each row execute function public.count_user_storage(%L, %L)',
    target, owner_column, coalesce(parent_table, ''));
  insert into public.user_storage_tables (table_name, owner_column, parent_table)
  values (target, owner_column, parent_table)
  on conflict (table_name) do update set owner_column = excluded.owner_column, parent_table = excluded.parent_table;
end
$$;
revoke all on function public.attach_storage_count(text, text, text) from public, anon, authenticated, service_role;

-- Rebuilds every count from the tables themselves.
create or replace function public.recount_user_storage()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  parts text[] := '{}';
begin
  for t in select * from public.user_storage_tables order by table_name loop
    if t.parent_table is null then
      parts := parts || format('select %I::uuid as owner, pg_column_size(r.*)::bigint as size from public.%I r',
                               t.owner_column, t.table_name);
    else
      parts := parts || format('select p.user_id as owner, pg_column_size(r.*)::bigint as size from public.%I r '
                               'join public.%I p on p.id = r.%I', t.table_name, t.parent_table, t.owner_column);
    end if;
  end loop;

  create temporary table storage_truth on commit drop as select null::uuid as owner, 0::bigint as size limit 0;
  if array_length(parts, 1) > 0 then
    execute 'insert into storage_truth ' || array_to_string(parts, ' union all ');
  end if;

  insert into public.user_storage as s (user_id, bytes, updated_at)
  select owner, sum(size), pg_catalog.now() from storage_truth
   where owner in (select id from auth.users) group by owner
  on conflict (user_id) do update set bytes = excluded.bytes, updated_at = excluded.updated_at;

  delete from public.user_storage s
   where not exists (select 1 from storage_truth st where st.owner = s.user_id);
  drop table storage_truth;
end
$$;
revoke all on function public.recount_user_storage() from public, anon, authenticated, service_role;

-- Every table a signed-in person may write to, by its row security rules.
do $$
declare
  t record;
begin
  for t in
    select distinct c.relname as name,
           exists (select 1 from pg_attribute a
                    where a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped) as has_user_id
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
      join pg_policies p on p.schemaname = 'public' and p.tablename = c.relname
     where c.relkind = 'r'
       and p.cmd in ('INSERT', 'UPDATE', 'ALL')
       and p.roles && array['public', 'authenticated', 'anon']::name[]
     order by 1
  loop
    if t.name = 'profiles' then
      perform public.attach_storage_count('profiles', 'id');
    elsif t.name = 'workout_sets' then
      perform public.attach_storage_count('workout_sets', 'log_id', 'workout_logs');
    elsif t.has_user_id then
      perform public.attach_storage_count(t.name, 'user_id');
    else
      raise exception 'user_storage: % takes writes from people but has no user_id; name its owner here', t.name;
    end if;
  end loop;
end
$$;

select public.recount_user_storage();

select cron.schedule('user-storage-recount', '40 3 * * *', 'select public.recount_user_storage()');

-- 2 -------------------------------------------------------------------------------------------
create or replace function public.storage_needs_attention()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.pg_database_size(pg_catalog.current_database()) > 400 * 1024 * 1024
      or exists (select 1 from public.user_storage
                  where bytes > public.user_storage_allowance() * 8 / 10)
$$;
revoke all on function public.storage_needs_attention() from public, anon, authenticated;
grant execute on function public.storage_needs_attention() to service_role;

-- 3 -------------------------------------------------------------------------------------------
revoke update (xp, level, scenarios_completed) on public.profiles from authenticated, anon;

notify pgrst, 'reload schema';
