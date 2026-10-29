-- Xendit Payment Session support for Dom Social Hub.
-- Apply this file in the Supabase SQL Editor before enabling Xendit.
-- The Supabase CLI is not installed in this workspace, so this migration
-- follows the repository's existing timestamped SQL convention.
-- Settle or expire any real pending Midtrans transactions before applying.

begin;

alter table public.payments
  add column if not exists provider text not null default 'manual',
  add column if not exists provider_order_id text,
  add column if not exists provider_session_id text,
  add column if not exists provider_transaction_id text,
  add column if not exists provider_payment_type text,
  add column if not exists provider_status text,
  add column if not exists provider_redirect_url text,
  add column if not exists paid_at timestamptz;

create unique index if not exists payments_provider_order_id_uidx
  on public.payments(provider_order_id)
  where provider_order_id is not null;

create unique index if not exists payments_provider_session_id_uidx
  on public.payments(provider_session_id)
  where provider_session_id is not null;

do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.payment_method_settings'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%code%'
  loop
    execute format(
      'alter table public.payment_method_settings drop constraint %I',
      constraint_row.conname
    );
  end loop;
end
$$;

do $$
begin
  if exists (
    select 1 from public.payments
    where provider = 'midtrans' and payment_status = 'pending'
  ) then
    raise exception 'Selesaikan transaksi Midtrans yang masih pending sebelum beralih ke Xendit';
  end if;
end
$$;

delete from public.payment_method_settings old_setting
where old_setting.code = 'midtrans'
  and exists (
    select 1 from public.payment_method_settings xendit_setting
    where xendit_setting.code = 'xendit'
  );

update public.payment_method_settings
  set code = 'xendit',
      label = 'Pembayaran Online (Xendit)',
      enabled = false,
      instructions = 'Bayar aman melalui halaman checkout Xendit.',
      sort_order = 4
  where code = 'midtrans';

alter table public.payment_method_settings
  add constraint payment_method_settings_code_check
  check (code in ('cash', 'transfer', 'qris', 'xendit'));

insert into public.payment_method_settings
  (code, label, enabled, instructions, sort_order)
values
  ('xendit', 'Pembayaran Online (Xendit)', false,
   'Bayar aman melalui halaman checkout Xendit.', 4)
on conflict (code) do nothing;

