-- ------------------------------------------------------------------
-- PremiumSkin Aesthetic — online payment for treatment bookings
--
-- Runs after 20261213000000_store_schema.sql. Additive: existing bookings are
-- kept and become payment_status = 'not_required'.
--
--   bookings          gains the customer's account, the price charged and the
--                     current payment state.
--   booking_payments  one row per attempt at the payment provider. A booking
--                     can need several (a declined card, then a retry).
--
-- Like orders, these are WRITTEN ONLY by the API server (secret key). A
-- booking becomes paid only through mark_booking_paid(), which the server
-- calls after verifying the transaction with the provider.
-- ------------------------------------------------------------------

alter table public.bookings
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  -- Whole Naira, copied from the server's price list when the booking is made.
  add column if not exists price integer check (price > 0),
  -- 'review': money arrived but did not match the booking; staff must check it.
  add column if not exists payment_status text not null default 'not_required'
    check (payment_status in ('not_required', 'pending', 'paid', 'failed', 'cancelled', 'review')),
  add column if not exists payment_reference text check (char_length(payment_reference) <= 60),
  add column if not exists paid_at timestamptz;

create index if not exists bookings_user_idx on public.bookings (user_id, created_at desc);
create index if not exists bookings_email_idx on public.bookings (email);

create table if not exists public.booking_payments (
  reference text primary key check (char_length(reference) <= 60),
  booking_id text not null references public.bookings (id) on delete cascade,
  provider text not null check (provider in ('paystack', 'flutterwave')),
  amount integer not null check (amount > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled', 'review')),
  authorization_url text check (char_length(authorization_url) <= 500),
  -- Provider's verified transaction summary (never card details).
  payment jsonb,
  note text check (char_length(note) <= 300),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists booking_payments_booking_idx on public.booking_payments (booking_id);
create index if not exists booking_payments_created_idx on public.booking_payments (created_at desc);

drop trigger if exists touch_updated_at on public.booking_payments;
create trigger touch_updated_at before update on public.booking_payments
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- transactional operations

-- Same contract as before (false = slot full), plus the new columns. An unpaid
-- booking holds its slot for 30 minutes, so an abandoned checkout cannot block
-- it for ever (keep in step with unpaidHoldMinutes in src/shared/booking.js).
create or replace function public.create_booking(p_booking jsonb, p_capacity int)
returns boolean
language plpgsql
set search_path = ''
as $$
declare b public.bookings := jsonb_populate_record(null::public.bookings, p_booking);
begin
  if b.time is not null then
    perform pg_advisory_xact_lock(hashtext('booking:' || b.date || ':' || b.time));
    if (
      select count(*) from public.bookings x
      where x.date = b.date and x.time = b.time and x.status in ('requested', 'confirmed')
        and (x.payment_status in ('not_required', 'paid', 'review') or x.created_at > now() - interval '30 minutes')
    ) >= p_capacity then
      return false;
    end if;
  end if;
  insert into public.bookings (id, user_id, treatment_id, treatment_name, date, time, time_window, full_name, email, phone, notes, price, payment_status)
  values (b.id, b.user_id, b.treatment_id, b.treatment_name, b.date, b.time, b.time_window, b.full_name, b.email, b.phone, b.notes, b.price, coalesce(b.payment_status, 'not_required'));
  return true;
end;
$$;

-- Records a new attempt and makes it the booking's current one. The amount is
-- always the booking's own price. False = already paid, or nothing to pay.
create or replace function public.add_booking_payment(p_booking_id text, p_reference text, p_provider text, p_authorization_url text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or v_booking.payment_status in ('not_required', 'paid', 'review') then
    return false;
  end if;
  insert into public.booking_payments (reference, booking_id, provider, amount, authorization_url)
  values (p_reference, p_booking_id, p_provider, v_booking.price, p_authorization_url);
  update public.bookings set payment_reference = p_reference, payment_status = 'pending' where id = p_booking_id;
  return true;
end;
$$;

-- Records a VERIFIED payment exactly once, however often it is called.
--   'paid'       this call marked the booking paid
--   'duplicate'  the booking was already paid by another transaction; this
--                one is kept for review (the customer is owed a refund)
--   'unchanged'  already recorded, or unknown reference
-- A booking with an exact time slot is confirmed at the same moment, provided
-- the slot is still free; otherwise staff confirm the appointment time.
create or replace function public.mark_booking_paid(p_reference text, p_payment jsonb, p_capacity int)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_id text;
  v_booking public.bookings;
  v_status text;
  v_confirm boolean := false;
begin
  select booking_id into v_id from public.booking_payments where reference = p_reference;
  if not found then return 'unchanged'; end if;
  select * into v_booking from public.bookings where id = v_id for update;
  select status into v_status from public.booking_payments where reference = p_reference for update;
  if v_status in ('paid', 'review') then return 'unchanged'; end if;

  if v_booking.payment_status = 'paid' then
    update public.booking_payments
    set status = 'review', payment = p_payment, paid_at = now(), note = 'Duplicate payment: this booking was already paid. Refund due.'
    where reference = p_reference;
    return 'duplicate';
  end if;

  if v_booking.time is not null and v_booking.status = 'requested' then
    perform pg_advisory_xact_lock(hashtext('booking:' || v_booking.date || ':' || v_booking.time));
    v_confirm := (
      select count(*) from public.bookings x
      where x.id <> v_id and x.date = v_booking.date and x.time = v_booking.time and x.status in ('requested', 'confirmed')
        and x.payment_status in ('not_required', 'paid', 'review')
    ) < p_capacity;
  end if;

  update public.booking_payments set status = 'paid', payment = p_payment, paid_at = now(), note = null where reference = p_reference;
  update public.bookings
  set payment_status = 'paid', payment_reference = p_reference, paid_at = now(),
      status = case when v_confirm then 'confirmed' else status end
  where id = v_id;
  return 'paid';
end;
$$;

-- Any outcome other than paid. Never overwrites a payment that was recorded.
create or replace function public.set_booking_payment_status(p_reference text, p_status text, p_note text default null, p_payment jsonb default null)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_id text;
  v_booking public.bookings;
  v_status text;
begin
  if p_status not in ('pending', 'failed', 'cancelled', 'review') then
    raise exception 'Bookings are marked paid through mark_booking_paid only';
  end if;
  select booking_id into v_id from public.booking_payments where reference = p_reference;
  if not found then return false; end if;
  select * into v_booking from public.bookings where id = v_id for update;
  select status into v_status from public.booking_payments where reference = p_reference for update;
  if v_status in ('paid', 'review') then return false; end if;

  update public.booking_payments set status = p_status, note = p_note, payment = coalesce(p_payment, payment) where reference = p_reference;
  -- An older attempt must not change a booking that has moved on.
  if v_booking.payment_status not in ('paid', 'review') and (v_booking.payment_reference = p_reference or p_status = 'review') then
    update public.bookings set payment_status = p_status, payment_reference = p_reference where id = v_id;
  end if;
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.create_booking(jsonb, int)',
    'public.add_booking_payment(text, text, text, text)',
    'public.mark_booking_paid(text, jsonb, int)',
    'public.set_booking_payment_status(text, text, text, jsonb)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------- row level security
-- Administrators may read; nobody can write from a browser.

alter table public.booking_payments enable row level security;
revoke all on public.booking_payments from anon, authenticated;
grant select on public.booking_payments to authenticated;
grant select, insert, update, delete on public.booking_payments to service_role;

drop policy if exists "booking_payments: admin read" on public.booking_payments;
create policy "booking_payments: admin read" on public.booking_payments for select to authenticated using ((select public.is_admin()));
