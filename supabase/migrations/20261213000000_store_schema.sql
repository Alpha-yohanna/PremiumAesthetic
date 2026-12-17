-- ------------------------------------------------------------------
-- PremiumSkin Aesthetic — store data (catalogue, orders, bookings, …)
--
-- Runs after 20261209000000_profiles_and_roles.sql, which provides
-- public.profiles and public.is_admin().
--
-- Who may touch what
--   • The website browser (publishable key) reads the public catalogue and
--     live announcements, and a customer reads their OWN profile and orders.
--   • Administrators (profiles.role = 'admin') may read everything and edit
--     catalogue content, announcements and settings.
--   • Orders, bookings, subscribers and the stock ledger are WRITTEN ONLY by
--     the API server (server/), which uses the secret key. Nothing a browser
--     can send directly is able to create an order or mark one as paid.
--
-- Every table has Row Level Security enabled. Additive only: nothing is
-- dropped except policies/triggers this file itself (re)creates.
-- ------------------------------------------------------------------

-- ---------------------------------------------------------------- helpers

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- profiles: e-mail copy
-- The dashboard lists customers by e-mail. auth.users is not reachable through
-- the Data API, so a read-only copy is kept on the profile.

alter table public.profiles add column if not exists email text;

create index if not exists profiles_email_idx on public.profiles (lower(email));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    left(new.raw_user_meta_data ->> 'full_name', 120),
    left(new.raw_user_meta_data ->> 'phone', 30),
    lower(new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

update public.profiles p set email = lower(u.email)
from auth.users u where u.id = p.id and p.email is distinct from lower(u.email);

-- Trigger functions are not callable as RPCs.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_profile_email() from public, anon, authenticated;
revoke execute on function public.protect_profile_role() from public, anon, authenticated;

-- Signed-in users may change these columns only. `role` is additionally
-- guarded by the protect_profile_role trigger; `email` follows auth.users.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, role) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

-- ---------------------------------------------------------------- categories

create table if not exists public.categories (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 80),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists categories_name_key on public.categories (lower(name));

-- ---------------------------------------------------------------- products

create sequence if not exists public.product_sku_seq start 1001;

create table if not exists public.products (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 90),
  sku text not null unique default ('PSA-' || nextval('public.product_sku_seq')),
  name text not null check (char_length(name) between 2 and 120),
  category_id text not null references public.categories (id) on update cascade on delete restrict,
  size text check (char_length(size) <= 40),
  short_description text check (char_length(short_description) <= 200),
  description text check (char_length(description) <= 3000),
  how_to_use text check (char_length(how_to_use) <= 2000),
  ingredients text check (char_length(ingredients) <= 3000),
  -- Whole Naira.
  price integer not null check (price > 0),
  sale_price integer check (sale_price > 0 and sale_price < price),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  bestseller boolean not null default false,
  -- Sample entry: the server refuses to sell it for real money.
  placeholder boolean not null default false,
  image text check (char_length(image) <= 500),
  visual jsonb not null default '{"shape": "bottle", "tint": "#d9e5dc"}'::jsonb check (jsonb_typeof(visual) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.product_sku_seq owned by public.products.sku;
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_status_idx on public.products (status);

-- ---------------------------------------------------------------- orders

create table if not exists public.orders (
  reference text primary key check (char_length(reference) <= 60),
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending_payment' check (
    status in ('pending_payment', 'paid', 'payment_failed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
  ),
  provider text not null check (provider in ('paystack', 'flutterwave')),
  currency text not null default 'NGN' check (currency = 'NGN'),
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  total integer not null check (total = subtotal + delivery_fee),
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  customer_email text not null check (char_length(customer_email) <= 320),
  customer_phone text not null check (char_length(customer_phone) <= 30),
  shipping_state text not null,
  shipping_city text not null,
  shipping_address text not null check (char_length(shipping_address) <= 400),
  shipping_instructions text check (char_length(shipping_instructions) <= 500),
  -- Provider's verified transaction summary (never card details).
  payment jsonb,
  paid_at timestamptz,
  -- True while this order's items are deducted from products.stock.
  stock_applied boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_email_idx on public.orders (customer_email);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_reference text not null references public.orders (reference) on delete cascade,
  -- Live link; becomes null if the product is deleted.
  product_id text references public.products (id) on update cascade on delete set null,
  -- Snapshot of what was bought, kept for ever.
  product_ref text not null,
  name text not null,
  sku text,
  size text,
  unit_price integer not null check (unit_price > 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total = unit_price * quantity),
  unique (order_reference, product_ref)
);
create index if not exists order_items_product_idx on public.order_items (product_id);

create table if not exists public.order_events (
  id bigint generated always as identity primary key,
  order_reference text not null references public.orders (reference) on delete cascade,
  status text not null,
  kind text not null default 'status' check (kind in ('status', 'note')),
  note text check (char_length(note) <= 300),
  actor text not null default 'system' check (actor in ('system', 'customer', 'admin')),
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events (order_reference, id);

-- ---------------------------------------------------------------- stock ledger

create table if not exists public.stock_movements (
  id bigint generated always as identity primary key,
  product_id text not null references public.products (id) on update cascade on delete cascade,
  type text not null check (type in ('restock', 'sale', 'adjustment', 'return')),
  quantity integer not null check (quantity <> 0),
  reference text check (char_length(reference) <= 60),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_product_idx on public.stock_movements (product_id, created_at desc);
create index if not exists stock_movements_created_idx on public.stock_movements (created_at desc);
create index if not exists stock_movements_reference_idx on public.stock_movements (reference) where reference is not null;

-- ---------------------------------------------------------------- bookings

create table if not exists public.bookings (
  id text primary key check (char_length(id) <= 60),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'completed', 'cancelled', 'no_show')),
  treatment_id text not null,
  treatment_name text not null,
  date date not null,
  time text check (time ~ '^\d{2}:\d{2}$'),
  time_window text,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) <= 320),
  phone text not null check (char_length(phone) <= 30),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (time is not null or time_window is not null)
);
create index if not exists bookings_slot_idx on public.bookings (date, time);
create index if not exists bookings_created_idx on public.bookings (created_at desc);

