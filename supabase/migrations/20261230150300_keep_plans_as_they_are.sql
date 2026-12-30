-- EVERY PLAN AS IT STANDS TODAY IS KEPT ONCE (Plans/plan-rounds.md).
--
-- An old plan is normally kept at the moment the next one starts. This keeps a whole copy of each written plan now,
-- before anybody starts a next one with the new screens. It shows under "Earlier plans", read only.
-- Copy spaces and plans with no season, north star or goal are left out. Adds rows only; running it again adds none.
--
-- Undo: none needed. The rows are the owner's to delete, on the page.

INSERT INTO public.life_plan_rounds (user_id, plan_id, change_id, scope, title, started_on, ended_on, plan)
SELECT p.user_id, p.id, gen_random_uuid(), 'season', coalesce(left(s.sentence, 2000), ''), s.started_on, current_date,
       private.life_plan_copy(p.id)
  FROM public.life_plans p
  LEFT JOIN LATERAL (
    SELECT sentence, started_on FROM public.life_plan_seasons
     WHERE plan_id = p.id AND ended_on IS NULL ORDER BY started_on DESC NULLS LAST LIMIT 1
  ) s ON true
 WHERE NOT EXISTS (SELECT 1 FROM public.plan_sandboxes c WHERE c.sandbox_user_id = p.user_id)
   AND NOT EXISTS (SELECT 1 FROM public.life_plan_rounds r WHERE r.plan_id = p.id)
   AND (s.sentence IS NOT NULL
        OR EXISTS (SELECT 1 FROM public.life_plan_goals g WHERE g.plan_id = p.id)
        OR EXISTS (SELECT 1 FROM public.life_plan_north_stars n WHERE n.plan_id = p.id));
