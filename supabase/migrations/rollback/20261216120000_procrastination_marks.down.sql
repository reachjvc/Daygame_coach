-- ============================================================================
-- THE WAY BACK FROM 20261216120000_procrastination_marks.sql.
--
-- DESTRUCTIVE: DELETES EVERY PROCRASTINATION MARK.
-- Run only on the owner's word.
-- ============================================================================

drop table if exists public.procrastination_marks;

notify pgrst, 'reload schema';