-- ---------------------------------------------------------------- newsletter

create table if not exists public.subscribers (
  email text primary key check (email = lower(email) and char_length(email) between 5 and 200),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- announcements

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 90),
  message text not null check (char_length(message) between 10 and 1000),
  type text not null default 'update' check (type in ('new_arrival', 'discount', 'campaign', 'update')),
  link text check (link ~ '^(/|https?://)' and char_length(link) <= 500),
  published boolean not null default false,
  show_on_site boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create index if not exists announcements_live_idx on public.announcements (starts_at desc) where published and show_on_site;

-- ---------------------------------------------------------------- settings (exactly one row)

create table if not exists public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null check (char_length(store_name) between 2 and 120),
  tagline text check (char_length(tagline) <= 200),
  logo text check (char_length(logo) <= 500),
  business_email text,
  support_email text,
  phone text,
  whatsapp text,
  address text check (char_length(address) <= 400),
  currency text not null default 'NGN' check (currency = 'NGN'),
  timezone text not null default 'Africa/Lagos',
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  announcement_bar boolean not null default true,
  announcement_emails boolean not null default false,
  order_emails boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- updated_at triggers

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'orders', 'bookings', 'announcements', 'store_settings'] loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------- transactional operations
-- Called by the API server only. Each runs in one transaction with row
-- locks, so concurrent requests cannot double-apply anything.

