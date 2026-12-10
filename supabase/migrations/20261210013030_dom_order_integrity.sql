-- Upgrade after dom_auth_access. Keep physical legacy table names and all historic rows.
begin;
alter table public.orders
 add column created_by uuid references public.profiles(id) on delete set null,
 add column request_key uuid unique,
 add column request_fingerprint text,
 add column customer_device_hash text,
 add column pager_number integer check(pager_number between 1 and 999),
 add column stock_restored_at timestamptz;
alter table public.restaurant_tables add constraint dom_table_values check(table_number between 1 and 9999 and capacity>0 and status in ('available','occupied','inactive')) not valid;
create unique index orders_active_pager_unique on public.orders(pager_number)
 where pager_number is not null and status not in ('completed','cancelled');
create unique index payments_one_per_order on public.payments(order_id);
alter table public.products add constraint dom_product_required_fields check(category_id is not null and station is not null and station in ('kitchen','bar') and length(trim(name)) between 1 and 150) not valid;
alter table public.categories add constraint dom_category_name check(length(trim(name)) between 1 and 100) not valid;
alter table public.order_items add constraint dom_item_valid check(quantity>0 and price>=0 and subtotal::bigint=price::bigint*quantity) not valid;
create table public.product_variants (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 80),
 price_adjustment integer not null default 0 check(price_adjustment >= 0),
 active boolean not null default true,
 unique(product_id,name)
);
create index product_variants_product_idx on public.product_variants(product_id);
alter table public.product_variants enable row level security;
grant select on public.product_variants to anon,authenticated;
grant insert,update,delete on public.product_variants to authenticated;
create policy variants_read on public.product_variants for select to anon,authenticated using(true);
create policy variants_admin on public.product_variants for all to authenticated
 using((select private.staff_role())='admin') with check((select private.staff_role())='admin');
alter table public.order_items
 add column product_name text,
 add column variant_id uuid references public.product_variants(id) on delete set null,
 add column variant_name text,
 add column station text;
update public.order_items i set product_name=p.name,station=p.station from public.products p where i.product_id=p.id;
-- Old names cannot be recovered if a product was previously renamed/deleted.
update public.order_items set product_name='Menu historis' where product_name is null;
alter table public.order_items alter column product_name set not null;
alter table public.stock_movements add column actor_id uuid references auth.users(id) on delete set null;
-- NOT VALID permits pre-existing bad rows to be inspected without deleting them; new writes are checked.
alter table public.products add constraint dom_product_stock_nonnegative check(stock>=0) not valid;
alter table public.products add constraint dom_product_price_nonnegative check(price>=0) not valid;

-- Reconcile derived labels without changing balances or inventing stock movements.
update public.products
 set status=case when stock=0 then 'out_of_stock' when stock<=10 then 'low_stock' else 'available' end
 where status<>'inactive'
 and status is distinct from case when stock=0 then 'out_of_stock' when stock<=10 then 'low_stock' else 'available' end;

-- Establish a labelled opening balance; this does not invent historical movements.
insert into stock_movements(product_id,type,quantity,reason)
select id,'in',stock,'Saldo awal upgrade Dom' from products p where stock>0
and not exists(select 1 from stock_movements m where m.product_id=p.id);
create function private.sync_product_stock_status() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status<>'inactive' then
 new.status:=case when new.stock=0 then 'out_of_stock' when new.stock<=10 then 'low_stock' else 'available' end;
 end if;
 return new;
end $$;
revoke all on function private.sync_product_stock_status() from public,anon,authenticated;
create trigger dom_stock_status before insert or update of stock on public.products for each row execute function private.sync_product_stock_status();

create function private.record_stock_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' or new.stock is distinct from old.stock then
   if new.stock<0 then raise exception 'Stok tidak boleh negatif'; end if;
   if tg_op='INSERT' then
     insert into public.stock_movements(product_id,type,quantity,reason,actor_id)
      values(new.id,'in',new.stock,'Saldo awal',(select auth.uid()));
   else
     insert into public.stock_movements(product_id,type,quantity,reason,actor_id)
      values(new.id,case when new.stock>old.stock then 'in' else 'out' end,abs(new.stock-old.stock),
       coalesce(nullif(current_setting('dom.stock_reason',true),''),'Perubahan katalog'),coalesce(nullif(current_setting('dom.actor',true),'')::uuid,(select auth.uid())));
   end if;
 end if;
 return new;
end $$;
revoke all on function private.record_stock_change() from public,anon,authenticated;
create trigger dom_stock_ledger after insert or update of stock on public.products for each row execute function private.record_stock_change();

