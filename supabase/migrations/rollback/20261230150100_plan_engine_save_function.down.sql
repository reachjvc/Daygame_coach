-- Undo 20261230150100_plan_engine_save_function.sql: the two-argument save function as 20261110100000 left it.
--
-- ORDER, always newest first: 20261230150200, then this, then 20261230150000. It refuses to run while the rounds are there.
-- THE CODE MUST NOT GO BACK PAST THE BUILD THAT READS `archived_at`: older code has no such filter, so every part a
-- person removed since would show again as if it were still in the plan. Undo the database only, or fix forward.
BEGIN;

DO $$
BEGIN
  IF to_regnamespace('private') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'life_plan_keep_round' AND pronamespace = to_regnamespace('private')
  ) THEN
    RAISE EXCEPTION 'Undo 20261230150200_plan_rounds.sql first';
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.apply_life_plan_changes(JSONB, INTEGER, UUID);
DROP FUNCTION IF EXISTS private.life_plan_drop_nodes(UUID[], TEXT[]);
DROP FUNCTION IF EXISTS private.life_plan_nodes_with_history(UUID[]);
DROP FUNCTION IF EXISTS private.life_plan_copy(UUID);
DROP FUNCTION IF EXISTS private.life_plan_scope(TEXT, TEXT);
DROP FUNCTION IF EXISTS private.life_plan_note_applied(UUID, UUID);
DROP FUNCTION IF EXISTS private.life_plan_snapshot(UUID, TEXT, JSONB, BOOLEAN);
DROP SCHEMA IF EXISTS private;

-- history keys cascade again
alter table public.life_plan_day_ticks   drop constraint if exists life_plan_day_ticks_node_fk;
alter table public.life_plan_day_numbers drop constraint if exists life_plan_day_numbers_node_fk;
alter table public.life_plan_day_ratings drop constraint if exists life_plan_day_ratings_area_fk;
alter table public.life_plan_day_ticks   add constraint life_plan_day_ticks_node_fk   foreign key (node_id, user_id) references public.life_plan_nodes (id, user_id) on delete cascade;
alter table public.life_plan_day_numbers add constraint life_plan_day_numbers_node_fk foreign key (node_id, user_id) references public.life_plan_nodes (id, user_id) on delete cascade;
alter table public.life_plan_day_ratings add constraint life_plan_day_ratings_area_fk foreign key (area_id, user_id) references public.life_plan_areas (id, user_id) on delete cascade;



CREATE OR REPLACE FUNCTION apply_life_plan_changes(p_changes JSONB, p_expected_rev INTEGER)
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
  v_plan_id UUID;
  v_rev INTEGER;
  v_key TEXT;
  v_table TEXT;
  v_rows JSONB;
  v_pk TEXT[];
  v_cols TEXT;
  v_set TEXT;
  v_match TEXT;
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
  SELECT id, revision INTO v_plan_id, v_rev
    FROM life_plans
   WHERE id = (p_changes ->> 'plan_id')::uuid
     FOR UPDATE;

  IF v_plan_id IS NULL THEN
    RAISE EXCEPTION 'No such plan, or it is not yours' USING ERRCODE = '42501';
  END IF;

  IF v_rev <> p_expected_rev THEN
    RAISE EXCEPTION 'Plan revision is % but the save was built on %', v_rev, p_expected_rev
      USING ERRCODE = '55000';
  END IF;

  -- ---------------------------------------------------------------- removal
  -- Children first. Only the rows named, matched on their key columns.
  FOR i IN REVERSE array_length(v_tables, 1) .. 1 LOOP
    v_key := v_tables[i][1];
    v_table := v_tables[i][2];

    IF v_key = ANY (v_whole) AND (p_changes -> 'replace') ? v_key THEN
      EXECUTE format('DELETE FROM %I WHERE plan_id = $1', v_table) USING v_plan_id;
    END IF;

    v_rows := p_changes -> 'remove' -> v_key;
    CONTINUE WHEN v_rows IS NULL OR jsonb_array_length(v_rows) = 0;

    SELECT array_agg(a.attname::text ORDER BY a.attnum) INTO v_pk
      FROM pg_index x
      JOIN pg_attribute a ON a.attrelid = x.indrelid AND a.attnum = ANY (x.indkey)
     WHERE x.indrelid = v_table::regclass AND x.indisprimary;

    SELECT string_agg(format('t.%1$I = k.%1$I', c), ' AND ') INTO v_match FROM unnest(v_pk) AS c;
    EXECUTE format(
      'DELETE FROM %1$I t USING jsonb_populate_recordset(NULL::%1$I, $1) k WHERE %2$s',
      v_table, v_match)
      USING v_rows;
  END LOOP;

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

    -- The table's real columns that the rows actually carry. A field a page
    -- running older code still sends for a column that is gone is ignored.
    SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY a.attnum),
           string_agg(format('%1$I = EXCLUDED.%1$I', a.attname), ', ' ORDER BY a.attnum)
             FILTER (WHERE a.attname <> ALL (v_pk)
                       AND a.attname NOT IN ('user_id', 'plan_id'))
      INTO v_cols, v_set
      FROM pg_attribute a
     WHERE a.attrelid = v_table::regclass AND a.attnum > 0 AND NOT a.attisdropped
       AND EXISTS (SELECT 1 FROM jsonb_array_elements(v_rows) e WHERE e.value ? a.attname);

    EXECUTE format(
      'INSERT INTO %1$I (%2$s) SELECT %2$s FROM jsonb_populate_recordset(NULL::%1$I, $1) ON CONFLICT (%3$s) DO %4$s',
      v_table, v_cols,
      (SELECT string_agg(quote_ident(c), ', ') FROM unnest(v_pk) AS c),
      CASE WHEN v_set IS NULL THEN 'NOTHING' ELSE 'UPDATE SET ' || v_set END)
      USING v_rows;
  END LOOP;

  -- -------------------------------------------------------------- the plan
  UPDATE life_plans
     SET version = coalesce((p_changes -> 'plan' ->> 'version')::int, version),
         seq = greatest(seq, coalesce((p_changes -> 'plan' ->> 'seq')::int, 0)),
         revision = revision + 1
   WHERE id = v_plan_id
  RETURNING revision INTO v_rev;

  RETURN v_rev;
END;
$$;

REVOKE ALL ON FUNCTION apply_life_plan_changes(JSONB, INTEGER) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION apply_life_plan_changes(JSONB, INTEGER) FROM anon;
GRANT EXECUTE ON FUNCTION apply_life_plan_changes(JSONB, INTEGER) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
