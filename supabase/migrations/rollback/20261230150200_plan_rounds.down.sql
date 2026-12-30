-- Undo of 20261230150200_plan_rounds.sql. DELETES EVERY KEPT OLD PLAN AND DRAFT: export both tables first, and ask the owner.
DROP FUNCTION IF EXISTS public.start_life_plan_round(JSONB, INTEGER, UUID, TEXT, TEXT, TEXT, DATE);
DROP FUNCTION IF EXISTS public.keep_life_plan_round(UUID, TEXT, DATE);
DROP FUNCTION IF EXISTS public.save_life_plan_draft(JSONB);
DROP FUNCTION IF EXISTS private.life_plan_keep_round(UUID, UUID, UUID, TEXT, TEXT, TEXT, DATE);
DELETE FROM public.user_storage_tables WHERE table_name IN ('life_plan_rounds', 'life_plan_drafts');
DROP TABLE IF EXISTS public.life_plan_drafts;
DROP TABLE IF EXISTS public.life_plan_rounds;
NOTIFY pgrst, 'reload schema';
