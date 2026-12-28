-- The "Comment QUIT" bot (his ask, 2026-12-28): who was already answered on Instagram, and the bot's own memory.
-- Undo: rollback/20261228120000_instagram_quit_reply.down.sql
--
-- instagram_replies: one row per comment that asked for the tools. Ids only: never the comment's words, never a name.
-- A person who asks twice under the same post is answered once. Rows go after 30 days; Instagram allows an answer for
-- only 7 days after a comment, so a forgotten comment can never be answered again.
--
-- instagram_bot: one row. The key to the account (Instagram's last 60 days, so the bot renews it and must keep the new
-- one), what was read last, and since when it is failing.
--
-- ACCESS. Row security on, NO policies, no rights for browsers: only the server reads or writes them.

create table if not exists public.instagram_replies (
  comment_id text primary key check (length(comment_id) between 1 and 100),
  media_id text not null check (length(media_id) between 1 and 100),
  commenter_id text not null check (length(commenter_id) between 1 and 100),
  commented_at timestamptz not null,
  status text not null default 'waiting' check (status in ('waiting', 'sent', 'gave_up')),
  attempts integer not null default 0 check (attempts between 0 and 20),
  next_try_at timestamptz not null default now(),
  done_at timestamptz,
  created_at timestamptz not null default now(),
  constraint instagram_replies_done_has_time check ((status = 'waiting') = (done_at is null)),
  constraint instagram_replies_once_per_person_and_post unique (media_id, commenter_id)
);

create index if not exists instagram_replies_waiting_idx on public.instagram_replies (next_try_at) where status = 'waiting';

create table if not exists public.instagram_bot (
  id integer primary key default 1 check (id = 1),
  access_token text,
  -- fingerprint of the key in the server's settings; a different one means the owner pasted a new key
  setting_hash text,
  token_checked_at timestamptz,
  account_id text,
  username text,
  -- post id -> how many comments it had, and when they were last read
  seen jsonb not null default '{}'::jsonb check (jsonb_typeof(seen) = 'object'),
  running_until timestamptz,
  failing_since timestamptz,
  warned_at timestamptz
);
insert into public.instagram_bot (id) values (1) on conflict (id) do nothing;

alter table public.instagram_replies enable row level security;
alter table public.instagram_bot enable row level security;
revoke all on public.instagram_replies from anon, authenticated;
revoke all on public.instagram_bot from anon, authenticated;

comment on table public.instagram_replies is
  'Instagram comments that asked for the quit tools, and whether they were answered. Ids only, kept 30 days. Service-role access only: RLS on, no policies.';
comment on table public.instagram_bot is
  'The Instagram bot''s one row of memory, with the account''s key. Service-role access only: RLS on, no policies.';

select cron.schedule(
  'instagram-replies-forget-old',
  '45 3 * * *',
  $$delete from public.instagram_replies where created_at < now() - interval '30 days'$$
);

notify pgrst, 'reload schema';
