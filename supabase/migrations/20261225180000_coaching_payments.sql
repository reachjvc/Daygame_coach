-- Coaching payments: the record of who paid for the 30 days (his ask, 2026-12-25: "Lets build the stripe feature
-- anyway, so i can just slot it in when i have it").
-- Undo: rollback/20261225180000_coaching_payments.down.sql
--
-- WHAT A ROW IS. One accepted application's payment: Stripe's ids, the amount, the terms he ticked and when. Never a
-- card, never what he quits, never his email (Stripe holds that).
--
-- ONE ROW PER APPLICATION AND MODE. Test-key payments (livemode false) and real ones never share a row, so a rehearsal
-- can never count as paid. A lapsed Stripe page is replaced on the same row (`attempt` goes up).
--
-- KEPT WHEN THE ACCOUNT GOES. Danish bookkeeping law wants payment records for five years after the financial year, so
-- the links to the account and the application are emptied and the amount and Stripe ids stay. The nightly job removes
-- paid rows after six years, and rows nobody paid after 30 days (a Stripe page lives 24 hours).
--
-- ACCESS. Row security on, NO policies, no rights for browsers: only the server writes it, from Stripe's own answer.

create table if not exists public.coaching_payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.coaching_applications (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  livemode boolean not null,
  attempt integer not null default 1 check (attempt between 1 and 1000),
  stripe_session_id text not null unique check (length(stripe_session_id) between 1 and 255),
  stripe_payment_intent_id text unique check (length(stripe_payment_intent_id) between 1 and 255),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  refunded_cents integer not null default 0 check (refunded_cents between 0 and amount_cents),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  -- the charity the buyer picked for its share, by its id in the site's list; null: none asked or picked
  charity text check (charity ~ '^[a-z0-9-]{1,40}$'),
  terms_id text not null check (terms_id ~ '^coaching-terms-v[0-9]+$'),
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  constraint coaching_payments_paid_has_time check ((status = 'paid') = (paid_at is not null)),
  constraint coaching_payments_one_per_application unique (application_id, livemode)
);

create index if not exists coaching_payments_user_idx on public.coaching_payments (user_id);

alter table public.coaching_payments enable row level security;
revoke all on public.coaching_payments from anon, authenticated;

comment on table public.coaching_payments is
  'Payments for coaching, one per accepted application and Stripe mode. Written only by the server from Stripe''s answer. Service-role access only: RLS on, no policies.';

select cron.schedule(
  'coaching-payments-forget-old',
  '35 3 * * *',
  $$delete from public.coaching_payments
     where (status = 'pending' and terms_accepted_at < now() - interval '30 days')
        or (status = 'paid' and paid_at < now() - interval '6 years')$$
);

notify pgrst, 'reload schema';
