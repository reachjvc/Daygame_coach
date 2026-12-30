-- THE NEW SAVE ENGINE, PART 1: TABLES, ARCHIVING, INDEXES (Plans/plan-in-steps.md, Phase 5.2).
--
-- Additive only. Today's /plan keeps working: it uses the same routes and the
-- same save function, and the function (part 2) turns its removals into
-- archive stamps, so nothing it does is visible to it.
--
--   (a) life_plan_applied_changes: the change ids a save has applied (kept 7 days),
--       so a retry of a save that already landed is answered "done", not 409.
--   (c) life_plan_snapshots: a JSON copy of the plan taken before a save that
--       removes rows (the newest 20). The save function writes it.
--   (d) archived_at on nodes, areas, goals, routines, routine steps and values.
--       A removed part is stamped, never deleted, so its ticks, numbers and
--       ratings stay (the save function in part 2 does the stamping; the three
--       history keys stop cascading there too, in the same step as the function,
--       because the old function still deletes and would fail on them).
--       life_plan_archive_slot hands an archived row a position nobody else
--       holds, because the position keys are plain deferrable constraints.
--   (e) an index on user_id of every plan table, on the columns the cascades and
--       the reads filter by, and every policy written with (select auth.uid()).
--
-- Undo: rollback/20261230150000_plan_engine_tables.down.sql.

-- (a) ----------------------------------------------------- applied change ids
CREATE TABLE IF NOT EXISTS public.life_plan_applied_changes (
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  change_id  UUID        NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, change_id)
);
CREATE INDEX IF NOT EXISTS idx_life_plan_applied_changes_age ON public.life_plan_applied_changes (user_id, applied_at);

-- (c) ------------------------------------------------------------- snapshots
CREATE TABLE IF NOT EXISTS public.life_plan_snapshots (
  id       UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id  UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  taken_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason   TEXT        NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 40),
  plan     JSONB       NOT NULL CHECK (jsonb_typeof(plan) = 'object')
);
CREATE INDEX IF NOT EXISTS idx_life_plan_snapshots_age ON public.life_plan_snapshots (user_id, taken_at DESC);

ALTER TABLE public.life_plan_applied_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_plan_snapshots ENABLE ROW LEVEL SECURITY;

-- Select-own only. Nothing a browser session holds can write either table: the save function writes them through
-- private.life_plan_note_applied and private.life_plan_snapshot (part 2), which check who is asking.
DROP POLICY IF EXISTS life_plan_applied_changes_select_own ON public.life_plan_applied_changes;
DROP POLICY IF EXISTS life_plan_applied_changes_insert_own ON public.life_plan_applied_changes;
DROP POLICY IF EXISTS life_plan_applied_changes_delete_own ON public.life_plan_applied_changes;
CREATE POLICY life_plan_applied_changes_select_own ON public.life_plan_applied_changes FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS life_plan_snapshots_select_own ON public.life_plan_snapshots;
DROP POLICY IF EXISTS life_plan_snapshots_insert_own ON public.life_plan_snapshots;
DROP POLICY IF EXISTS life_plan_snapshots_delete_own ON public.life_plan_snapshots;
CREATE POLICY life_plan_snapshots_select_own ON public.life_plan_snapshots FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.life_plan_applied_changes, public.life_plan_snapshots FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.life_plan_applied_changes TO authenticated;
GRANT SELECT ON public.life_plan_snapshots TO authenticated;

-- (d) ---------------------------------------------------------------- archive
ALTER TABLE public.life_plan_nodes        ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.life_plan_areas        ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.life_plan_goals        ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.life_plan_routines     ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.life_plan_routine_steps ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.life_plan_values       ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- A position or priority an archived row moves to, so a new row can take the old one.
-- Above any real position, and never handed out twice.
CREATE SEQUENCE IF NOT EXISTS public.life_plan_archive_slot START 1000000 MAXVALUE 2000000000;
GRANT USAGE ON SEQUENCE public.life_plan_archive_slot TO authenticated;

