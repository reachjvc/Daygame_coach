-- "Talk to a coach": somewhere for the application to land (his note, 2026-12-21: "lets also make the talk to a
-- coach page, and the necessary stuff to begin earning money").
-- Undo: rollback/20261224120000_coaching_applications.down.sql
-- (First written as 20261221120000 and never applied anywhere live; renamed on 2026-12-24 when the account, the 18+
-- tick and the kept-how-long rule for accepted rows were added, so it sorts after the migrations that went live since.)
--
-- WHAT A ROW IS. One man asking for a free 15-minute call: his name, the email of his account, what he wants to quit,
-- one line on why, that he ticked "I am 18 or older", and the exact words he ticked to say yes to us keeping them.
-- No payment data lives here (payments come later).
--
-- ONLY FROM AN ACCOUNT WITH A CONFIRMED EMAIL. The route takes an application only from someone signed in, and
-- sign-in needs a confirmed email. So nobody can apply in a stranger's name, and every row costs a script a real
-- inbox: that is the bot check. One open application per account. The email is copied from the account at the tap
-- (never from what the browser sends), and the row goes when the account is deleted.
--
-- HEALTH DATA. "What he wants to quit" and "why" are health information (GDPR Article 9), and the email says who he
-- is. So: a box he ticks himself, next to plain words, with the words and the time stored on the row. The database
-- itself refuses a row without the yes, and without the 18+ tick.
--
-- ACCESS. Row security on, NO policies, no rights for the public or logged-in roles: only the server, holding the
-- service key, writes (`/api/quit/coach`) or reads (`/api/admin/coaching`, behind the admin key). Same setting as
-- `error_reports`, `quit_answers` and `waitlist_emails`.
--
-- A CEILING. The database is on the Free plan, so the table refuses a new row past 30 in the last hour or 2,000 kept
-- (the `error_reports` idea). Real use will be a handful a week.
--
-- KEPT HOW LONG. Applications he did not take up are deleted 90 days after they came in; a man he accepted (status
-- 'accepted') stays a year from his application, so the coaching and its follow-up are covered (nightly; he can
-- delete any row sooner). Claude's pick, written in data-protection.md.

create table if not exists public.coaching_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  email text not null check (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  -- the addiction tiles of the quit page, by id
  quitting text not null check (quitting in ('nicotine', 'alcohol', 'weed', 'porn', 'gambling', 'gaming', 'phone', 'other')),
  why text not null check (length(btrim(why)) between 1 and 500),
  -- he ticked "I am 18 or older" himself
  is_adult boolean not null check (is_adult),
  -- the yes: which words, the exact words, when
  consent_wording_id text not null check (consent_wording_id ~ '^coach-v[0-9]+$'),
  consent_wording text not null check (length(consent_wording) between 20 and 600),
  consent_given_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'called', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

-- One open application per account: a second tap, or a second try, adds nothing (the route answers "sent" either way).
create unique index if not exists coaching_applications_one_open_per_account
  on public.coaching_applications (user_id) where status = 'new';
create index if not exists coaching_applications_user_idx on public.coaching_applications (user_id);
create index if not exists coaching_applications_created_idx on public.coaching_applications (created_at desc);

alter table public.coaching_applications enable row level security;
revoke all on public.coaching_applications from anon, authenticated;

comment on table public.coaching_applications is
  'Talk to a coach: applications for a free 15-minute call, from accounts with a confirmed email. Health data (what he quits, why) with the exact words he ticked and his 18+ tick. Service-role access only: RLS on, no policies.';

create or replace function public.coaching_applications_ceiling()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent integer;
  kept integer;
begin
  select count(*) into recent
    from (select 1 from public.coaching_applications
           where created_at > pg_catalog.now() - interval '1 hour'
           limit 30) as r;
  if recent >= 30 then
    raise exception 'coaching_applications: 30 new applications in the last hour is the most it takes'
      using errcode = '54000';
  end if;

  select count(*) into kept
    from (select 1 from public.coaching_applications limit 2000) as k;
  if kept >= 2000 then
    raise exception 'coaching_applications: 2,000 kept applications is the most it holds'
      using errcode = '54000';
  end if;

  return new;
end;
$$;

revoke execute on function public.coaching_applications_ceiling() from public, anon, authenticated;

drop trigger if exists coaching_applications_ceiling on public.coaching_applications;
create trigger coaching_applications_ceiling
  before insert on public.coaching_applications
  for each row execute function public.coaching_applications_ceiling();

-- NIGHTLY: applications nobody took up go after 90 days; accepted ones a year after they came in.
select cron.schedule(
  'coaching-applications-forget-old',
  '25 3 * * *',
  $$delete from public.coaching_applications
     where (status <> 'accepted' and created_at < now() - interval '90 days')
        or (status = 'accepted' and created_at < now() - interval '365 days')$$
);

notify pgrst, 'reload schema';
