-- Additive admin workflows. No historical rows/backfill or stock rewrite.
begin;
create function public.set_dom_product_active(p_product_id uuid,p_active boolean,p_actor uuid)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare p products%rowtype;
begin
 if not exists(select 1 from profiles where id=p_actor and active and role='admin') then raise exception 'Akses admin diperlukan'; end if;
 if p_active is null then raise exception 'Status aktif tidak valid'; end if;
 select * into p from products where id=p_product_id for update;
 if not found then raise exception 'Produk tidak ditemukan'; end if;
 update products set status=case when not p_active then 'inactive' when p.stock=0 then 'out_of_stock' when p.stock<=10 then 'low_stock' else 'available' end,updated_at=now()
 where id=p_product_id returning * into p;
 return jsonb_build_object('id',p.id,'status',p.status,'stock',p.stock);
end $$;
revoke all on function public.set_dom_product_active(uuid,boolean,uuid) from public,anon,authenticated;
grant execute on function public.set_dom_product_active(uuid,boolean,uuid) to service_role;

create function public.save_dom_payment_settings(p_choices jsonb,p_actor uuid)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare r record;
begin
 if not exists(select 1 from profiles where id=p_actor and active and role='admin') then raise exception 'Akses admin diperlukan'; end if;
 perform pg_advisory_xact_lock(5819022);
 perform public.save_payment_choices(p_choices);
 for r in select * from jsonb_to_recordset(p_choices) as x(code text,instructions text,bank_name text,account_name text,account_number text) loop
  if length(coalesce(r.instructions,''))>1000 or length(coalesce(r.bank_name,''))>100
   or length(coalesce(r.account_name,''))>150 or length(coalesce(r.account_number,''))>80 then raise exception 'Informasi pembayaran terlalu panjang'; end if;
  if r.code='transfer' and exists(select 1 from payment_method_settings s where s.code='transfer' and s.enabled
   and (trim(coalesce(r.bank_name,s.bank_name,''))='' or trim(coalesce(r.account_name,s.account_name,''))='' or trim(coalesce(r.account_number,s.account_number,''))=''))
  then raise exception 'Lengkapi rekening transfer sebelum mengaktifkannya'; end if;
  update payment_method_settings set instructions=coalesce(r.instructions,instructions),bank_name=coalesce(r.bank_name,bank_name),
   account_name=coalesce(r.account_name,account_name),account_number=coalesce(r.account_number,account_number),updated_at=now() where code=r.code;
 end loop;
end $$;
revoke all on function public.save_dom_payment_settings(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.save_dom_payment_settings(jsonb,uuid) to service_role;
commit;
