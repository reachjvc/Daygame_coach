-- Three small locks, one change (the owner's yes, 2026-12-18: "take your recommendations").
-- Undo: rollback/20261218130000_crash_ceiling_and_server_only_corpus.down.sql
--
-- 1. A CEILING ON CRASH REPORTS.
--    `/api/errors` is open to signed-out callers on purpose (a crash before sign-in is the one
--    nobody reports by hand), so it is the one write anybody can make. Each new fault is a row of
--    up to about 7 KB. The route's rate limit lives in one server copy's memory, and the clean-up
--    (`prune_error_reports`) runs once a night. The database is on Supabase's Free plan, whose
--    limit is 500 MB for everything; a full database stops every save on the site. So the table
--    itself now refuses a NEW fault past 200 in the last hour or 5,000 kept in all. At 5,000 rows
--    of at most ~7 KB it can never pass ~40 MB.
--    A repeat of a known fault is an UPDATE of its counter and is never refused.
--    Real use: 38 rows in 3.5 months (checked 2026-12-18), so neither number is near.
--    Two inserts at the same instant can both pass at 199: a one-row overshoot, which is fine
--    for a ceiling whose job is to stop thousands.
--    The refusal is SQLSTATE 54000 (program_limit_exceeded); `recordErrorReports` skips the
--    refused report instead of failing the request.
--
-- 2. THE COACHING CORPUS IS SERVER-ONLY.
--    `embeddings` holds the research corpus behind Ask Coach. A policy let every signed-in
--    account read all of it through the database web API, while the app reads it only with
--    the service role (every read in src/db/embeddingsRepo.ts, checked 2026-12-18). Same
--    setting as `embeddings_test` since 20260902140000: row security on, no policy, no client
--    rights. The two match functions lose their client rights too (they found nothing for a
--    client anyway once the table is closed).
--
-- 3. ONLY THE NIGHTLY JOB RUNS THE CRASH CLEAN-UP.
--    `prune_error_reports()` is SECURITY DEFINER and could be called by any client. It deletes
--    only what the nightly job would, but a function with owner rights has no business being
--    open to everybody. The job runs as postgres, the function's owner, so it keeps working.

-- 1 -------------------------------------------------------------------------------------------
create index if not exists error_reports_first_seen_idx on public.error_reports (first_seen_at desc);

create or replace function public.error_reports_ceiling()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent integer;
  kept integer;
begin
  -- Counted with a limit, so the check costs at most one ceiling's worth of rows.
  select count(*) into recent
    from (select 1 from public.error_reports
           where first_seen_at > pg_catalog.now() - interval '1 hour'
           limit 200) as r;
  if recent >= 200 then
    raise exception 'error_reports: 200 new faults in the last hour is the most it takes'
      using errcode = '54000';
  end if;

  select count(*) into kept
    from (select 1 from public.error_reports limit 5000) as k;
  if kept >= 5000 then
    raise exception 'error_reports: 5,000 kept faults is the most it holds'
      using errcode = '54000';
  end if;

  return new;
end;
$$;

drop trigger if exists error_reports_ceiling on public.error_reports;
create trigger error_reports_ceiling
  before insert on public.error_reports
  for each row execute function public.error_reports_ceiling();

-- 2 -------------------------------------------------------------------------------------------
drop policy if exists embeddings_select_authenticated on public.embeddings;
alter table public.embeddings enable row level security;
revoke all on public.embeddings from anon, authenticated;

revoke execute on function public.match_embeddings(vector, double precision, integer) from public, anon, authenticated;
grant execute on function public.match_embeddings(vector, double precision, integer) to service_role;
revoke execute on function public.match_embeddings_test(vector, double precision, integer) from public, anon, authenticated;
grant execute on function public.match_embeddings_test(vector, double precision, integer) to service_role;

-- 3 -------------------------------------------------------------------------------------------
revoke execute on function public.prune_error_reports() from public, anon, authenticated;
