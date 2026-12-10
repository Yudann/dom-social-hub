-- Additive upgrade after O/M/C and dom_validate_constraints. No historical rows deleted.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
alter table public.orders add column is_test boolean not null default false;
comment on column public.orders.is_test is 'Explicit owner-verified QA classification; never inferred from a customer name.';
create index orders_reporting_scope_date_idx on public.orders(is_test,created_at,id);

-- Server-only: caller must first verify the live Auth session. No browser EXECUTE grant.
create function public.dom_sales_report(
 p_actor uuid, p_from timestamptz, p_until timestamptz,
 p_scope text default 'operational', p_source text default null,
 p_method text default null, p_page integer default 1
) returns jsonb language plpgsql stable security invoker
set search_path = public,pg_temp as $$
declare result jsonb;
begin
 if not exists(select 1 from profiles p where p.id=p_actor and p.active
   and p.role in ('admin','cashier') and exists(select 1 from auth.identities i where i.user_id=p.id and i.provider='google'))
 then raise exception 'Akses laporan ditolak'; end if;
 if p_from is null or p_until is null or p_from>=p_until
   or p_scope is null or p_scope not in ('operational','test','all')
   or p_page is null or p_page<1 or p_page>1000000
   or (p_source is not null and p_source not in ('customer','cashier'))
   or (p_method is not null and p_method not in ('cash','transfer','qris','midtrans','xendit','bca_va','debit_card','pending'))
 then raise exception 'Filter laporan tidak valid'; end if;
 with filtered as materialized (
   select o.* from orders o where o.created_at>=p_from and o.created_at<p_until
    and (p_scope='all' or o.is_test=(p_scope='test'))
    and (p_source is null or o.source=p_source)
    and (p_method is null or o.payment_method=p_method)
 ), totals as (
   select count(*) as total_orders,
    count(*) filter(where payment_status='paid') as paid_orders,
    coalesce(sum(total_amount::bigint) filter(where payment_status='paid'),0) as revenue,
    count(*) filter(where payment_status is distinct from 'paid' and status<>'cancelled') as unpaid_orders,
    count(*) filter(where payment_status='paid' and status not in ('completed','cancelled')) as operational_orders
   from filtered
 ), methods as (
   select coalesce(payment_method,'Lainnya') as method,sum(total_amount::bigint) as revenue
   from filtered where payment_status='paid' group by 1
 ), sellers as (
   select coalesce(i.product_name,p.name,'Menu historis') as name,
    sum(i.quantity::bigint) as quantity,sum(i.subtotal::bigint) as revenue
   from filtered o join order_items i on i.order_id=o.id left join products p on p.id=i.product_id
   where o.payment_status='paid' group by 1 order by quantity desc,name limit 10
 ), details as (
   select o.id,o.order_number,o.created_at,o.status,o.payment_status,o.total_amount,
    o.pager_number,o.is_test,exists(select 1 from payments p where p.order_id=o.id and p.requires_review) as requires_review
   from filtered o order by o.created_at desc,o.id desc limit 50 offset ((p_page::bigint-1)*50)
 )
 select jsonb_build_object(
  'totalOrders',t.total_orders,'paidOrders',t.paid_orders,'revenue',t.revenue,
  'unpaidOrders',t.unpaid_orders,'operationalOrders',t.operational_orders,
  'methods',coalesce((select jsonb_object_agg(method,revenue) from methods),'{}'::jsonb),
  'bestSellers',coalesce((select jsonb_agg(jsonb_build_array(name,jsonb_build_object('quantity',quantity,'revenue',revenue)) order by quantity desc,name) from sellers),'[]'::jsonb),
  'orders',coalesce((select jsonb_agg(to_jsonb(d) order by d.created_at desc,d.id desc) from details d),'[]'::jsonb),
  'page',p_page,'pageSize',50
 ) into result from totals t;
 return result;
end $$;
revoke all on function public.dom_sales_report(uuid,timestamptz,timestamptz,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.dom_sales_report(uuid,timestamptz,timestamptz,text,text,text,integer) to service_role;
commit;
