-- THE NEW SAVE ENGINE, PART 2: THE SAVE FUNCTION (Plans/plan-in-steps.md, Phase 5.2).
--
-- apply_life_plan_changes keeps its job (one transaction, one revision lock,
-- only the rows named) and gains, without changing what today's /plan sees:
--
--   a change id (optional third argument). A save whose change id was already
--      applied answers with the plan's CURRENT revision and does nothing. So a
--      retry after a lost reply is "done", never a false 409. Ids are kept 7 days.
--   plan scope. Every row it writes, and every row it removes, must belong to
--      the plan it locked. Removals match the key AND the plan.
--   a snapshot. A save that removes rows (or replaces a table with fewer rows)
--      first writes the plan as JSON to life_plan_snapshots (at most one per ten
--      minutes, a start over always; the newest 20). p_changes->>'reason' may name why
--      ('start_over'); the default is 'removal'.
--   history keys. The day history's foreign keys (ticks and numbers to nodes, ratings to areas) stop cascading.
--   archiving. A removed area, goal, routine, routine step or value is
--      stamped archived_at, not deleted, and its position moves out of the way.
--      Its node is stamped too (local id renamed, so a new part may reuse it)
--      when it has day history or is one of those kinds; every other node goes
--      as before. What the old foreign keys cascaded to the rest of the plan
--      (links, checkpoints, split days, sub-steps) is still removed here, so
--      reads see the same plan as before. Day history is never touched.
--      An upsert of an archived row brings it back.
--      Values are sent whole on every edit: one that is no longer in the list is
--      stamped, one that is still there is written again. Answers are texts, one
--      row per question, and are simply rewritten.
--      A review's score or verdict for an area or goal removed in the same save
--      stays: it is history, and it shows again if the part comes back.
--
-- The old two-argument signature is dropped: leaving both would make a call
-- with two arguments ambiguous.
--
-- Undo: rollback/20261230150100_plan_engine_save_function.down.sql.

