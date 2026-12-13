-- Semjo19_florist order database
-- Run this entire script in Supabase > SQL Editor.
-- Orders are public-submission only; customers cannot read or edit orders.
-- Admin access is intended through Supabase Dashboard initially.

create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('SJ-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,10))),
  customer_name text not null,
  email text not null,
  phone text not null,
  order_for text not null default 'Myself',
  recipient_name text,
  recipient_phone text,
  requested_date date not null,
  fulfilment_method text not null check (fulfilment_method in ('Delivery','Self Pickup')),
  delivery_address text,
  greeting_card_message text,
  notes text,
  items jsonb not null,
  total_amount numeric(10,2) not null,
  currency text not null default 'RM',
  status text not null default 'pending' check (status in ('pending','confirmed','preparing','ready','completed','cancelled')),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

-- Allow visitors to submit an order request, but not read/update/delete orders.
drop policy if exists "Anyone can submit an order" on public.orders;
create policy "Anyone can submit an order"
on public.orders for insert
to anon, authenticated
with check (
  length(trim(customer_name)) > 1
  and length(trim(email)) > 3
  and length(trim(phone)) > 5
  and jsonb_typeof(items) = 'array'
  and total_amount >= 0
);

-- No public SELECT/UPDATE/DELETE policies are created.
-- View and manage orders securely in Supabase Dashboard > Table Editor > orders.


-- Admin access for the separate admin.html page.
-- After creating your florist user in Supabase Authentication > Users,
-- copy that user's UUID and run:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;

create or replace function public.is_semjo_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

drop policy if exists "Admins can view orders" on public.orders;
create policy "Admins can view orders"
on public.orders for select
to authenticated
using (public.is_semjo_admin());

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
on public.orders for update
to authenticated
using (public.is_semjo_admin())
with check (public.is_semjo_admin());

drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record"
on public.admin_users for select
to authenticated
using (user_id = auth.uid());