-- Writes an order the server has already validated and priced.
create or replace function public.create_order(p_order jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare v_ref text := p_order ->> 'reference';
begin
  insert into public.orders (
    reference, user_id, status, provider, subtotal, delivery_fee, total,
    customer_name, customer_email, customer_phone,
    shipping_state, shipping_city, shipping_address, shipping_instructions
  ) values (
    v_ref, (p_order ->> 'user_id')::uuid, 'pending_payment', p_order ->> 'provider',
    (p_order ->> 'subtotal')::int, (p_order ->> 'delivery_fee')::int, (p_order ->> 'total')::int,
    p_order ->> 'customer_name', p_order ->> 'customer_email', p_order ->> 'customer_phone',
    p_order ->> 'shipping_state', p_order ->> 'shipping_city', p_order ->> 'shipping_address', p_order ->> 'shipping_instructions'
  );
  insert into public.order_items (order_reference, product_id, product_ref, name, sku, size, unit_price, quantity, line_total)
  select v_ref, p.id, i.id, i.name, p.sku, i.size, i.price, i.qty, i.price * i.qty
  from jsonb_to_recordset(p_order -> 'items') as i (id text, name text, size text, price int, qty int)
  left join public.products p on p.id = i.id;
  insert into public.order_events (order_reference, status, actor) values (v_ref, 'pending_payment', 'customer');
end;
$$;

-- Marks an order paid and deducts stock, exactly once however often it is
-- called. Returns true only for the call that made the change.
create or replace function public.mark_order_paid(p_reference text, p_payment jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_order public.orders;
  v_item record;
  v_taken int;
begin
  select * into v_order from public.orders where reference = p_reference for update;
  if not found or v_order.status not in ('pending_payment', 'payment_failed') then
    return false;
  end if;

  update public.orders
  set status = 'paid', paid_at = now(), payment = p_payment, stock_applied = true
  where reference = p_reference;
  insert into public.order_events (order_reference, status) values (p_reference, 'paid');

  if not v_order.stock_applied then
    -- Ordered by product so two orders lock rows in the same sequence.
    for v_item in
      select product_id, quantity from public.order_items
      where order_reference = p_reference and product_id is not null order by product_id
    loop
      -- The customer has paid, so stock bottoms out at 0 instead of failing.
      select least(stock, v_item.quantity) into v_taken from public.products where id = v_item.product_id for update;
      if v_taken > 0 then
        update public.products set stock = stock - v_taken where id = v_item.product_id;
        insert into public.stock_movements (product_id, type, quantity, reference)
        values (v_item.product_id, 'sale', -v_taken, p_reference);
      end if;
    end loop;
  end if;
  return true;
end;
$$;

-- Moves an order to a new status. Cancelling or refunding before dispatch
-- returns exactly what was deducted. `p_expected` guards against two people
-- changing the same order at once. Returns false if the status had moved on.
create or replace function public.set_order_status(
  p_reference text, p_status text, p_expected text, p_note text default null, p_actor text default 'system', p_payment jsonb default null
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_order public.orders;
  v_item record;
begin
  if p_status = 'paid' then
    raise exception 'Orders are marked paid through mark_order_paid only';
  end if;
  select * into v_order from public.orders where reference = p_reference for update;
  if not found or v_order.status <> p_expected then
    return false;
  end if;

  update public.orders set status = p_status, payment = coalesce(p_payment, payment) where reference = p_reference;
  if v_order.status <> p_status then
    insert into public.order_events (order_reference, status, note, actor) values (p_reference, p_status, p_note, p_actor);
  end if;

  if p_status in ('cancelled', 'refunded') and v_order.stock_applied and v_order.status in ('paid', 'processing') then
    for v_item in
      select product_id, -sum(quantity)::int as taken from public.stock_movements
      where reference = p_reference and type = 'sale' group by product_id order by product_id
    loop
      update public.products set stock = stock + v_item.taken where id = v_item.product_id;
      insert into public.stock_movements (product_id, type, quantity, reference, note)
      values (v_item.product_id, 'return', v_item.taken, p_reference, 'Order ' || p_status);
    end loop;
    update public.orders set stock_applied = false where reference = p_reference;
  end if;
  return true;
end;
$$;

-- Changes stock and records why. `p_mode`: 'add' | 'remove' | 'set'.
-- Returns the new quantity, or null when the product does not exist.
create or replace function public.adjust_stock(
  p_product_id text, p_mode text, p_quantity int, p_type text default 'adjustment', p_note text default null
)
returns int
language plpgsql
set search_path = ''
as $$
declare
  v_stock int;
  v_target int;
begin
  select stock into v_stock from public.products where id = p_product_id for update;
  if not found then return null; end if;
  v_target := case p_mode when 'add' then v_stock + p_quantity when 'remove' then v_stock - p_quantity when 'set' then p_quantity end;
  if v_target is null or p_quantity < 0 then raise exception 'Invalid stock change'; end if;
  if v_target < 0 then
    raise exception 'INSUFFICIENT_STOCK' using detail = v_stock::text;
  end if;
  if v_target <> v_stock then
    update public.products set stock = v_target where id = p_product_id;
    insert into public.stock_movements (product_id, type, quantity, note) values (p_product_id, p_type, v_target - v_stock, p_note);
  end if;
  return v_target;
end;
$$;

-- Inserts a booking unless its time slot is already full (false = full).
create or replace function public.create_booking(p_booking jsonb, p_capacity int)
returns boolean
language plpgsql
set search_path = ''
as $$
declare b public.bookings := jsonb_populate_record(null::public.bookings, p_booking);
begin
  if b.time is not null then
    perform pg_advisory_xact_lock(hashtext('booking:' || b.date || ':' || b.time));
    if (select count(*) from public.bookings x where x.date = b.date and x.time = b.time and x.status in ('requested', 'confirmed')) >= p_capacity then
      return false;
    end if;
  end if;
  insert into public.bookings (id, treatment_id, treatment_name, date, time, time_window, full_name, email, phone, notes)
  values (b.id, b.treatment_id, b.treatment_name, b.date, b.time, b.time_window, b.full_name, b.email, b.phone, b.notes);
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.create_order(jsonb)',
    'public.mark_order_paid(text, jsonb)',
    'public.set_order_status(text, text, text, text, text, jsonb)',
    'public.adjust_stock(text, text, int, text, text)',
    'public.create_booking(jsonb, int)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------- row level security

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.stock_movements enable row level security;
alter table public.bookings enable row level security;
alter table public.subscribers enable row level security;
alter table public.announcements enable row level security;
alter table public.store_settings enable row level security;

-- Table privileges: start from nothing, then grant only what a policy covers.
revoke all on
  public.categories, public.products, public.orders, public.order_items, public.order_events,
  public.stock_movements, public.bookings, public.subscribers, public.announcements, public.store_settings
from anon, authenticated;
revoke all on sequence public.product_sku_seq from anon, authenticated;

grant select on public.categories, public.products, public.announcements to anon, authenticated;
grant select on
  public.orders, public.order_items, public.order_events, public.stock_movements,
  public.bookings, public.subscribers, public.store_settings
to authenticated;
grant insert, update, delete on public.categories, public.products, public.announcements to authenticated;
grant update on public.store_settings to authenticated;
grant usage on sequence public.product_sku_seq to authenticated;

grant select, insert, update, delete on
  public.categories, public.products, public.orders, public.order_items, public.order_events,
  public.stock_movements, public.bookings, public.subscribers, public.announcements, public.store_settings
to service_role;
grant usage, select on all sequences in schema public to service_role;

-- `(select …)` lets Postgres evaluate the check once per query, not per row.

-- Public content
drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read" on public.categories for select to anon, authenticated using (true);

drop policy if exists "products: public read active" on public.products;
create policy "products: public read active" on public.products for select to anon, authenticated using (status = 'active');

drop policy if exists "announcements: public read live" on public.announcements;
create policy "announcements: public read live" on public.announcements for select to anon, authenticated
  using (published and show_on_site and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));

-- Customers: their own orders. Internal notes (order_events) stay private.
drop policy if exists "orders: read own" on public.orders;
create policy "orders: read own" on public.orders for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "order_items: read own" on public.order_items;
create policy "order_items: read own" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.reference = order_reference and o.user_id = (select auth.uid())));

