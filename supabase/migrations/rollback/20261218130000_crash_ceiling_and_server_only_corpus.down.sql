-- Undo 20261218130000_crash_ceiling_and_server_only_corpus.sql. Puts back the rights and the
-- policy as they were on 2026-12-18 (read from the live catalog before the change).
-- No row changes either way.

-- 3
grant execute on function public.prune_error_reports() to public, anon, authenticated;

-- 2
grant execute on function public.match_embeddings_test(vector, double precision, integer) to public, anon, authenticated;
grant execute on function public.match_embeddings(vector, double precision, integer) to public, anon, authenticated;
grant select, insert, update, delete, references, trigger on public.embeddings to anon, authenticated;
create policy embeddings_select_authenticated on public.embeddings for select using (auth.uid() is not null);

-- 1
drop trigger if exists error_reports_ceiling on public.error_reports;
drop function if exists public.error_reports_ceiling();
drop index if exists public.error_reports_first_seen_idx;
