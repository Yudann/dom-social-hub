-- Run after 20261029143000_xendit_gateway.sql in Supabase SQL Editor.
-- Keep existing payment methods on historical orders; only change new choices.
begin;

-- Cash represents "bayar di kasir"; Xendit represents "bayar sekarang".
-- Initialize existing settings only once, preserving owner changes on rerun.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'payment_method_settings'
      and column_name = 'customer_enabled'
  ) then
    alter table public.payment_method_settings
      add column customer_enabled boolean not null default false;
    update public.payment_method_settings
      set customer_enabled = case when code in ('cash', 'xendit') then enabled else false end;
  end if;
end;
$$;

-- Settings are now written only through an authenticated admin server route.
revoke update on public.payment_method_settings from anon, authenticated;
revoke update (label, enabled, instructions, bank_name, account_name, account_number, updated_at)
  on public.payment_method_settings from anon, authenticated;
drop policy if exists "public update payment method settings" on public.payment_method_settings;

create or replace function public.save_payment_choices(p_choices jsonb)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_row record;
begin
  if jsonb_typeof(p_choices) <> 'array' or jsonb_array_length(p_choices) <> 4 then
    raise exception 'Pengaturan harus memuat empat metode';
  end if;
  if (select count(distinct x->>'code') from jsonb_array_elements(p_choices) x) <> 4 then
    raise exception 'Metode pembayaran ganda';
  end if;
  for v_row in select * from jsonb_to_recordset(p_choices)
    as x(code text, enabled boolean, customer_enabled boolean)
  loop
    if v_row.code not in ('cash', 'transfer', 'qris', 'xendit')
       or v_row.enabled is null or v_row.customer_enabled is null
       or (v_row.customer_enabled and (not v_row.enabled or v_row.code not in ('cash', 'xendit'))) then
      raise exception 'Pengaturan pembayaran tidak valid';
    end if;
    update public.payment_method_settings
      set enabled = v_row.enabled,
          customer_enabled = v_row.customer_enabled,
          updated_at = now()
      where code = v_row.code;
    if not found then raise exception 'Metode pembayaran % tidak ditemukan', v_row.code; end if;
  end loop;
end;
$$;

revoke all on function public.save_payment_choices(jsonb) from public, anon, authenticated;
grant execute on function public.save_payment_choices(jsonb) to service_role;

commit;
