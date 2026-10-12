-- Allow the existing custom-session admin flow to manage restaurant tables.
-- The app already uses public management policies for its operational tables.

drop policy if exists "public manage restaurant tables" on public.restaurant_tables;
create policy "public manage restaurant tables"
  on public.restaurant_tables
  for all
  to public
  using (true)
  with check (true);