-- (e) --------------------------------------------------------------- indexes
-- user_id on every plan table whose reads filter by it (the first column of a key does not count
-- unless it is user_id), and the columns the cascades and joins look up by.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'life_plan_answers', 'life_plan_areas', 'life_plan_day_numbers', 'life_plan_day_ratings', 'life_plan_day_ticks',
    'life_plan_days', 'life_plan_experiences', 'life_plan_fields', 'life_plan_goal_beliefs', 'life_plan_goal_checkpoints',
    'life_plan_goal_feeds', 'life_plan_goal_obstacles', 'life_plan_goal_serves', 'life_plan_goals', 'life_plan_nodes',
    'life_plan_north_stars', 'life_plan_review_goals', 'life_plan_review_scores', 'life_plan_reviews',
    'life_plan_routine_serves', 'life_plan_routine_split_days', 'life_plan_routine_steps', 'life_plan_routines',
    'life_plan_season_areas', 'life_plan_season_goals', 'life_plan_seasons', 'life_plan_step_serves',
    'life_plan_sub_steps', 'life_plan_values'
  ] LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id)', 'idx_' || t || '_user', t);
  END LOOP;
END
$$;

CREATE INDEX IF NOT EXISTS idx_life_plan_answers_plan        ON public.life_plan_answers (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_north_stars_plan    ON public.life_plan_north_stars (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_experiences_plan    ON public.life_plan_experiences (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_fields_plan         ON public.life_plan_fields (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_sub_steps_plan      ON public.life_plan_sub_steps (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_values_plan         ON public.life_plan_values (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_routines_plan       ON public.life_plan_routines (plan_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_goal_feeds_target   ON public.life_plan_goal_feeds (feeds_goal_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_goal_serves_area    ON public.life_plan_goal_serves (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_routine_serves_area ON public.life_plan_routine_serves (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_step_serves_goal    ON public.life_plan_step_serves (goal_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_season_areas_area   ON public.life_plan_season_areas (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_season_goals_goal   ON public.life_plan_season_goals (goal_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_values_area         ON public.life_plan_values (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_values_goal         ON public.life_plan_values (goal_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_day_ticks_node      ON public.life_plan_day_ticks (node_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_day_ratings_area    ON public.life_plan_day_ratings (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_experiences_area    ON public.life_plan_experiences (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_experiences_goal    ON public.life_plan_experiences (goal_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_routines_area       ON public.life_plan_routines (area_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_fields_target       ON public.life_plan_fields (target_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_sub_steps_target    ON public.life_plan_sub_steps (target_id);
CREATE INDEX IF NOT EXISTS idx_life_plan_seasons_focus       ON public.life_plan_seasons (focus_id);

-- Policies: auth.uid() is read once per statement, not once per row.
DO $$
DECLARE
  p RECORD;
  stmt TEXT;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, qual, with_check
      FROM pg_policies
     WHERE schemaname = 'public' AND tablename LIKE 'life\_plan\_%'
       AND (coalesce(qual, '') LIKE '%auth.uid()%' OR coalesce(with_check, '') LIKE '%auth.uid()%')
       AND coalesce(qual, '') NOT LIKE '%SELECT auth.uid()%' AND coalesce(with_check, '') NOT LIKE '%SELECT auth.uid()%'
  LOOP
    stmt := format('ALTER POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
    IF p.qual IS NOT NULL THEN
      stmt := stmt || ' USING (' || replace(p.qual, 'auth.uid()', '(SELECT auth.uid())') || ')';
    END IF;
    IF p.with_check IS NOT NULL THEN
      stmt := stmt || ' WITH CHECK (' || replace(p.with_check, 'auth.uid()', '(SELECT auth.uid())') || ')';
    END IF;
    EXECUTE stmt;
  END LOOP;
END
$$;

NOTIFY pgrst, 'reload schema';
