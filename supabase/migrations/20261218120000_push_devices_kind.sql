-- A DEVICE IS EITHER A BROWSER (web push) OR THE PHONE APP (Firebase Cloud Messaging).
--
-- Until now every `push_devices` row was a browser: an address (`endpoint`) and
-- two keys (`p256dh`, `auth`). The phone app (Plans/app.md, step 6) is reached
-- through Firebase with one secret token instead. This adds:
--   `kind`       'web' (every row that exists today) or 'app'
--   `fcm_token`  the phone app's Firebase token; unique, so a phone shared by two
--                accounts has one row, held by whoever registered it last
-- and lets the three browser columns be empty for an app row. A check keeps the
-- two shapes apart: a web row has all three browser columns and no token; an app
-- row has a token and none of the three. So no row can be half of each.
--
-- Safe to run before the code that uses it: existing rows become kind 'web' and
-- keep every value; nothing is deleted. The server sends to phones only once the
-- Firebase key is set (src/notifications/fcmSender.ts), so apply this first.
-- Row security is unchanged: the table has no client policy at all, and the token
-- is as private as a browser's address (never returned by any read).
-- Undo: rollback/20261218120000_push_devices_kind.down.sql.

alter table public.push_devices add column if not exists kind text not null default 'web';
alter table public.push_devices add column if not exists fcm_token text;

alter table public.push_devices alter column endpoint drop not null;
alter table public.push_devices alter column p256dh drop not null;
alter table public.push_devices alter column auth drop not null;

alter table public.push_devices drop constraint if exists push_devices_kind_check;
alter table public.push_devices add constraint push_devices_kind_check check (kind in ('web', 'app'));

alter table public.push_devices drop constraint if exists push_devices_fcm_token_key;
alter table public.push_devices add constraint push_devices_fcm_token_key unique (fcm_token);

alter table public.push_devices drop constraint if exists push_devices_fcm_token_length;
alter table public.push_devices add constraint push_devices_fcm_token_length check (fcm_token is null or length(fcm_token) between 20 and 4096);

alter table public.push_devices drop constraint if exists push_devices_kind_whole;
alter table public.push_devices add constraint push_devices_kind_whole check (
  (kind = 'web' and endpoint is not null and p256dh is not null and auth is not null and fcm_token is null)
  or (kind = 'app' and fcm_token is not null and endpoint is null and p256dh is null and auth is null)
);
