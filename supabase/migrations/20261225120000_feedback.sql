-- The feedback flag: somewhere for a visitor's note to land (his picks, 2026-12-25: the flag hanging from the top bar,
-- with "Give feedback" shown beside it for a few seconds whenever a new tool opens; on every page but the front page;
-- read on a page of the site he checks, not by email).
-- Undo: rollback/20261225120000_feedback.down.sql
--
-- WHAT A ROW IS. One note sent from the flag's form: the kind tapped (broken, confusing, idea, like), the words typed,
-- an email only if the visitor wrote one for a reply, and where it was sent from: the page's address, the screen's
-- title, the tool, the kind of device and the screen size, and whether it came from the phone app. Never an answer the
-- visitor gave in a tool, never the network address, never the browser string. A signed-in visitor's note carries the
-- account, so a reply can reach him; it goes when the account is deleted.
--
-- OPEN TO SIGNED-OUT VISITORS ON PURPOSE: most people who use the quit tool have no account. So the route is open, and
-- the bot check is a ceiling: in memory per network address (`/api/feedback`), and here, at most 60 new notes in the
-- last hour and 5,000 kept (the `coaching_applications` idea).
--
-- ACCESS. Row security on, NO policies, no rights for the public or logged-in roles: only the server, holding the
-- service key, writes (`/api/feedback`) or reads (`/admin/feedback`, his accounts only). Same setting as
-- `error_reports` and `coaching_applications`.
--
-- KEPT HOW LONG. A year from when it came in, then deleted nightly (he can delete any row sooner). Claude's pick, written
-- in data-protection.md.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text check (kind in ('broken', 'confusing', 'idea', 'like')),
  body text not null default '' check (length(body) <= 2000),
  email text check (email is null or (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  -- the page's address without its query, and the screen's title as the visitor saw it
  path text not null check (path ~ '^/[A-Za-z0-9/_.-]{0,199}$'),
  screen text check (length(screen) <= 80),
  tool text check (tool ~ '^[a-z0-9]{1,20}$'),
  device text check (device in ('phone', 'tablet', 'computer')),
  width integer check (width between 1 and 10000),
  height integer check (height between 1 and 10000),
  from_app boolean not null default false,
  user_id uuid references auth.users (id) on delete cascade,
  status text not null default 'new' check (status in ('new', 'done')),
  -- a note says something: a kind tapped, or words typed
  constraint feedback_says_something check (kind is not null or length(btrim(body)) > 0)
);

create index if not exists feedback_created_idx on public.feedback (created_at desc);
create index if not exists feedback_user_idx on public.feedback (user_id);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

comment on table public.feedback is
  'The feedback flag: notes visitors send from any page but the front page (kind, words, optional email, page, screen, device). Service-role access only: RLS on, no policies.';

create or replace function public.feedback_ceiling()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent integer;
  kept integer;
begin
  select count(*) into recent
    from (select 1 from public.feedback
           where created_at > pg_catalog.now() - interval '1 hour'
           limit 60) as r;
  if recent >= 60 then
    raise exception 'feedback: 60 new notes in the last hour is the most it takes'
      using errcode = '54000';
  end if;

  select count(*) into kept
    from (select 1 from public.feedback limit 5000) as k;
  if kept >= 5000 then
    raise exception 'feedback: 5,000 kept notes is the most it holds'
      using errcode = '54000';
  end if;
  return new;
end;
$$;

revoke execute on function public.feedback_ceiling() from public, anon, authenticated;

drop trigger if exists feedback_ceiling on public.feedback;
create trigger feedback_ceiling before insert on public.feedback
  for each row execute function public.feedback_ceiling();

-- NIGHTLY: notes older than a year go.
create or replace function public.feedback_forget_old()
returns void
language sql
security definer
set search_path = ''
as $$ delete from public.feedback where created_at < pg_catalog.now() - interval '1 year' $$;

revoke execute on function public.feedback_forget_old() from public, anon, authenticated;

select cron.schedule('feedback-forget-old', '45 3 * * *', $$select public.feedback_forget_old()$$);

notify pgrst, 'reload schema';
