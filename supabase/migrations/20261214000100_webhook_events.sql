-- ------------------------------------------------------------------
-- PremiumSkin Aesthetic — log of payment webhooks
--
-- Runs after 20261214000000_booking_payments.sql. Additive.
--
--   webhook_events  one row per genuine (signature-checked) event from Paystack
--                   or Flutterwave. A redelivery of the same event raises
--                   `attempts` instead of adding a row.
--
-- This is a log for troubleshooting, not a source of truth: an order or
-- booking becomes paid only through mark_order_paid() / mark_booking_paid().
-- The event body is not kept, because it contains customer details.
-- `reference` has no foreign key: it may name an order, a booking payment or
-- nothing this site knows.
-- ------------------------------------------------------------------

create table if not exists public.webhook_events (
  id bigint generated always as identity primary key,
  provider text not null check (provider in ('paystack', 'flutterwave')),
  -- SHA-256 of the event exactly as received.
  event_key text not null check (event_key ~ '^[0-9a-f]{64}$'),
  event_type text check (char_length(event_type) <= 100),
  reference text check (char_length(reference) <= 100),
  transaction_id text check (char_length(transaction_id) <= 100),
  -- 'processed' checked with the provider · 'ignored' not about a payment here
  -- 'retry' could not be checked; the provider was asked to send it again
  outcome text not null check (outcome in ('processed', 'ignored', 'retry')),
  attempts integer not null default 1 check (attempts > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, event_key)
);
create index if not exists webhook_events_reference_idx on public.webhook_events (reference) where reference is not null;
create index if not exists webhook_events_created_idx on public.webhook_events (created_at desc);

create or replace function public.record_webhook_event(
  p_provider text, p_event_key text, p_event_type text, p_reference text, p_transaction_id text, p_outcome text
)
returns void
language sql
set search_path = ''
as $$
  insert into public.webhook_events as w (provider, event_key, event_type, reference, transaction_id, outcome)
  values (p_provider, p_event_key, left(p_event_type, 100), left(p_reference, 100), left(p_transaction_id, 100), p_outcome)
  on conflict (provider, event_key) do update
  set attempts = w.attempts + 1,
      updated_at = now(),
      -- Once processed, a later failed redelivery does not undo that.
      outcome = case when w.outcome = 'processed' then w.outcome else excluded.outcome end;
$$;

revoke execute on function public.record_webhook_event(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_webhook_event(text, text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------- row level security
-- Administrators may read; nobody can write from a browser.

alter table public.webhook_events enable row level security;
revoke all on public.webhook_events from anon, authenticated;
grant select on public.webhook_events to authenticated;
grant select, insert, update, delete on public.webhook_events to service_role;

drop policy if exists "webhook_events: admin read" on public.webhook_events;
create policy "webhook_events: admin read" on public.webhook_events for select to authenticated using ((select public.is_admin()));
