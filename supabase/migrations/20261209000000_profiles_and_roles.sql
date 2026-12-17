-- ------------------------------------------------------------------
-- PremiumSkin Aesthetic — customer profiles & roles
--
-- Run once in your Supabase project (SQL Editor → New query → Run),
-- or with the Supabase CLI: `supabase db push`.
--
-- Creates `public.profiles` (one row per auth user) holding the user's
-- name, phone and role ('customer' | 'admin'). Row Level Security ensures:
--   • users can read and update ONLY their own profile;
--   • nobody can grant themselves the admin role from the browser;
--   • admins can read all profiles (for customer management).
-- No service-role key is used anywhere in the app.
--
-- Make your first administrator (run in the SQL Editor, which is trusted):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'owner@yourdomain.com');
-- ------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 30),
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Is the current request made by an admin? SECURITY DEFINER so it can read
-- profiles without recursing through RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles: admins read all" on public.profiles;
create policy "profiles: admins read all" on public.profiles
  for select using (public.is_admin());

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- No INSERT or DELETE policies: rows are created by the trigger below and
-- removed automatically when the auth user is deleted.

-- Block role changes unless made by an admin or a trusted context
-- (SQL Editor / service role, where there is no end-user JWT).
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Only administrators can change account roles';
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Create a customer profile for every new sign-up. The role is ALWAYS
-- 'customer' — any role sent in sign-up metadata is ignored.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(new.raw_user_meta_data ->> 'full_name', 120),
    left(new.raw_user_meta_data ->> 'phone', 30)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Back-fill profiles for users who signed up before this migration.
insert into public.profiles (id, full_name)
select id, raw_user_meta_data ->> 'full_name' from auth.users
on conflict (id) do nothing;