-- Create the order, immutable price snapshots, payment row, and stock change in
-- one database transaction. Prices and stock always come from locked products.
create or replace function public.create_order_with_items(
  p_customer_name text,
  p_source text,
  p_payment_method text,
  p_table_number text,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_product public.products%rowtype;
  v_line record;
  v_total bigint := 0;
  v_payment_code text;
  v_enabled boolean;
  v_id uuid := gen_random_uuid();
begin
  if p_source not in ('customer', 'cashier') then
    raise exception 'Sumber pesanan tidak valid';
  end if;
  if p_payment_method not in ('cash', 'transfer', 'qris', 'xendit', 'pending') then
    raise exception 'Metode pembayaran tidak tersedia';
  end if;
  if p_payment_method = 'pending' and p_source <> 'cashier' then
    raise exception 'Metode pending hanya untuk order kasir';
  end if;
  if p_customer_name is null or length(trim(p_customer_name)) not between 1 and 80 then
    raise exception 'Nama pelanggan wajib diisi';
  end if;
  if p_table_number is not null and length(p_table_number) > 32 then
    raise exception 'Nomor meja tidak valid';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'Daftar item pesanan tidak valid';
  end if;
  if jsonb_array_length(p_items) = 0
     and not (p_source = 'cashier' and p_payment_method = 'pending') then
    raise exception 'Pesanan harus memiliki minimal satu item';
  end if;

  if p_payment_method <> 'pending' then
    v_payment_code := case when p_payment_method = 'bca_va' then 'transfer' else p_payment_method end;
    select s.enabled into v_enabled
      from public.payment_method_settings s
      where s.code = v_payment_code;
    if coalesce(v_enabled, false) is not true then
      raise exception 'Metode pembayaran ini sedang tidak tersedia';
    end if;
  end if;

  for v_line in
    select line.product_id, sum(line.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as line(product_id uuid, quantity integer)
    group by line.product_id
    order by line.product_id
  loop
    if v_line.product_id is null or v_line.quantity is null or v_line.quantity < 1 then
      raise exception 'Jumlah item pesanan tidak valid';
    end if;

    select p.* into v_product
      from public.products p
      where p.id = v_line.product_id
      for update;
    if not found then
      raise exception 'Produk tidak ditemukan';
    end if;
    if v_product.price < 0 then
      raise exception 'Harga produk tidak valid';
    end if;
    if v_product.stock < v_line.quantity then
      raise exception 'Stok % tidak mencukupi. Tersedia %', v_product.name, v_product.stock;
    end if;

    v_total := v_total + (v_product.price::bigint * v_line.quantity);
    if v_total > 2147483647 then
      raise exception 'Total pesanan melebihi batas transaksi';
    end if;
  end loop;

  if v_total = 0 and jsonb_array_length(p_items) > 0 then
    raise exception 'Total pesanan harus lebih besar dari nol';
  end if;

  insert into public.orders (
    id, order_number, customer_name, status, total_amount, source,
    payment_status, payment_method, table_number
  ) values (
    v_id,
    'ORD-' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS') || '-' || upper(substr(replace(v_id::text, '-', ''), 1, 8)),
    trim(p_customer_name), 'pending', v_total::integer, p_source,
    'pending', p_payment_method, nullif(trim(p_table_number), '')
  ) returning * into v_order;

  for v_line in
    select line.product_id, sum(line.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as line(product_id uuid, quantity integer)
    group by line.product_id
    order by line.product_id
  loop
    select p.* into v_product
      from public.products p
      where p.id = v_line.product_id;

    insert into public.order_items (order_id, product_id, quantity, price, subtotal)
    values (v_order.id, v_product.id, v_line.quantity, v_product.price,
            (v_product.price::bigint * v_line.quantity)::integer);

    update public.products
      set stock = stock - v_line.quantity
      where id = v_product.id;
  end loop;

  insert into public.payments (
    order_id, payment_method, payment_status, amount, provider
  ) values (
    v_order.id, p_payment_method, 'pending', v_total::integer,
    case when p_payment_method = 'xendit' then 'xendit' else 'manual' end
  );

  return to_jsonb(v_order);
end;
$$;

-- Admin order deletion is also server-only, and cannot remove a paid order or
-- one that still has an active gateway transaction.
create or replace function public.delete_pending_order(p_order_id uuid)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  perform 1 from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  perform 1 from public.payments where order_id = p_order_id for update;
  if exists (
    select 1 from public.payments
    where order_id = p_order_id
      and (payment_status = 'paid' or provider_order_id is not null)
  ) then
    raise exception 'Pesanan lunas atau memiliki transaksi gateway tidak dapat dihapus';
  end if;

  update public.products p
    set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
      and p.id = oi.product_id;

  delete from public.order_items where order_id = p_order_id;
  delete from public.payments where order_id = p_order_id;
  delete from public.orders where id = p_order_id;
end;
$$;

-- Apply gateway notifications to payment and order in one transaction. A paid
-- payment is terminal and cannot be downgraded by a later notification.
create or replace function public.apply_xendit_payment_status(
  p_provider_order_id text,
  p_provider_session_id text,
  p_payment_status text,
  p_provider_status text,
  p_transaction_id text,
  p_payment_type text,
  p_gateway_amount bigint,
  p_currency text
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_payment public.payments%rowtype;
  v_order public.orders%rowtype;
begin
  if p_payment_status not in ('pending', 'paid', 'failed') then
    raise exception 'Status pembayaran tidak valid';
  end if;
  if p_payment_status = 'paid'
     and (p_provider_status is distinct from 'COMPLETED' or p_transaction_id is null) then
    raise exception 'Pembayaran sukses belum terverifikasi oleh Xendit';
  end if;
  if p_currency is distinct from 'IDR' or p_gateway_amount is null or p_gateway_amount <= 0 then
    raise exception 'Nominal atau mata uang pembayaran tidak valid';
  end if;

  select * into v_payment
    from public.payments
    where provider_order_id = p_provider_order_id
      and provider_session_id = p_provider_session_id
    for update;
  if not found or v_payment.order_id is null then
    raise exception 'Referensi pembayaran tidak ditemukan';
  end if;
  if v_payment.provider <> 'xendit' then
    raise exception 'Provider pembayaran tidak cocok';
  end if;

  select * into v_order
    from public.orders
    where id = v_payment.order_id
    for update;
  if not found or v_order.payment_method <> 'xendit' then
    raise exception 'Pesanan Xendit tidak ditemukan';
  end if;
  if v_payment.amount is distinct from v_order.total_amount
     or v_payment.amount is distinct from p_gateway_amount then
    raise exception 'Nominal pembayaran tidak cocok';
  end if;
  if v_payment.payment_status = 'paid' and p_payment_status <> 'paid' then
    return false;
  end if;

  update public.payments
    set payment_status = p_payment_status,
        provider_status = p_provider_status,
        provider_transaction_id = p_transaction_id,
        provider_payment_type = p_payment_type,
        paid_at = case when p_payment_status = 'paid' then coalesce(paid_at, now()) else null end
    where id = v_payment.id;

  update public.orders
    set payment_status = p_payment_status,
        status = case when p_payment_status = 'paid' and status = 'pending' then 'processing' else status end
    where id = v_order.id
      and payment_status <> 'paid';

  return true;
end;
$$;

-- Manual cashier payment confirmation is also atomic with the order update.
create or replace function public.confirm_manual_payment(
  p_order_id uuid,
  p_payment_method text
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_payment public.payments%rowtype;
begin
  if p_payment_method not in ('cash', 'transfer', 'qris', 'bca_va', 'debit_card') then
    raise exception 'Metode pembayaran tidak valid';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  select * into v_payment from public.payments where order_id = p_order_id order by created_at desc limit 1 for update;
  if not found then raise exception 'Data pembayaran tidak ditemukan'; end if;
  if v_order.payment_status = 'paid' or v_payment.payment_status = 'paid' then
    raise exception 'Pesanan sudah dibayar';
  end if;
  if v_payment.payment_status <> 'failed'
     and (v_payment.provider_order_id is not null or v_payment.provider_session_id is not null) then
    raise exception 'Pembayaran gateway dikonfirmasi melalui notifikasi Xendit';
  end if;
  if v_payment.amount is distinct from v_order.total_amount then
    raise exception 'Rincian pembayaran tidak cocok';
  end if;

  update public.payments
    set payment_status = 'paid', payment_method = p_payment_method,
        provider = 'manual', provider_order_id = null, provider_session_id = null,
        provider_transaction_id = null, provider_payment_type = null,
        provider_redirect_url = null, provider_status = 'confirmed_by_cashier', paid_at = now()
    where id = v_payment.id;
  update public.orders
    set payment_status = 'paid', payment_method = p_payment_method,
        status = case when status = 'pending' then 'processing' else status end
    where id = v_order.id;
end;
$$;

revoke all on function public.create_order_with_items(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_with_items(text, text, text, text, jsonb) to service_role;
revoke all on function public.delete_pending_order(uuid) from public, anon, authenticated;
grant execute on function public.delete_pending_order(uuid) to service_role;
revoke all on function public.apply_xendit_payment_status(text, text, text, text, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.apply_xendit_payment_status(text, text, text, text, text, text, bigint, text) to service_role;
revoke all on function public.confirm_manual_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.confirm_manual_payment(uuid, text) to service_role;

-- Payment state and provider credentials are writable only by trusted server
-- routes and RPC functions using SUPABASE_SERVICE_ROLE_KEY.
alter table public.payments enable row level security;
drop policy if exists "public manage payments" on public.payments;
drop policy if exists "public create pending payments" on public.payments;
drop policy if exists "public delete pending payments" on public.payments;
revoke all on table public.payments from anon, authenticated;

-- Browser code only changes operational order status. It cannot mark an order
-- paid or alter its amount/method; payment updates are handled server-side.
alter table public.orders enable row level security;
drop policy if exists "public manage orders" on public.orders;
drop policy if exists "public read orders" on public.orders;
drop policy if exists "public update order status" on public.orders;
drop policy if exists "public create pending orders" on public.orders;
drop policy if exists "public delete orders" on public.orders;

create policy "public read orders"
  on public.orders for select to anon, authenticated using (true);
revoke all on table public.orders from anon, authenticated;
grant select on table public.orders to anon, authenticated;

alter table public.order_items enable row level security;
drop policy if exists "public manage order items" on public.order_items;
drop policy if exists "Allow read order items" on public.order_items;
drop policy if exists "public read order items" on public.order_items;
create policy "public read order items"
  on public.order_items for select to anon, authenticated using (true);
revoke all on table public.order_items from anon, authenticated;
grant select on table public.order_items to anon, authenticated;

commit;
