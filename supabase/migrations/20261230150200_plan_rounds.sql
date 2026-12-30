-- YOUR NEXT PLAN: old plans are kept, and the next one is a draft until it starts (Plans/plan-rounds.md).
--
--   life_plan_rounds: one row per plan that is over: how it went, and a whole copy of it. Kept until the person
--      deletes it. No browser session can insert or change one; the functions below write them.
--   life_plan_drafts: the answers for the next plan, while it is being written. The live plan is untouched by it.
--      Written key by key, so two devices never undo each other's other answers.
--   start_life_plan_round: in ONE transaction, keeps the plan as it is, applies the changes that make the next
--      one (through apply_life_plan_changes, with its revision lock) and clears the draft. All or nothing.
--   keep_life_plan_round: keeps the plan as it is and changes nothing. "Start over" calls it first.
--
-- Additive. Needs part 2 (20261230150100). Undo: rollback/20261230150200_plan_rounds.down.sql.

CREATE TABLE IF NOT EXISTS public.life_plan_rounds (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- No foreign key to life_plans: an old plan outlives the row it was copied from.
  plan_id    UUID        NOT NULL,
  change_id  UUID        NOT NULL,
  scope      TEXT        NOT NULL CONSTRAINT life_plan_rounds_scope_check CHECK (scope IN ('season', 'whole', 'start_over')),
  outcome    TEXT        CONSTRAINT life_plan_rounds_outcome_check CHECK (outcome IN ('did', 'partly', 'no')),
  look_back  TEXT        NOT NULL DEFAULT '' CONSTRAINT life_plan_rounds_look_back_check CHECK (char_length(look_back) <= 5000),
  title      TEXT        NOT NULL DEFAULT '' CONSTRAINT life_plan_rounds_title_check CHECK (char_length(title) <= 2000),
  started_on DATE,
  ended_on   DATE        NOT NULL,
  plan       JSONB       NOT NULL CONSTRAINT life_plan_rounds_plan_check CHECK (jsonb_typeof(plan) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT life_plan_rounds_change_key UNIQUE (user_id, change_id)
);
CREATE INDEX IF NOT EXISTS idx_life_plan_rounds_user ON public.life_plan_rounds (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.life_plan_drafts (
  user_id    UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  answers    JSONB       NOT NULL DEFAULT '{}'::jsonb
    CONSTRAINT life_plan_drafts_answers_check CHECK (jsonb_typeof(answers) = 'object' AND octet_length(answers::text) <= 500000),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.life_plan_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_plan_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.life_plan_rounds, public.life_plan_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.life_plan_rounds TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.life_plan_drafts TO authenticated;

CREATE POLICY life_plan_rounds_select_own ON public.life_plan_rounds FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY life_plan_rounds_delete_own ON public.life_plan_rounds FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY life_plan_drafts_select_own ON public.life_plan_drafts FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY life_plan_drafts_insert_own ON public.life_plan_drafts FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY life_plan_drafts_update_own ON public.life_plan_drafts FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY life_plan_drafts_delete_own ON public.life_plan_drafts FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

SELECT public.attach_storage_count('life_plan_rounds', 'user_id');
SELECT public.attach_storage_count('life_plan_drafts', 'user_id');

-- Lay a few answers over the draft. A key sent as null is taken out of it.
CREATE OR REPLACE FUNCTION public.save_life_plan_draft(p_answers JSONB)
RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'save_life_plan_draft needs an object' USING ERRCODE = '22023';
  END IF;
  INSERT INTO life_plan_drafts AS d (user_id, answers) VALUES ((SELECT auth.uid()), jsonb_strip_nulls(p_answers))
  ON CONFLICT (user_id) DO UPDATE SET answers = jsonb_strip_nulls(d.answers || p_answers), updated_at = now();
END;
$$;

-- The one writer of life_plan_rounds. It takes the copy itself, so nobody can file a made-up plan as an old one.
CREATE OR REPLACE FUNCTION private.life_plan_keep_round(p_user UUID, p_plan UUID, p_change UUID, p_scope TEXT, p_outcome TEXT, p_look_back TEXT, p_ended DATE)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF p_user IS DISTINCT FROM (SELECT auth.uid())
     OR NOT EXISTS (SELECT 1 FROM public.life_plans WHERE id = p_plan AND user_id = p_user) THEN
    RAISE EXCEPTION 'Not your plan' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.life_plan_rounds (user_id, plan_id, change_id, scope, outcome, look_back, title, started_on, ended_on, plan)
  SELECT p_user, p_plan, p_change, p_scope, p_outcome, coalesce(p_look_back, ''), coalesce(left(s.sentence, 2000), ''), s.started_on, p_ended,
         private.life_plan_copy(p_plan)
    FROM (SELECT 1) one
    LEFT JOIN LATERAL (
      SELECT sentence, started_on FROM public.life_plan_seasons WHERE plan_id = p_plan AND ended_on IS NULL ORDER BY started_on DESC NULLS LAST LIMIT 1
    ) s ON true
  ON CONFLICT ON CONSTRAINT life_plan_rounds_change_key DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.keep_life_plan_round(p_change_id UUID, p_scope TEXT, p_ended_on DATE)
RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan UUID;
BEGIN
  SELECT id INTO v_plan FROM life_plans WHERE user_id = (SELECT auth.uid()) FOR UPDATE;
  IF v_plan IS NULL THEN RETURN; END IF;
  PERFORM private.life_plan_keep_round((SELECT auth.uid()), v_plan, p_change_id, p_scope, NULL, '', p_ended_on);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_life_plan_round(
  p_changes JSONB, p_expected_rev INTEGER, p_change_id UUID, p_scope TEXT, p_outcome TEXT, p_look_back TEXT, p_ended_on DATE)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan UUID;
  v_rev INTEGER;
BEGIN
  SELECT id, revision INTO v_plan, v_rev FROM life_plans WHERE id = (p_changes ->> 'plan_id')::uuid FOR UPDATE;
  IF v_plan IS NULL THEN
    RAISE EXCEPTION 'No such plan, or it is not yours' USING ERRCODE = '42501';
  END IF;
  -- Pressed twice, or the reply was lost: the next plan has started already.
  IF EXISTS (SELECT 1 FROM life_plan_rounds WHERE user_id = (SELECT auth.uid()) AND change_id = p_change_id) THEN
    RETURN v_rev;
  END IF;
  PERFORM private.life_plan_keep_round((SELECT auth.uid()), v_plan, p_change_id, p_scope, p_outcome, p_look_back, p_ended_on);
  v_rev := apply_life_plan_changes(p_changes, p_expected_rev, p_change_id);
  DELETE FROM life_plan_drafts WHERE user_id = (SELECT auth.uid());
  RETURN v_rev;
END;
$$;

REVOKE ALL ON FUNCTION public.save_life_plan_draft(JSONB), public.keep_life_plan_round(UUID, TEXT, DATE),
  public.start_life_plan_round(JSONB, INTEGER, UUID, TEXT, TEXT, TEXT, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_life_plan_draft(JSONB), public.keep_life_plan_round(UUID, TEXT, DATE),
  public.start_life_plan_round(JSONB, INTEGER, UUID, TEXT, TEXT, TEXT, DATE) TO authenticated;
REVOKE ALL ON FUNCTION private.life_plan_keep_round(UUID, UUID, UUID, TEXT, TEXT, TEXT, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.life_plan_keep_round(UUID, UUID, UUID, TEXT, TEXT, TEXT, DATE) TO authenticated;

NOTIFY pgrst, 'reload schema';
