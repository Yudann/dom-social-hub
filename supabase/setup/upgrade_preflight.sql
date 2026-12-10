-- Read-only. Run on the confirmed upgrade target before the maintenance window.
select 'duplicate_payment_order' as check_name,order_id::text as reference,count(*) as count
 from public.payments group by order_id having count(*)>1;
select id,name,stock,price,station,category_id from public.products
 where stock<0 or price<0 or station is null or category_id is null;
select provider,payment_status,count(*) from public.payments group by provider,payment_status;
select id,provider_order_id,provider_status from public.payments
 where provider in ('xendit','midtrans') and payment_status='pending';
select policyname,roles,cmd,qual,with_check from pg_policies where schemaname='storage' and tablename='objects';
select p.id,p.email,p.role,p.active from public.profiles p
 where p.active and p.role='admin' and exists(select 1 from auth.identities i where i.user_id=p.id and i.provider='google');
