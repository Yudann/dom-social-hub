-- Payment integrity migration for Dapur Ina Aina.
-- Safe to run against the existing public/demo database.

create extension if not exists "uuid-ossp";

alter table public.orders
  add column if not exists source text default 'customer',
  add column if not exists payment_status text default 'pending',
  add column if not exists table_number text,
  add column if not exists payment_method text default 'cash';

create table if not exists public.payments (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade,
  payment_method varchar,
  payment_status varchar default 'pending',
  payment_reference varchar,
  amount integer,
  created_at timestamp without time zone default now()
);

create index if not exists payments_order_id_idx
  on public.payments(order_id);

-- Existing orders created before this migration still receive a payment row.
insert into public.payments (order_id, payment_method, payment_status, amount)
select o.id, coalesce(o.payment_method, 'cash'), coalesce(o.payment_status, 'pending'), o.total_amount
from public.orders o
where not exists (
  select 1 from public.payments p where p.order_id = o.id
);

-- Keep RLS enabled while allowing the public demo client to persist payments.
alter table public.payments enable row level security;

drop policy if exists "public manage payments" on public.payments;
create policy "public manage payments"
  on public.payments
  for all
  to anon, authenticated
  using (true)
  with check (true);
