-- Enable realtime order INSERT events for cashier notifications.
-- Run this once in Supabase SQL Editor after the existing migrations.

do $$
begin
  if not exists (
    select 1
    from pg_publication_rel pr
    join pg_class c on c.oid = pr.prrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_publication p on p.oid = pr.prpubid
    where p.pubname = 'supabase_realtime'
      and n.nspname = 'public'
      and c.relname = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end
$$;

-- Realtime delivery still respects SELECT policies for the receiving role.
drop policy if exists "cashier realtime read orders" on public.orders;
create policy "cashier realtime read orders"
  on public.orders
  for select
  to anon, authenticated
  using (true);