-- Administrators: read everything…
do $$
declare t text;
begin
  foreach t in array array['products', 'orders', 'order_items', 'order_events', 'stock_movements', 'bookings', 'subscribers', 'announcements', 'store_settings'] loop
    execute format('drop policy if exists "%s: admin read" on public.%I', t, t);
    execute format('create policy "%s: admin read" on public.%I for select to authenticated using ((select public.is_admin()))', t, t);
  end loop;
  -- …and edit content tables. Orders, bookings, subscribers and the stock
  -- ledger have no browser write policy at all.
  foreach t in array array['categories', 'products', 'announcements'] loop
    execute format('drop policy if exists "%s: admin insert" on public.%I', t, t);
    execute format('create policy "%s: admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t, t);
    execute format('drop policy if exists "%s: admin delete" on public.%I', t, t);
    execute format('create policy "%s: admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t, t);
  end loop;
  foreach t in array array['categories', 'products', 'announcements', 'store_settings'] loop
    execute format('drop policy if exists "%s: admin update" on public.%I', t, t);
    execute format('create policy "%s: admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t, t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------- storage: product images & logo

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-media', 'store-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Files are served from public URLs; only administrators may list or change them.
drop policy if exists "store-media: admin read" on storage.objects;
create policy "store-media: admin read" on storage.objects for select to authenticated
  using (bucket_id = 'store-media' and (select public.is_admin()));
drop policy if exists "store-media: admin insert" on storage.objects;
create policy "store-media: admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'store-media' and (select public.is_admin()));
drop policy if exists "store-media: admin update" on storage.objects;
create policy "store-media: admin update" on storage.objects for update to authenticated
  using (bucket_id = 'store-media' and (select public.is_admin())) with check (bucket_id = 'store-media' and (select public.is_admin()));
drop policy if exists "store-media: admin delete" on storage.objects;
create policy "store-media: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'store-media' and (select public.is_admin()));