create function public.adjust_product_stock(p_product_id uuid,p_delta integer,p_reason text,p_actor uuid)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from profiles where id=p_actor and active and role='admin') then raise exception 'Admin aktif diperlukan'; end if;
 if p_delta is null or p_delta=0 or p_reason is null or length(trim(p_reason)) not between 3 and 200 then raise exception 'Jumlah dan alasan wajib diisi'; end if;
 perform set_config('dom.stock_reason',trim(p_reason),true);
 perform set_config('dom.actor',p_actor::text,true);
 update products set stock=stock+p_delta,updated_at=now() where id=p_product_id;
 if not found then raise exception 'Produk tidak ditemukan'; end if;
end $$;

create function public.create_dom_order(
 p_customer_name text,p_source text,p_payment_method text,p_table_number text,p_items jsonb,
 p_pager_number integer default null,p_device_hash text default null,p_actor uuid default null,p_request_key uuid default null,p_fingerprint text default null
) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 v_order orders%rowtype; v_product products%rowtype; v_variant product_variants%rowtype;
 v_line record; v_total bigint:=0; v_price bigint; v_id uuid:=gen_random_uuid(); v_enabled boolean;
begin
 if p_source='cashier' and not exists(select 1 from profiles where id=p_actor and active and role in ('admin','cashier')) then raise exception 'Akses kasir diperlukan'; end if;
 if p_request_key is not null then
   perform pg_advisory_xact_lock(hashtextextended(p_request_key::text,0));
   select * into v_order from orders where request_key=p_request_key;
   if found then
     if v_order.request_fingerprint is distinct from p_fingerprint
       or v_order.customer_device_hash is distinct from p_device_hash
       or v_order.created_by is distinct from p_actor then raise exception 'Kunci checkout sudah digunakan untuk data lain'; end if;
     return to_jsonb(v_order)-'customer_device_hash'-'request_key'-'request_fingerprint';
   end if;
 end if;
 if p_source is null or p_source not in ('customer','cashier') then raise exception 'Sumber pesanan tidak valid'; end if;
 if p_payment_method is null or p_payment_method not in ('cash','transfer','qris','midtrans','pending') then raise exception 'Metode pembayaran tidak tersedia'; end if;
 if p_source='customer' and p_payment_method not in ('cash','midtrans') then raise exception 'Metode pembayaran tidak tersedia'; end if;
 if p_customer_name is null or length(trim(p_customer_name)) not between 1 and 80 then raise exception 'Nama pelanggan wajib diisi'; end if;
 if p_source='cashier' and p_pager_number is null then raise exception 'Nomor pager wajib diisi'; end if;
 if p_pager_number is not null and (p_source<>'cashier' or p_pager_number not between 1 and 999) then raise exception 'Nomor pager tidak valid'; end if;
 if p_source='customer' and (p_device_hash is null or p_device_hash !~ '^[a-f0-9]{64}$') then raise exception 'Identitas perangkat tidak valid'; end if;
 if p_table_number is not null and not exists(select 1 from restaurant_tables where table_number::text=trim(p_table_number) and status<>'inactive') then raise exception 'Nomor meja tidak valid'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Daftar item pesanan tidak valid'; end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer) where product_id is null or quantity is null or quantity not between 1 and 99) then raise exception 'Jumlah item pesanan tidak valid'; end if;
 if p_payment_method<>'pending' then
   select case when p_source='customer' then enabled and customer_enabled else enabled end into v_enabled
    from payment_method_settings where code=p_payment_method;
   if not coalesce(v_enabled,false) then raise exception 'Metode pembayaran sedang tidak tersedia'; end if;
 end if;
 -- Lock shared stock in deterministic product order even when multiple variants are requested.
 perform 1 from products where id in (select (x->>'product_id')::uuid from jsonb_array_elements(p_items) x) order by id for update;
 for v_line in select product_id,sum(quantity)::integer quantity from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer) group by product_id order by product_id loop
   select * into v_product from products where id=v_line.product_id;
   if not found or v_product.status='inactive' then raise exception 'Produk tidak ditemukan atau nonaktif'; end if;
   if v_product.stock<v_line.quantity then raise exception 'Stok % tidak mencukupi',v_product.name; end if;
 end loop;
 for v_line in select * from jsonb_to_recordset(p_items) as x(product_id uuid,variant_id uuid,quantity integer) order by product_id,variant_id loop
   select * into v_product from products where id=v_line.product_id;
   v_price:=v_product.price;
   if v_line.variant_id is not null then
     select * into v_variant from product_variants where id=v_line.variant_id and product_id=v_product.id and active for share;
     if not found then raise exception 'Varian tidak tersedia'; end if;
     v_price:=v_price+v_variant.price_adjustment;
   end if;
   if v_price<0 then raise exception 'Harga produk tidak valid'; end if;
   v_total:=v_total+v_price*v_line.quantity;
 end loop;
 if v_total not between 1 and 2147483647 then raise exception 'Total pesanan tidak valid'; end if;
 insert into orders(id,order_number,customer_name,status,total_amount,source,payment_status,payment_method,table_number,pager_number,customer_device_hash,created_by,request_key,request_fingerprint)
 values(v_id,'DOM-'||upper(substr(replace(v_id::text,'-',''),1,16)),trim(p_customer_name),'pending',v_total,p_source,'pending',p_payment_method,nullif(trim(p_table_number),''),p_pager_number,p_device_hash,p_actor,p_request_key,p_fingerprint) returning * into v_order;
 perform set_config('dom.stock_reason','Order '||v_order.order_number,true);
 for v_line in select * from jsonb_to_recordset(p_items) as x(product_id uuid,variant_id uuid,quantity integer) order by product_id,variant_id loop
   select * into v_product from products where id=v_line.product_id;
   v_variant:=null; v_price:=v_product.price;
   if v_line.variant_id is not null then
     select * into v_variant from product_variants where id=v_line.variant_id;
     v_price:=v_price+v_variant.price_adjustment;
   end if;
   insert into order_items(order_id,product_id,quantity,price,subtotal,product_name,station,variant_id,variant_name)
    values(v_id,v_product.id,v_line.quantity,v_price,v_price*v_line.quantity,v_product.name,v_product.station,v_variant.id,v_variant.name);
   update products set stock=stock-v_line.quantity where id=v_product.id;
 end loop;
 insert into payments(order_id,payment_method,payment_status,amount,provider)
 values(v_id,p_payment_method,'pending',v_total,case when p_payment_method='midtrans' then 'midtrans' else 'manual' end);
 return to_jsonb(v_order)-'customer_device_hash'-'request_key'-'request_fingerprint';
