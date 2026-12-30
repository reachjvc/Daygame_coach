-- Undo 20261230150000_plan_engine_tables.sql. Run AFTER undoing 20261230150200 and 20261230150100, in that order.
--
-- THIS LOSES DATA. Export first, and ask the owner:
--   * life_plan_snapshots (the automatic copies) goes with its table;
--   * archived rows (parts a person removed) come back as live rows when the column goes. Deleting them first keeps them
--     gone, but once 20261230150100 is undone the ticks, numbers and ratings of a removed part go with it:
--       delete from public.life_plan_goals where archived_at is not null;  (and the same for the other five tables)
--     Rows archived by the engine have positions above 1,000,000 and local ids ending in .x.<hex>.
begin;

drop table if exists public.life_plan_applied_changes;
drop table if exists public.life_plan_snapshots;


-- policies back to the bare form
do $$
declare p record; stmt text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check from pg_policies
     where schemaname = 'public' and tablename like 'life\_plan\_%'
       and (coalesce(qual,'') like '%SELECT auth.uid()%' or coalesce(with_check,'') like '%SELECT auth.uid()%')
  loop
    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if p.qual is not null then stmt := stmt || ' using (' || replace(replace(p.qual, '( SELECT auth.uid() AS uid)', 'auth.uid()'), '(SELECT auth.uid())', 'auth.uid()') || ')'; end if;
    if p.with_check is not null then stmt := stmt || ' with check (' || replace(replace(p.with_check, '( SELECT auth.uid() AS uid)', 'auth.uid()'), '(SELECT auth.uid())', 'auth.uid()') || ')'; end if;
    execute stmt;
  end loop;
end $$;

alter table public.life_plan_nodes         drop column if exists archived_at;
alter table public.life_plan_areas         drop column if exists archived_at;
alter table public.life_plan_goals         drop column if exists archived_at;
alter table public.life_plan_routines      drop column if exists archived_at;
alter table public.life_plan_routine_steps drop column if exists archived_at;
alter table public.life_plan_values        drop column if exists archived_at;
drop sequence if exists public.life_plan_archive_slot;

-- indexes
do $$
declare r record;
begin
  for r in select indexname from pg_indexes where schemaname='public' and tablename like 'life\_plan\_%'
     and (indexname like 'idx\_life\_plan\_%\_user' or indexname in (
      'idx_life_plan_answers_plan','idx_life_plan_north_stars_plan','idx_life_plan_experiences_plan','idx_life_plan_fields_plan',
      'idx_life_plan_sub_steps_plan','idx_life_plan_values_plan','idx_life_plan_routines_plan','idx_life_plan_goal_feeds_target',
      'idx_life_plan_goal_serves_area','idx_life_plan_routine_serves_area','idx_life_plan_step_serves_goal','idx_life_plan_season_areas_area',
      'idx_life_plan_season_goals_goal','idx_life_plan_values_area','idx_life_plan_values_goal','idx_life_plan_day_ticks_node',
      'idx_life_plan_day_ratings_area','idx_life_plan_experiences_area','idx_life_plan_experiences_goal','idx_life_plan_routines_area',
      'idx_life_plan_fields_target','idx_life_plan_sub_steps_target','idx_life_plan_seasons_focus'))
  loop execute format('drop index if exists public.%I', r.indexname); end loop;
end $$;

commit;
