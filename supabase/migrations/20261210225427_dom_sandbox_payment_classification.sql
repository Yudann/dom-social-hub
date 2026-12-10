-- Only the sandbox-locked server checkout calls this wrapper. No browser grants.
begin;
create function public.reserve_dom_sandbox_payment(p_order_id uuid)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare result jsonb;
begin
 result := public.reserve_midtrans_payment(p_order_id);
 update public.orders set is_test=true where id=p_order_id;
 return result;
end $$;
revoke all on function public.reserve_dom_sandbox_payment(uuid) from public,anon,authenticated;
grant execute on function public.reserve_dom_sandbox_payment(uuid) to service_role;
commit;
