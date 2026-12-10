-- Maintenance-window cutover AFTER the new app/config is ready. See docs/SETUP.md.
begin;
do $$ begin
 if not exists(select 1 from public.profiles p join auth.identities i on i.user_id=p.id
   where p.role='admin' and p.active and i.provider='google') then
   raise exception 'Siapkan admin Google aktif sebelum cutover akses';
 end if;
end $$;
-- Never copy roles or plaintext passwords from the legacy users table.
do $$ begin
 if to_regclass('public.users') is not null then
   execute 'alter table public.users enable row level security';
   execute 'revoke all on public.users from public, anon, authenticated';
 end if;
end $$;
-- Legacy credentials remain archived and unreadable from browser roles.
-- Revoke column-level grants too, if an older setup granted them separately.
do $$ declare r record; begin
 for r in select table_name,column_name from information_schema.column_privileges where table_schema='public'
  and table_name in ('users','orders','order_items','products','categories','stock_movements','restaurant_tables','payments')
  and grantee in ('anon','authenticated','PUBLIC')
 loop execute format('revoke all (%I) on public.%I from public,anon,authenticated',r.column_name,r.table_name); end loop;
end $$;
-- Remove permissive historical policies before installing role predicates.
do $$ declare r record; begin
 for r in select schemaname,tablename,policyname from pg_policies
   where schemaname='public' and tablename in ('categories','products','stock_movements','restaurant_tables','orders','order_items')
 loop execute format('drop policy %I on %I.%I',r.policyname,r.schemaname,r.tablename); end loop;
end $$;
revoke all on public.categories,public.products,public.stock_movements,public.restaurant_tables,public.orders,public.order_items from public,anon,authenticated;
grant select on public.categories,public.products,public.restaurant_tables to anon,authenticated;
grant insert,update on public.categories,public.products,public.restaurant_tables to authenticated;
grant delete on public.categories,public.restaurant_tables to authenticated;
grant select on public.orders,public.order_items,public.stock_movements to authenticated;
create policy categories_read on public.categories for select to anon,authenticated using(true);
create policy products_read on public.products for select to anon,authenticated using(true);
create policy tables_read on public.restaurant_tables for select to anon,authenticated using(true);
create policy categories_admin on public.categories for all to authenticated using((select private.staff_role())='admin') with check((select private.staff_role())='admin');
create policy products_admin on public.products for all to authenticated using((select private.staff_role())='admin') with check((select private.staff_role())='admin');
create policy tables_admin on public.restaurant_tables for all to authenticated using((select private.staff_role())='admin') with check((select private.staff_role())='admin');
create policy orders_staff on public.orders for select to authenticated using((select private.staff_role()) is not null);
create policy items_staff on public.order_items for select to authenticated using((select private.staff_role()) is not null);
create policy movements_admin on public.stock_movements for select to authenticated using((select private.staff_role())='admin');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('product-images','product-images',true,5242880,array['image/webp','image/jpeg','image/png'])
 on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- Verified on LSP: these historical policies allow anonymous object writes.
drop policy if exists "Public upload product images" on storage.objects;
drop policy if exists "Public delete product images" on storage.objects;
drop policy if exists "Public view product images" on storage.objects;
create policy dom_product_images_insert on storage.objects for insert to authenticated
 with check(bucket_id='product-images' and (select private.staff_role())='admin');
create policy dom_product_images_update on storage.objects for update to authenticated
 using(bucket_id='product-images' and (select private.staff_role())='admin')
 with check(bucket_id='product-images' and (select private.staff_role())='admin');
create policy dom_product_images_delete on storage.objects for delete to authenticated
 using(bucket_id='product-images' and (select private.staff_role())='admin');
create policy dom_product_images_read on storage.objects for select to anon,authenticated using(bucket_id='product-images');
do $$ declare r record; begin
 for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
 and p.proname in ('create_order_with_items','apply_midtrans_payment_status','apply_xendit_payment_status','delete_pending_order') loop
  execute format('revoke all on function %s from public,anon,authenticated',r.sig);
  execute format('grant execute on function %s to service_role',r.sig);
 end loop;
end $$;
revoke all on public.payments,public.payment_method_settings from public,anon,authenticated;
grant select on public.payment_method_settings to anon,authenticated;
commit;
