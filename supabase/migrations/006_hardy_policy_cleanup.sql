-- Collapse redundant public SELECT policies.
-- Existing public ALL policies already grant the same read access.

drop policy if exists "public read categories" on public.categories;
drop policy if exists "Allow read order items" on public.order_items;
drop policy if exists "cashier realtime read orders" on public.orders;
drop policy if exists "Allow read products" on public.products;
drop policy if exists "public read products" on public.products;
