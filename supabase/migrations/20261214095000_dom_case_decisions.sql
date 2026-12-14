begin;
-- Append-only decisions. No gateway commands, refunds or inventory mutations.
create table public.dom_order_decisions (
 id uuid primary key default gen_random_uuid(),
 request_key uuid not null unique,
 order_id uuid not null references public.orders(id),
 actor_id uuid not null references public.profiles(id),
 actor_name text not null,
 action text not null check(action in ('note','resolve','reopen','classify_test','classify_operational')),
 reason text not null check(char_length(reason) between 10 and 2000),
 reference text not null default '' check(char_length(reference)<=300),
 before_state jsonb not null,
 after_state jsonb not null,
 created_at timestamptz not null default now()
);
create index dom_order_decisions_order_history on public.dom_order_decisions(order_id,created_at desc,id desc);
create index dom_order_decisions_actor on public.dom_order_decisions(actor_id);
alter table public.dom_order_decisions enable row level security;
revoke all on public.dom_order_decisions from public,anon,authenticated,service_role;
grant select,insert on public.dom_order_decisions to service_role;

create function public.record_dom_order_decision(p_order uuid,p_actor uuid,p_action text,p_reason text,p_reference text,p_request uuid)
returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare o orders%rowtype; p payments%rowtype; previous dom_order_decisions%rowtype;
 actor text; v_id uuid; v_before jsonb; v_after jsonb;
begin
 select coalesce(nullif(name,''),email,'Admin') into actor from profiles where id=p_actor and role='admin' and active;
 if actor is null then raise exception 'Akses admin aktif diperlukan'; end if;
 if p_request is null or p_action is null or p_action not in ('note','resolve','reopen','classify_test','classify_operational')
   or p_reason is null or char_length(trim(p_reason)) not between 10 and 2000 or char_length(coalesce(p_reference,''))>300 then raise exception 'Keputusan tidak valid'; end if;
 -- Same lock order as payment processing: order then payment. Serialize duplicate requests too.
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into previous from dom_order_decisions where request_key=p_request;
 if found then
   if previous.order_id<>p_order or previous.actor_id<>p_actor or previous.action<>p_action or previous.reason<>trim(p_reason) or previous.reference<>coalesce(trim(p_reference),'') then raise exception 'Kunci permintaan telah dipakai untuk keputusan berbeda'; end if;
   return previous.id;
 end if;
 select * into o from orders where id=p_order for update;
 if not found then raise exception 'Pesanan tidak ditemukan'; end if;
 select * into p from payments where order_id=p_order for update;
 if not found then raise exception 'Pembayaran tidak ditemukan'; end if;
 v_before=jsonb_build_object('is_test',o.is_test,'requires_review',p.requires_review,'payment_status',p.payment_status,'provider_status',p.provider_status);
 if p_action='resolve' then
   if not p.requires_review or p.payment_status<>'paid' or char_length(trim(coalesce(p_reference,'')))<3 then raise exception 'Review lunas dan referensi penanganan wajib tersedia'; end if;
   update payments set requires_review=false where id=p.id;
 elsif p_action='reopen' then
   if p.payment_status<>'paid' then raise exception 'Review hanya untuk pembayaran lunas; gunakan catatan untuk hasil belum pasti'; end if;
   update payments set requires_review=true where id=p.id;
 elsif p_action='classify_test' then
   update orders set is_test=true where id=o.id;
 elsif p_action='classify_operational' then
   -- All Midtrans sessions in this release are sandbox. Their amounts are never revenue.
   if p.provider='midtrans' or o.payment_method='midtrans' then raise exception 'Transaksi sandbox tidak boleh menjadi operasional'; end if;
   update orders set is_test=false where id=o.id;
 end if;
 select jsonb_build_object('is_test',is_test,'requires_review',requires_review,'payment_status',payments.payment_status,'provider_status',provider_status)
 into v_after from orders join payments on payments.order_id=orders.id where orders.id=p_order;
 insert into dom_order_decisions(request_key,order_id,actor_id,actor_name,action,reason,reference,before_state,after_state)
 values(p_request,p_order,p_actor,actor,p_action,trim(p_reason),coalesce(trim(p_reference),''),v_before,v_after) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.record_dom_order_decision(uuid,uuid,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.record_dom_order_decision(uuid,uuid,text,text,text,uuid) to service_role;
commit;
