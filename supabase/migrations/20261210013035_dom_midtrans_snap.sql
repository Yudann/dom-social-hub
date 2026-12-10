-- Sandbox Midtrans; legacy Xendit rows and notification RPC remain intact.
begin;
do $$ begin
 if exists(select 1 from public.payments where provider='xendit' and payment_status='pending') then
  raise exception 'Rekonsiliasi pembayaran Xendit pending sebelum cutover Midtrans';
 end if;
end $$;
alter table public.payments add column snap_token text,add column requires_review boolean not null default false,add column cash_received integer,add column recorded_by uuid references public.profiles(id) on delete set null;
alter table public.payment_method_settings drop constraint payment_method_settings_code_check;
alter table public.payment_method_settings add constraint payment_method_settings_code_check check(code in ('cash','transfer','qris','xendit','midtrans'));
insert into public.payment_method_settings(code,label,enabled,customer_enabled,instructions,sort_order)
 values('midtrans','Pembayaran online (Midtrans Snap)',false,false,'Pilih QRIS atau Virtual Account BCA pada Snap.',4) on conflict(code) do nothing;
do $$ begin
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='payments' and column_name='midtrans_snap_token') then
   execute 'update public.payments set snap_token=coalesce(snap_token,midtrans_snap_token) where provider=''midtrans''';
 end if;
end $$;
-- New Xendit checkouts are disabled, but historical payment rows are untouched.
update public.payment_method_settings set enabled=false,customer_enabled=false where code='xendit';

create or replace function public.save_payment_choices(p_choices jsonb) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_row record;
begin
 if jsonb_typeof(p_choices)<>'array' or jsonb_array_length(p_choices)<>4
 or (select count(distinct x->>'code') from jsonb_array_elements(p_choices) x)<>4 then raise exception 'Empat metode unik diperlukan'; end if;
 if not exists(select 1 from jsonb_array_elements(p_choices) x where (x->>'customer_enabled')::boolean) then raise exception 'Aktifkan minimal satu pilihan pelanggan'; end if;
 for v_row in select * from jsonb_to_recordset(p_choices) as x(code text,enabled boolean,customer_enabled boolean) loop
  if v_row.code not in ('cash','transfer','qris','midtrans') or v_row.enabled is null or v_row.customer_enabled is null
   or (v_row.customer_enabled and (not v_row.enabled or v_row.code not in ('cash','midtrans'))) then raise exception 'Pengaturan tidak valid'; end if;
  update payment_method_settings set enabled=v_row.enabled,customer_enabled=v_row.customer_enabled,updated_at=now() where code=v_row.code;
  if not found then raise exception 'Metode tidak ditemukan'; end if;
 end loop;
end $$;

create function public.reserve_midtrans_payment(p_order_id uuid) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_order orders%rowtype; v_payment payments%rowtype;
begin
 select * into v_order from orders where id=p_order_id for update;
 if not found then raise exception 'Pesanan tidak ditemukan'; end if;
 if v_order.payment_status='paid' then raise exception 'Pesanan sudah dibayar'; end if;
 if v_order.status='cancelled' or v_order.stock_restored_at is not null then raise exception 'Pesanan dibatalkan; buat pesanan baru untuk mencoba kembali'; end if;
 if v_order.payment_method<>'midtrans' and not(v_order.source='cashier' and v_order.payment_method='pending') then raise exception 'Metode gateway tidak sesuai'; end if;
 if not exists(select 1 from payment_method_settings where code='midtrans' and enabled) then raise exception 'Pembayaran online tidak tersedia'; end if;
 select * into v_payment from payments where order_id=p_order_id order by created_at desc limit 1 for update;
 if not found or v_payment.amount is distinct from v_order.total_amount or v_payment.amount<=0 then raise exception 'Rincian pembayaran tidak cocok'; end if;
 if v_payment.provider_order_id is not null then
   if v_payment.provider<>'midtrans' then raise exception 'Pesanan memiliki transaksi gateway lama'; end if;
   return jsonb_build_object('id',v_payment.id,'provider_order_id',v_payment.provider_order_id,'snap_token',v_payment.snap_token,'reserved',false);
 end if;
 update payments set provider='midtrans',payment_method='midtrans',provider_order_id='DOM-'||replace(p_order_id::text,'-',''),provider_status='creating'
 where id=v_payment.id returning * into v_payment;
 update orders set payment_method='midtrans' where id=p_order_id;
 return jsonb_build_object('id',v_payment.id,'provider_order_id',v_payment.provider_order_id,'snap_token',null,'reserved',true);