end $$;

-- Single release path. Callers must lock the order before calling.
create function public.release_order_stock(p_order_id uuid) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_order orders%rowtype; v_line record;
begin
 select * into v_order from orders where id=p_order_id for update;
 if not found or v_order.stock_restored_at is not null then return; end if;
 if v_order.payment_status='paid' then raise exception 'Stok pesanan lunas tidak dapat dipulihkan'; end if;
 perform set_config('dom.stock_reason','Pembatalan '||v_order.order_number,true);
 for v_line in select product_id,sum(quantity)::integer quantity from order_items where order_id=p_order_id group by product_id order by product_id loop
   update products set stock=stock+v_line.quantity where id=v_line.product_id;
 end loop;
 update orders set stock_restored_at=now(),status='cancelled' where id=p_order_id;
end $$;

create or replace function public.delete_pending_order(p_order_id uuid) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 perform 1 from orders where id=p_order_id for update;
 if not found then raise exception 'Pesanan tidak ditemukan'; end if;
 if exists(select 1 from payments where order_id=p_order_id and (payment_status='paid' or provider_order_id is not null)) then raise exception 'Pesanan lunas atau memiliki transaksi gateway tidak dapat dihapus'; end if;
 perform public.release_order_stock(p_order_id);
 delete from order_items where order_id=p_order_id;
 delete from payments where order_id=p_order_id;
 delete from orders where id=p_order_id;
end $$;

create function public.advance_dom_order(p_order_id uuid,p_status text,p_actor uuid)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_order orders%rowtype; v_role text; v_next text;
begin
 select role into v_role from profiles where id=p_actor and active;
 if v_role is null then raise exception 'Akses staf diperlukan'; end if;
 select * into v_order from orders where id=p_order_id for update;
 if not found then raise exception 'Pesanan tidak ditemukan'; end if;
 if p_status='cancelled' and v_role in ('admin','cashier') then
   if exists(select 1 from payments where order_id=p_order_id and provider_order_id is not null) then raise exception 'Transaksi gateway harus diselesaikan melalui provider'; end if;
   perform release_order_stock(p_order_id); return;
 end if;
 if v_order.payment_status<>'paid' then raise exception 'Pesanan belum dibayar'; end if;
 if v_role in ('kitchen','bar') and not exists(select 1 from order_items where order_id=p_order_id and station=v_role) then raise exception 'Station tidak sesuai'; end if;
 v_next:=case v_order.status when 'pending' then 'processing' when 'processing' then 'ready' when 'ready' then 'completed' end;
 if p_status is distinct from v_next then raise exception 'Status hanya dapat dilanjutkan ke tahap berikutnya'; end if;
 update orders set status=p_status where id=p_order_id;
end $$;
do $$ declare r record; begin
 for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
 and p.proname in ('create_dom_order','adjust_product_stock','release_order_stock','advance_dom_order') loop
 execute format('revoke all on function %s from public,anon,authenticated',r.sig);
 execute format('grant execute on function %s to service_role',r.sig);
 end loop;
end $$;
commit;