-- The history keys stop cascading. NO ACTION, checked at the end of the transaction (DEFERRABLE INITIALLY DEFERRED):
-- a part with history can no longer be hard-deleted, and resetting a whole plan (deleting the life_plans row) still works,
-- because the cascade removes the part and its history in one transaction and the check runs after both are gone.
-- Here and not in part 1: the old function deletes parts, and must not run against these keys.
-- Added NOT VALID then validated, so the table is not locked for the scan.
ALTER TABLE public.life_plan_day_ticks   DROP CONSTRAINT IF EXISTS life_plan_day_ticks_node_fk;
ALTER TABLE public.life_plan_day_numbers DROP CONSTRAINT IF EXISTS life_plan_day_numbers_node_fk;
ALTER TABLE public.life_plan_day_ratings DROP CONSTRAINT IF EXISTS life_plan_day_ratings_area_fk;
ALTER TABLE public.life_plan_day_ticks
  ADD CONSTRAINT life_plan_day_ticks_node_fk FOREIGN KEY (node_id, user_id) REFERENCES public.life_plan_nodes (id, user_id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED NOT VALID;
ALTER TABLE public.life_plan_day_numbers
  ADD CONSTRAINT life_plan_day_numbers_node_fk FOREIGN KEY (node_id, user_id) REFERENCES public.life_plan_nodes (id, user_id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED NOT VALID;
ALTER TABLE public.life_plan_day_ratings
  ADD CONSTRAINT life_plan_day_ratings_area_fk FOREIGN KEY (area_id, user_id) REFERENCES public.life_plan_areas (id, user_id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED NOT VALID;
ALTER TABLE public.life_plan_day_ticks   VALIDATE CONSTRAINT life_plan_day_ticks_node_fk;
ALTER TABLE public.life_plan_day_numbers VALIDATE CONSTRAINT life_plan_day_numbers_node_fk;
ALTER TABLE public.life_plan_day_ratings VALIDATE CONSTRAINT life_plan_day_ratings_area_fk;


DROP FUNCTION IF EXISTS public.apply_life_plan_changes(JSONB, INTEGER);

-- Helpers live in a schema the REST API does not expose: a browser cannot call them. They run as the caller
-- (row security applies) except the two that write the engine's bookkeeping tables, which check who is asking.
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Does a node carry day history? (Its own function: the save function never names the day tables.)
CREATE OR REPLACE FUNCTION private.life_plan_nodes_with_history(p_ids UUID[])
RETURNS UUID[]
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$
  SELECT coalesce(array_agg(DISTINCT id), '{}')
    FROM (
      SELECT node_id AS id FROM life_plan_day_ticks WHERE node_id = ANY (p_ids)
      UNION
      SELECT node_id FROM life_plan_day_numbers WHERE node_id = ANY (p_ids)
    ) h
$$;

-- Take nodes out of the plan: stamp those that must stay, delete the rest.
CREATE OR REPLACE FUNCTION private.life_plan_drop_nodes(p_ids UUID[], p_always_keep TEXT[])
RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_keep UUID[];
BEGIN
  IF p_ids IS NULL OR coalesce(array_length(p_ids, 1), 0) = 0 THEN RETURN; END IF;
  SELECT coalesce(array_agg(id), '{}') INTO v_keep
    FROM life_plan_nodes
   WHERE id = ANY (p_ids)
     AND (kind = ANY (p_always_keep) OR id = ANY (private.life_plan_nodes_with_history(p_ids)));
  UPDATE life_plan_nodes
     SET archived_at = coalesce(archived_at, now()),
         local_id = CASE WHEN local_id ~ '\.x\.[0-9a-f]{32}$' THEN local_id
                         ELSE left(local_id, 40) || '.x.' || replace(id::text, '-', '') END
   WHERE id = ANY (v_keep);
  DELETE FROM life_plan_nodes WHERE id = ANY (p_ids) AND NOT (id = ANY (v_keep));
END;
$$;

-- The predicate that says a row of this table belongs to the plan in $2.
CREATE OR REPLACE FUNCTION private.life_plan_scope(p_key TEXT, a TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_key IN ('nodes', 'north_stars', 'areas', 'goals', 'routines', 'experiences', 'fields', 'sub_steps', 'seasons', 'reviews', 'values', 'answers')
      THEN format('%s.plan_id = $2', a)
    WHEN p_key IN ('checkpoints', 'obstacles', 'beliefs', 'goal_feeds', 'goal_serves')
      THEN format('EXISTS (SELECT 1 FROM life_plan_goals p WHERE p.id = %s.goal_id AND p.plan_id = $2)', a)
    WHEN p_key IN ('routine_serves', 'steps', 'split_days')
      THEN format('EXISTS (SELECT 1 FROM life_plan_routines p WHERE p.id = %s.routine_id AND p.plan_id = $2)', a)
    WHEN p_key = 'step_serves'
      THEN format('EXISTS (SELECT 1 FROM life_plan_routine_steps s JOIN life_plan_routines p ON p.id = s.routine_id WHERE s.id = %s.step_id AND p.plan_id = $2)', a)
    WHEN p_key IN ('season_areas', 'season_goals')
      THEN format('EXISTS (SELECT 1 FROM life_plan_seasons p WHERE p.id = %s.season_id AND p.plan_id = $2)', a)
    WHEN p_key IN ('review_scores', 'review_goals')
      THEN format('EXISTS (SELECT 1 FROM life_plan_reviews p WHERE p.id = %s.review_id AND p.plan_id = $2)', a)
  END
$$;

-- The whole plan as JSON: every table of it, live rows only (nothing archived), no day history. Used for the copy a
-- save takes before it removes rows, and for a plan that is over (part 3).
CREATE OR REPLACE FUNCTION private.life_plan_copy(p_plan UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_all JSONB;
  v_part JSONB;
  v_key TEXT;
  v_table TEXT;
BEGIN
  SELECT jsonb_build_object('plan_id', id, 'user_id', user_id, 'version', version, 'seq', seq, 'revision', revision, 'updated_at', updated_at)
    INTO v_all FROM life_plans WHERE id = p_plan;
  FOR v_key, v_table IN
    SELECT * FROM (VALUES
      ('nodes', 'life_plan_nodes'), ('north_stars', 'life_plan_north_stars'), ('areas', 'life_plan_areas'),
      ('goals', 'life_plan_goals'), ('checkpoints', 'life_plan_goal_checkpoints'), ('obstacles', 'life_plan_goal_obstacles'),
      ('beliefs', 'life_plan_goal_beliefs'), ('routines', 'life_plan_routines'), ('steps', 'life_plan_routine_steps'),
      ('split_days', 'life_plan_routine_split_days'), ('experiences', 'life_plan_experiences'), ('fields', 'life_plan_fields'),
      ('sub_steps', 'life_plan_sub_steps'), ('seasons', 'life_plan_seasons'), ('goal_feeds', 'life_plan_goal_feeds'),
      ('goal_serves', 'life_plan_goal_serves'), ('routine_serves', 'life_plan_routine_serves'), ('step_serves', 'life_plan_step_serves'),
      ('reviews', 'life_plan_reviews'), ('season_areas', 'life_plan_season_areas'), ('season_goals', 'life_plan_season_goals'),
      ('review_scores', 'life_plan_review_scores'), ('review_goals', 'life_plan_review_goals'), ('values', 'life_plan_values'),
      ('answers', 'life_plan_answers')) AS t(k, n)
  LOOP
    EXECUTE format(
      'SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM %1$I t WHERE %2$s%3$s',
      v_table, private.life_plan_scope(v_key, 't'),
      CASE WHEN v_key IN ('nodes', 'areas', 'goals', 'routines', 'steps', 'values') THEN ' AND t.archived_at IS NULL' ELSE '' END)
      INTO v_part USING NULL::jsonb, p_plan;
    v_all := v_all || jsonb_build_object(v_key, v_part);
  END LOOP;
  RETURN v_all;
END;
$$;

-- The engine's two bookkeeping writes. SECURITY DEFINER because no browser session may write those tables;
-- each refuses unless the asker is the person the row is for.
CREATE OR REPLACE FUNCTION private.life_plan_note_applied(p_user UUID, p_change UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF p_user IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'Not your plan' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.life_plan_applied_changes (user_id, change_id) VALUES (p_user, p_change);
  DELETE FROM public.life_plan_applied_changes WHERE user_id = p_user AND applied_at < now() - interval '7 days';
  -- And never more than the newest 500, however fast a page saves.
  DELETE FROM public.life_plan_applied_changes
   WHERE user_id = p_user
     AND change_id IN (SELECT change_id FROM public.life_plan_applied_changes WHERE user_id = p_user ORDER BY applied_at DESC, change_id OFFSET 500);
END;
$$;

-- A copy of the plan before a save removes rows. One per ten minutes (a start over, p_big, always makes one); the
-- newest 20 stay, whatever their age.
CREATE OR REPLACE FUNCTION private.life_plan_snapshot(p_user UUID, p_reason TEXT, p_plan JSONB, p_big BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF p_user IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'Not your plan' USING ERRCODE = '42501';
  END IF;
  IF p_big OR NOT EXISTS (
    SELECT 1 FROM public.life_plan_snapshots WHERE user_id = p_user AND taken_at > now() - interval '10 minutes'
  ) THEN
    INSERT INTO public.life_plan_snapshots (user_id, reason, plan) VALUES (p_user, left(p_reason, 40), p_plan);
  END IF;
  DELETE FROM public.life_plan_snapshots
   WHERE user_id = p_user
     AND id NOT IN (SELECT id FROM public.life_plan_snapshots WHERE user_id = p_user ORDER BY taken_at DESC LIMIT 20);
END;
$$;

CREATE OR REPLACE FUNCTION apply_life_plan_changes(p_changes JSONB, p_expected_rev INTEGER, p_change_id UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Dependency order: parents before children. Removal runs it backwards.
  v_tables CONSTANT TEXT[][] := ARRAY[
    ARRAY['nodes',          'life_plan_nodes'],
    ARRAY['north_stars',    'life_plan_north_stars'],
    ARRAY['areas',          'life_plan_areas'],
    ARRAY['goals',          'life_plan_goals'],
    ARRAY['checkpoints',    'life_plan_goal_checkpoints'],
    ARRAY['obstacles',      'life_plan_goal_obstacles'],
    ARRAY['beliefs',        'life_plan_goal_beliefs'],
    ARRAY['routines',       'life_plan_routines'],
    ARRAY['steps',          'life_plan_routine_steps'],
    ARRAY['split_days',     'life_plan_routine_split_days'],
    ARRAY['experiences',    'life_plan_experiences'],
    ARRAY['fields',         'life_plan_fields'],
    ARRAY['sub_steps',      'life_plan_sub_steps'],
    ARRAY['seasons',        'life_plan_seasons'],
    ARRAY['goal_feeds',     'life_plan_goal_feeds'],
    ARRAY['goal_serves',    'life_plan_goal_serves'],
    ARRAY['routine_serves', 'life_plan_routine_serves'],
    ARRAY['step_serves',    'life_plan_step_serves'],
    ARRAY['reviews',        'life_plan_reviews'],
    ARRAY['season_areas',   'life_plan_season_areas'],
    ARRAY['season_goals',   'life_plan_season_goals'],
    ARRAY['review_scores',  'life_plan_review_scores'],
    ARRAY['review_goals',   'life_plan_review_goals'],
    ARRAY['values',         'life_plan_values'],
    ARRAY['answers',        'life_plan_answers']
  ];
  -- The two tables `replace` may name. Both carry plan_id.
  v_whole CONSTANT TEXT[] := ARRAY['values', 'answers'];
  -- Tables that carry archived_at: reads skip a stamped row, an upsert clears the stamp.
  v_archivable CONSTANT TEXT[] := ARRAY['nodes', 'areas', 'goals', 'routines', 'steps', 'values'];
  -- Removal of these is a stamp, not a delete.
  v_stamped CONSTANT TEXT[] := ARRAY['areas', 'goals', 'routines', 'steps', 'values'];
  v_plan_id UUID;
  v_owner UUID;
  v_rev INTEGER;
  v_key TEXT;
  v_table TEXT;
  v_rows JSONB;
  v_pk TEXT[];
  v_cols TEXT;
  v_set TEXT;
  v_match TEXT;
  v_n BIGINT;
  v_remove BOOLEAN := false;
  v_big BOOLEAN := false;
  v_ids UUID[];
  v_goals UUID[] := '{}';
  v_areas UUID[] := '{}';
  v_routines UUID[] := '{}';
  v_steps UUID[] := '{}';
  v_gone UUID[];
  i INTEGER;
BEGIN
  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'object' THEN
    RAISE EXCEPTION 'apply_life_plan_changes needs an object of changes'
      USING ERRCODE = '22023';
  END IF;

  -- Every table key the caller used must be on the list.
  FOR v_key IN
    SELECT k FROM jsonb_object_keys(coalesce(p_changes -> 'upsert', '{}'::jsonb)) AS k
    UNION SELECT k FROM jsonb_object_keys(coalesce(p_changes -> 'remove', '{}'::jsonb)) AS k
  LOOP
    IF NOT EXISTS (SELECT 1 FROM generate_subscripts(v_tables, 1) AS s WHERE v_tables[s][1] = v_key) THEN
      RAISE EXCEPTION 'apply_life_plan_changes cannot reach "%"', v_key USING ERRCODE = '22023';
    END IF;
  END LOOP;
  FOR v_key IN SELECT jsonb_array_elements_text(coalesce(p_changes -> 'replace', '[]'::jsonb)) LOOP
    IF NOT v_key = ANY (v_whole) THEN
      RAISE EXCEPTION 'apply_life_plan_changes cannot replace "%"', v_key USING ERRCODE = '22023';
    END IF;
  END LOOP;

  -- The plan the caller may actually see. Row security makes this find
  -- nothing for somebody else's plan, which is the refusal we want.
  SELECT id, revision, user_id INTO v_plan_id, v_rev, v_owner
    FROM life_plans
   WHERE id = (p_changes ->> 'plan_id')::uuid
     FOR UPDATE;

  IF v_plan_id IS NULL THEN
    RAISE EXCEPTION 'No such plan, or it is not yours' USING ERRCODE = '42501';
  END IF;

  -- A change id this plan already took: done. The reply is the current revision.
  IF p_change_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM life_plan_applied_changes WHERE user_id = v_owner AND change_id = p_change_id
  ) THEN
    RETURN v_rev;
  END IF;

  IF v_rev <> p_expected_rev THEN
    RAISE EXCEPTION 'Plan revision is % but the save was built on %', v_rev, p_expected_rev
      USING ERRCODE = '55000';
  END IF;

  -- Every row written belongs to this plan. (Removals are matched on the plan below.)
  FOR i IN 1 .. array_length(v_tables, 1) LOOP
    v_key := v_tables[i][1];
    v_table := v_tables[i][2];
    v_rows := p_changes -> 'upsert' -> v_key;
    CONTINUE WHEN v_rows IS NULL OR jsonb_array_length(v_rows) = 0;
    -- A child row's parent may be created by this same save, so parents are written first (loop order below);
    -- the check for them runs at their own turn, after their parents were written.
    CONTINUE WHEN v_key NOT IN ('nodes', 'north_stars', 'areas', 'goals', 'routines', 'experiences', 'fields', 'sub_steps', 'seasons', 'reviews', 'values', 'answers');
    EXECUTE format('SELECT count(*) FROM jsonb_populate_recordset(NULL::%1$I, $1) k WHERE k.plan_id IS DISTINCT FROM $2', v_table)
      INTO v_n USING v_rows, v_plan_id;
    IF v_n > 0 THEN
      RAISE EXCEPTION 'A row for "%" belongs to another plan', v_key USING ERRCODE = '42501';
    END IF;
  END LOOP;

  -- Does this save remove anything? Then the plan is copied first.
  FOR i IN 1 .. array_length(v_tables, 1) LOOP
    v_key := v_tables[i][1];
    IF jsonb_array_length(coalesce(p_changes -> 'remove' -> v_key, '[]'::jsonb)) > 0 THEN
      v_remove := true;
    ELSIF v_key = ANY (v_whole) AND (p_changes -> 'replace') ? v_key THEN
      EXECUTE format('SELECT count(*) FROM %I WHERE plan_id = $1', v_tables[i][2]) INTO v_n USING v_plan_id;
      IF v_n > jsonb_array_length(coalesce(p_changes -> 'upsert' -> v_key, '[]'::jsonb)) THEN v_remove := true; END IF;
    END IF;
  END LOOP;

  IF v_remove THEN
    -- Removing half the plan or more is a start over, whoever sent it.
    v_n := jsonb_array_length(coalesce(p_changes -> 'remove' -> 'nodes', '[]'::jsonb));
    v_big := v_n >= 5 AND v_n * 2 >= (SELECT count(*) FROM life_plan_nodes WHERE plan_id = v_plan_id AND archived_at IS NULL);
    PERFORM private.life_plan_snapshot(
      v_owner, coalesce(nullif(p_changes ->> 'reason', ''), 'removal'),
      private.life_plan_copy(v_plan_id),
      coalesce(p_changes ->> 'reason', '') = 'start_over' OR v_big);
  END IF;

  -- ---------------------------------------------------------------- removal
  -- Children first. Only the rows named, matched on their key columns and on the plan.
  FOR i IN REVERSE array_length(v_tables, 1) .. 1 LOOP
    v_key := v_tables[i][1];
    v_table := v_tables[i][2];

    IF v_key = ANY (v_whole) AND (p_changes -> 'replace') ? v_key THEN
      IF v_key = 'values' THEN
        UPDATE life_plan_values t SET archived_at = now()
         WHERE t.plan_id = v_plan_id AND t.archived_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM jsonb_populate_recordset(NULL::life_plan_values, coalesce(p_changes -> 'upsert' -> 'values', '[]'::jsonb)) k
              WHERE k.scope = t.scope AND k.value = t.value
                AND k.area_id IS NOT DISTINCT FROM t.area_id AND k.goal_id IS NOT DISTINCT FROM t.goal_id);
        DELETE FROM life_plan_values WHERE plan_id = v_plan_id AND archived_at IS NULL;
      ELSE
        EXECUTE format('DELETE FROM %I WHERE plan_id = $1', v_table) USING v_plan_id;
      END IF;
    END IF;

    v_rows := p_changes -> 'remove' -> v_key;
    CONTINUE WHEN v_rows IS NULL OR jsonb_array_length(v_rows) = 0;

    -- The score or verdict of a part this same save removes is history: it stays with its review.
    IF v_key IN ('review_scores', 'review_goals') THEN
      SELECT coalesce(jsonb_agg(e.value), '[]'::jsonb) INTO v_rows
        FROM jsonb_array_elements(v_rows) e
       WHERE NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(coalesce(p_changes -> 'remove' -> (CASE v_key WHEN 'review_scores' THEN 'areas' ELSE 'goals' END), '[]'::jsonb)) g
          WHERE g.value ->> 'id' = e.value ->> (CASE v_key WHEN 'review_scores' THEN 'area_id' ELSE 'goal_id' END));
      CONTINUE WHEN jsonb_array_length(v_rows) = 0;
    END IF;

    SELECT array_agg(a.attname::text ORDER BY a.attnum) INTO v_pk
      FROM pg_index x
      JOIN pg_attribute a ON a.attrelid = x.indrelid AND a.attnum = ANY (x.indkey)
     WHERE x.indrelid = v_table::regclass AND x.indisprimary;

    SELECT string_agg(format('t.%1$I = k.%1$I', c), ' AND ') INTO v_match FROM unnest(v_pk) AS c;

    IF v_key = 'nodes' THEN
      -- Every node a plan part stands on is kept (stamped); one without a part or history goes.
      EXECUTE format(
        'SELECT coalesce(array_agg(t.id), ''{}'') FROM %1$I t, jsonb_populate_recordset(NULL::%1$I, $1) k WHERE %2$s AND %3$s',
        v_table, v_match, private.life_plan_scope(v_key, 't'))
        INTO v_ids USING v_rows, v_plan_id;
      PERFORM private.life_plan_drop_nodes(v_ids, ARRAY['area', 'goal', 'routine', 'routine_step']);
    ELSIF v_key = ANY (v_stamped) THEN
      EXECUTE format(
        'WITH u AS (UPDATE %1$I t SET archived_at = now()%4$s FROM jsonb_populate_recordset(NULL::%1$I, $1) k WHERE %2$s AND t.archived_at IS NULL AND %3$s RETURNING t.id) SELECT coalesce(array_agg(id), ''{}'') FROM u',
        v_table, v_match, private.life_plan_scope(v_key, 't'),
        CASE v_key
          WHEN 'areas'    THEN ', "position" = nextval(''public.life_plan_archive_slot'')'
          WHEN 'routines' THEN ', "position" = nextval(''public.life_plan_archive_slot'')'
          WHEN 'steps'    THEN ', "position" = nextval(''public.life_plan_archive_slot'')'
          WHEN 'goals'    THEN ', "position" = nextval(''public.life_plan_archive_slot''), priority_rank = nextval(''public.life_plan_archive_slot'')'
          ELSE '' END)
        INTO v_gone USING v_rows, v_plan_id;
      IF v_key = 'goals' THEN v_goals := v_goals || v_gone;
      ELSIF v_key = 'areas' THEN v_areas := v_areas || v_gone;
      ELSIF v_key = 'routines' THEN v_routines := v_routines || v_gone;
      ELSIF v_key = 'steps' THEN v_steps := v_steps || v_gone;
      END IF;
    ELSE
      EXECUTE format(
        'DELETE FROM %1$I t USING jsonb_populate_recordset(NULL::%1$I, $1) k WHERE %2$s AND %3$s',
        v_table, v_match, private.life_plan_scope(v_key, 't'))
        USING v_rows, v_plan_id;
    END IF;
  END LOOP;

  -- What the old foreign keys removed along with a part, removed here too, so a
  -- read of the plan is what it was. (Day history is not in this list: it stays.)
  IF array_length(v_routines, 1) > 0 THEN
    SELECT v_steps || coalesce(array_agg(id), '{}') INTO v_steps
      FROM life_plan_routine_steps WHERE routine_id = ANY (v_routines) AND archived_at IS NULL;
    UPDATE life_plan_routine_steps SET archived_at = now(), "position" = nextval('public.life_plan_archive_slot')
     WHERE routine_id = ANY (v_routines) AND archived_at IS NULL;
    DELETE FROM life_plan_routine_serves WHERE routine_id = ANY (v_routines);
    PERFORM private.life_plan_drop_nodes((SELECT coalesce(array_agg(id), '{}') FROM life_plan_routine_split_days WHERE routine_id = ANY (v_routines)), '{}');
    PERFORM private.life_plan_drop_nodes(v_routines, ARRAY['routine']);
  END IF;
  IF array_length(v_steps, 1) > 0 THEN
    DELETE FROM life_plan_step_serves WHERE step_id = ANY (v_steps);
    DELETE FROM life_plan_sub_steps WHERE target_id = ANY (v_steps);
    UPDATE life_plan_fields SET target_id = NULL WHERE target_id = ANY (v_steps);
    UPDATE life_plan_seasons SET focus_id = NULL WHERE focus_id = ANY (v_steps);
    PERFORM private.life_plan_drop_nodes(v_steps, ARRAY['routine_step']);
  END IF;
  IF array_length(v_goals, 1) > 0 THEN
    DELETE FROM life_plan_goal_feeds WHERE goal_id = ANY (v_goals) OR feeds_goal_id = ANY (v_goals);
    DELETE FROM life_plan_goal_serves WHERE goal_id = ANY (v_goals);
    DELETE FROM life_plan_season_goals WHERE goal_id = ANY (v_goals);
    DELETE FROM life_plan_step_serves WHERE goal_id = ANY (v_goals);
    UPDATE life_plan_values SET archived_at = now() WHERE goal_id = ANY (v_goals) AND archived_at IS NULL;
    UPDATE life_plan_experiences SET goal_id = NULL WHERE goal_id = ANY (v_goals);
    DELETE FROM life_plan_sub_steps WHERE target_id = ANY (v_goals);
    UPDATE life_plan_fields SET target_id = NULL WHERE target_id = ANY (v_goals);
    UPDATE life_plan_seasons SET focus_id = NULL WHERE focus_id = ANY (v_goals);
    PERFORM private.life_plan_drop_nodes(
      (SELECT coalesce(array_agg(id), '{}') FROM (
         SELECT id FROM life_plan_goal_checkpoints WHERE goal_id = ANY (v_goals)
         UNION ALL SELECT id FROM life_plan_goal_obstacles WHERE goal_id = ANY (v_goals)
         UNION ALL SELECT id FROM life_plan_goal_beliefs WHERE goal_id = ANY (v_goals)) c),
      '{}');
    PERFORM private.life_plan_drop_nodes(v_goals, ARRAY['goal']);
  END IF;
  IF array_length(v_areas, 1) > 0 THEN
    DELETE FROM life_plan_goal_serves WHERE area_id = ANY (v_areas);
    DELETE FROM life_plan_routine_serves WHERE area_id = ANY (v_areas);
    DELETE FROM life_plan_season_areas WHERE area_id = ANY (v_areas);
    UPDATE life_plan_values SET archived_at = now() WHERE area_id = ANY (v_areas) AND archived_at IS NULL;
    UPDATE life_plan_goals SET area_id = NULL WHERE area_id = ANY (v_areas);
    UPDATE life_plan_routines SET area_id = NULL WHERE area_id = ANY (v_areas);
    UPDATE life_plan_experiences SET area_id = NULL WHERE area_id = ANY (v_areas);
    PERFORM private.life_plan_drop_nodes(v_areas, ARRAY['area']);
  END IF;

  -- ----------------------------------------------------------------- upsert
  FOR i IN 1 .. array_length(v_tables, 1) LOOP
    v_key := v_tables[i][1];
    v_table := v_tables[i][2];
    v_rows := p_changes -> 'upsert' -> v_key;
    CONTINUE WHEN v_rows IS NULL OR jsonb_array_length(v_rows) = 0;

    SELECT array_agg(a.attname::text ORDER BY a.attnum) INTO v_pk
      FROM pg_index x
      JOIN pg_attribute a ON a.attrelid = x.indrelid AND a.attnum = ANY (x.indkey)
     WHERE x.indrelid = v_table::regclass AND x.indisprimary;

    -- A child row must belong to a parent of this plan (the parent was written earlier in this loop).
    IF v_key NOT IN ('nodes', 'north_stars', 'areas', 'goals', 'routines', 'experiences', 'fields', 'sub_steps', 'seasons', 'reviews', 'values', 'answers') THEN
      EXECUTE format('SELECT count(*) FROM jsonb_populate_recordset(NULL::%1$I, $1) k WHERE NOT (%2$s)', v_table, private.life_plan_scope(v_key, 'k'))
        INTO v_n USING v_rows, v_plan_id;
      IF v_n > 0 THEN
        RAISE EXCEPTION 'A row for "%" belongs to another plan', v_key USING ERRCODE = '42501';
      END IF;
    END IF;

    -- The table's real columns that the rows actually carry. A field a page
    -- running older code still sends for a column that is gone is ignored.
    SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY a.attnum),
           string_agg(format('%1$I = EXCLUDED.%1$I', a.attname), ', ' ORDER BY a.attnum)
             FILTER (WHERE a.attname <> ALL (v_pk)
                       AND a.attname NOT IN ('user_id', 'plan_id', 'archived_at'))
      INTO v_cols, v_set
      FROM pg_attribute a
     WHERE a.attrelid = v_table::regclass AND a.attnum > 0 AND NOT a.attisdropped
       AND a.attname <> 'archived_at'
       AND EXISTS (SELECT 1 FROM jsonb_array_elements(v_rows) e WHERE e.value ? a.attname);

    IF v_key = ANY (v_archivable) THEN
      v_set := CASE WHEN v_set IS NULL THEN 'archived_at = NULL' ELSE v_set || ', archived_at = NULL' END;
    END IF;

    EXECUTE format(
      'INSERT INTO %1$I (%2$s) SELECT %2$s FROM jsonb_populate_recordset(NULL::%1$I, $1) ON CONFLICT (%3$s) DO %4$s',
      v_table, v_cols,
      (SELECT string_agg(quote_ident(c), ', ') FROM unnest(v_pk) AS c),
      CASE WHEN v_set IS NULL THEN 'NOTHING' ELSE 'UPDATE SET ' || v_set END)
      USING v_rows;
  END LOOP;

  -- A removed part written again (a person chose to keep theirs) comes back whole: its node too, under its own local id.
  IF (SELECT count(*) FROM life_plan_nodes WHERE plan_id = v_plan_id AND archived_at IS NOT NULL) > 0
     AND (p_changes -> 'upsert' ?| ARRAY['areas', 'goals', 'routines', 'steps']) THEN
    UPDATE life_plan_nodes n
       SET archived_at = NULL, local_id = regexp_replace(n.local_id, '\.x\.[0-9a-f]{32}$', '')
     WHERE n.plan_id = v_plan_id AND n.archived_at IS NOT NULL
       AND (EXISTS (SELECT 1 FROM life_plan_areas r WHERE r.id = n.id AND r.archived_at IS NULL)
         OR EXISTS (SELECT 1 FROM life_plan_goals r WHERE r.id = n.id AND r.archived_at IS NULL)
         OR EXISTS (SELECT 1 FROM life_plan_routines r WHERE r.id = n.id AND r.archived_at IS NULL)
         OR EXISTS (SELECT 1 FROM life_plan_routine_steps r WHERE r.id = n.id AND r.archived_at IS NULL));
  END IF;

  -- -------------------------------------------------------------- the plan
  UPDATE life_plans
     SET version = coalesce((p_changes -> 'plan' ->> 'version')::int, version),
         seq = greatest(seq, coalesce((p_changes -> 'plan' ->> 'seq')::int, 0)),
         revision = revision + 1
   WHERE id = v_plan_id
  RETURNING revision INTO v_rev;

  IF p_change_id IS NOT NULL THEN
    PERFORM private.life_plan_note_applied(v_owner, p_change_id);
  END IF;

  RETURN v_rev;
END;
$$;

REVOKE ALL ON FUNCTION apply_life_plan_changes(JSONB, INTEGER, UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION apply_life_plan_changes(JSONB, INTEGER, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION apply_life_plan_changes(JSONB, INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION private.life_plan_nodes_with_history(UUID[]), private.life_plan_drop_nodes(UUID[], TEXT[]), private.life_plan_scope(TEXT, TEXT), private.life_plan_copy(UUID),
  private.life_plan_note_applied(UUID, UUID), private.life_plan_snapshot(UUID, TEXT, JSONB, BOOLEAN) TO authenticated;

-- The change-only save must still be unable to reach the day half, and must
-- still run as the caller.
DO $$
DECLARE
  f RECORD;
  forbidden TEXT;
BEGIN
  SELECT prosecdef, prosrc INTO f FROM pg_proc WHERE proname = 'apply_life_plan_changes';
  IF f.prosecdef THEN
    RAISE EXCEPTION 'apply_life_plan_changes must be SECURITY INVOKER, or row security does not apply inside it';
  END IF;
  FOREACH forbidden IN ARRAY ARRAY[
    'life_plan_days', 'life_plan_day_ratings', 'life_plan_day_ticks', 'life_plan_day_journal',
    'life_plan_day_numbers'
  ] LOOP
    IF position(forbidden IN f.prosrc) > 0 THEN
      RAISE EXCEPTION 'apply_life_plan_changes names %, which it must never reach', forbidden;
    END IF;
  END LOOP;
END
$$;

NOTIFY pgrst, 'reload schema';
