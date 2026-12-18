-- ============================================================================
-- THE WAY BACK FROM 20261218110000_deleted_accounts.sql.
--
-- DESTRUCTIVE: DELETES THE LIST OF DELETED ACCOUNTS. After this, a restored
-- backup copy can no longer be cleaned of people who asked to be deleted.
-- Export the list first. Run only on the owner's word.
-- ============================================================================

drop trigger if exists record_deleted_account on public.profiles;
drop function if exists public.record_deleted_account();
drop table if exists public.deleted_accounts;

notify pgrst, 'reload schema';