end $$;

create function public.apply_midtrans_status(p_provider_order_id text,p_amount bigint,p_status text,p_provider_status text,p_transaction_id text,p_payment_type text)
returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_order orders%rowtype; v_payment payments%rowtype; v_order_id uuid;
begin
 if p_status is null or p_status not in ('paid','pending','failed') then raise exception 'Status tidak valid'; end if;
 if p_status='paid' and (p_provider_status not in ('settlement','capture') or p_transaction_id is null) then raise exception 'Pembayaran belum terverifikasi'; end if;
 select order_id into v_order_id from payments where provider='midtrans' and provider_order_id=p_provider_order_id;
 if not found then raise exception 'Referensi pembayaran tidak ditemukan'; end if;
 -- Lock order then payment consistently with checkout, cancellation, manual confirmation.
 select * into v_order from orders where id=v_order_id for update;
 select * into v_payment from payments where provider='midtrans' and provider_order_id=p_provider_order_id for update;
 if v_payment.amount is distinct from p_amount or v_order.total_amount is distinct from p_amount or p_amount<=0 then raise exception 'Nominal tidak cocok'; end if;
 if v_payment.payment_status='paid' or v_order.payment_status='paid' then return false; end if;
 if v_payment.payment_status='failed' and p_status='pending' then return false; end if;
 update payments set payment_status=p_status,provider_status=p_provider_status,provider_transaction_id=p_transaction_id,provider_payment_type=p_payment_type,
  paid_at=case when p_status='paid' then coalesce(paid_at,now()) else paid_at end,
  requires_review=(p_status='paid' and v_order.stock_restored_at is not null)
 where id=v_payment.id;
 update orders set payment_status=p_status where id=v_order_id;
 -- A late real payment after stock release stays paid + cancelled and is flagged for staff review.
 -- Do not silently allocate stock that might have been sold to someone else.
 if p_status='failed' then perform release_order_stock(v_order_id); end if;
 return true;
end $$;

drop function public.confirm_manual_payment(uuid,text);
create function public.confirm_manual_payment(p_order_id uuid,p_payment_method text,p_cash_received integer default null,p_actor uuid default null)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_order orders%rowtype; v_payment payments%rowtype;
begin
 if not exists(select 1 from profiles where id=p_actor and active and role in ('admin','cashier')) then raise exception 'Akses kasir diperlukan'; end if;
 if p_payment_method is null or p_payment_method not in ('cash','transfer','qris') then raise exception 'Metode pembayaran tidak valid'; end if;
 select * into v_order from orders where id=p_order_id for update;
 if not found then raise exception 'Pesanan tidak ditemukan'; end if;
 select * into v_payment from payments where order_id=p_order_id order by created_at desc limit 1 for update;
 if not found then raise exception 'Data pembayaran tidak ditemukan'; end if;
 if v_order.payment_status='paid' or v_payment.payment_status='paid' then raise exception 'Pesanan sudah dibayar'; end if;
 if v_order.status='cancelled' or v_order.stock_restored_at is not null then raise exception 'Pesanan dibatalkan'; end if;
 if v_payment.provider_order_id is not null or v_payment.provider_session_id is not null then raise exception 'Pembayaran gateway hanya diverifikasi melalui provider'; end if;
 if not exists(select 1 from payment_method_settings where code=p_payment_method and enabled) then raise exception 'Metode pembayaran tidak aktif'; end if;
 if v_payment.amount is distinct from v_order.total_amount then raise exception 'Rincian pembayaran tidak cocok'; end if;
 if p_payment_method='cash' and (p_cash_received is null or p_cash_received<v_order.total_amount) then raise exception 'Nominal tunai tidak mencukupi'; end if;
 update payments set payment_status='paid',payment_method=p_payment_method,provider='manual',provider_status='confirmed_by_cashier',paid_at=now(),recorded_by=p_actor,cash_received=case when p_payment_method='cash' then p_cash_received else null end where id=v_payment.id;
 update orders set payment_status='paid',payment_method=p_payment_method where id=p_order_id;
end $$;

do $$ declare r record; begin
 for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
 and p.proname in ('reserve_midtrans_payment','apply_midtrans_status','confirm_manual_payment','save_payment_choices') loop
 execute format('revoke all on function %s from public,anon,authenticated',r.sig);
 execute format('grant execute on function %s to service_role',r.sig);
 end loop;
end $$;
-- Legacy webhook RPC locks payment then order; replace its body with consistent locking.
-- Original verification requirements remain; Xendit pending reconciliation is still supported.
commit;
