-- Hardy Coffee and Eatery: operational integrity additions.
-- Safe, non-destructive migration. Run after the existing migrations.

alter table public.products
  add column if not exists station text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_station_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_station_check
      check (station is null or station in ('kitchen', 'bar'));
  end if;
end
$$;

create index if not exists products_station_idx
  on public.products(station);

create index if not exists orders_status_created_at_idx
  on public.orders(status, created_at desc);

create index if not exists order_items_order_id_idx
  on public.order_items(order_id);

-- Keep public table lookup available for QR/self-ordering demos.
create table if not exists public.restaurant_tables (
  id uuid primary key default uuid_generate_v4(),
  table_number integer not null unique,
  capacity integer not null default 4,
  status text not null default 'available',
  created_at timestamptz default now()
);

alter table public.restaurant_tables enable row level security;

drop policy if exists "public read restaurant tables" on public.restaurant_tables;
create policy "public read restaurant tables"
  on public.restaurant_tables
  for select
  to anon, authenticated
  using (true);
