-- ============================================================================
-- PROCRASTINATION EXPLORATION: ONE MARK EACH TIME YOU WANT TO STOP WORKING.
--
-- The owner (2026-12-16): mark whenever he wants to stop working, with a
-- reason; tapping a reason again counts another mark; each mark records the
-- Time Log task that was running.
--
-- One new table. A "reason" is not a row of its own: the reasons on screen are
-- the marks grouped by their wording, so a mistyped reason disappears when its
-- one mark is undone. The task is a copy taken by the server when the mark is
-- saved (the Time Log entry's id, description and project name), so renaming or
-- deleting the entry later does not change what was going on at the time.
-- Nothing existing is changed.
--
-- The way back: supabase/migrations/rollback/20261216120000_procrastination_marks.down.sql
-- (DESTRUCTIVE: deletes every mark).
-- ============================================================================

create table if not exists public.procrastination_marks (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (length(btrim(reason)) between 1 and 200),
  marked_at timestamptz not null default now(),
  time_entry_id text check (time_entry_id is null or length(time_entry_id) <= 200),
  task text check (task is null or length(task) <= 2000),
  project text check (project is null or length(project) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists procrastination_marks_owner_time on public.procrastination_marks (user_id, marked_at desc);

-- Row security: the owner reads, adds and removes their own marks. No update:
-- a mark is never edited, only undone.
alter table public.procrastination_marks enable row level security;

drop policy if exists procrastination_marks_select_own on public.procrastination_marks;
create policy procrastination_marks_select_own on public.procrastination_marks for select using (auth.uid() = user_id);
drop policy if exists procrastination_marks_insert_own on public.procrastination_marks;
create policy procrastination_marks_insert_own on public.procrastination_marks for insert with check (auth.uid() = user_id);
drop policy if exists procrastination_marks_delete_own on public.procrastination_marks;
create policy procrastination_marks_delete_own on public.procrastination_marks for delete using (auth.uid() = user_id);

-- TRUNCATE ignores row security (tests/integration/db/clientPrivileges).
revoke truncate on public.procrastination_marks from anon, authenticated;

notify pgrst, 'reload schema';
