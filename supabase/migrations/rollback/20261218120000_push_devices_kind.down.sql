-- Undo 20261218120000_push_devices_kind.sql. The phone app's rows have no
-- browser address and cannot exist without the new columns, so they go first
-- (a phone registers itself again the next time the app opens). Browser rows
-- are untouched.
delete from public.push_devices where kind = 'app';
alter table public.push_devices drop constraint if exists push_devices_kind_whole;
alter table public.push_devices drop constraint if exists push_devices_fcm_token_length;
alter table public.push_devices drop constraint if exists push_devices_fcm_token_key;
alter table public.push_devices drop constraint if exists push_devices_kind_check;
alter table public.push_devices drop column if exists fcm_token;
alter table public.push_devices drop column if exists kind;
alter table public.push_devices alter column endpoint set not null;
alter table public.push_devices alter column p256dh set not null;
alter table public.push_devices alter column auth set not null;
