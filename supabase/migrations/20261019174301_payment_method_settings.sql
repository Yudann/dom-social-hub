-- Shared public payment-method configuration for the demo storefront.
-- The app currently uses custom cookie auth (not Supabase Auth), so RLS cannot
-- reliably distinguish admins. This intentionally matches the project's
-- existing public-demo write model; do not store secrets in this table.

create table if not exists public.payment_method_settings (
  code text primary key check (code in ('cash', 'transfer', 'qris')),
  label text not null check (length(trim(label)) between 1 and 60),
  enabled boolean not null default true,
  instructions text not null default '' check (length(instructions) <= 500),
  bank_name text check (bank_name is null or length(bank_name) <= 80),
  account_name text check (account_name is null or length(account_name) <= 100),
  account_number text check (account_number is null or length(account_number) <= 40),
  sort_order integer not null default 0 check (sort_order >= 0),
  updated_at timestamptz not null default now()
);

insert into public.payment_method_settings
  (code, label, enabled, instructions, bank_name, account_name, account_number, sort_order)
values
  ('cash', 'Tunai', true, 'Bayar langsung ke kasir.', null, null, null, 1),
  ('transfer', 'Transfer Bank', false, 'Transfer sesuai total pesanan ke rekening berikut.', null, null, null, 2),
  ('qris', 'QRIS', true, 'Scan kode QRIS untuk membayar.', null, null, null, 3)
on conflict (code) do nothing;

alter table public.payment_method_settings enable row level security;
revoke all on table public.payment_method_settings from anon, authenticated;
grant select on table public.payment_method_settings to anon, authenticated;
grant update (label, enabled, instructions, bank_name, account_name, account_number, updated_at)
  on table public.payment_method_settings to anon, authenticated;

drop policy if exists "public read payment method settings" on public.payment_method_settings;
create policy "public read payment method settings"
  on public.payment_method_settings for select to anon, authenticated
  using (true);

drop policy if exists "public update payment method settings" on public.payment_method_settings;
create policy "public update payment method settings"
  on public.payment_method_settings for update to anon, authenticated
  using (true) with check (true);
