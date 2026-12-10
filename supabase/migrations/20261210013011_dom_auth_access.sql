-- Additive Auth foundation. Safe before application cutover; legacy login and data access remain unchanged.
begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null default '',
 email text not null,
 role text check (role in ('admin','cashier','kitchen','bar')),
 active boolean not null default false,
 created_at timestamptz not null default now(),
 check (not active or role is not null)
);
alter table public.profiles enable row level security;
create function private.staff_role() returns text language sql stable security definer
set search_path = '' as $$
 select role from public.profiles p where id = (select auth.uid()) and active
 and exists(select 1 from auth.identities i where i.user_id=p.id and i.provider='google')
$$;
revoke all on function private.staff_role() from public, anon;
grant execute on function private.staff_role() to authenticated;

create function private.register_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,name,email) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),coalesce(new.email,''));
 return new;
end $$;
revoke all on function private.register_profile() from public,anon,authenticated;
create trigger dom_register_profile after insert on auth.users for each row execute function private.register_profile();
insert into public.profiles(id,name,email)
 select id,coalesce(raw_user_meta_data->>'full_name',''),coalesce(email,'') from auth.users on conflict (id) do nothing;
revoke all on public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
 using (id = (select auth.uid()) or (select private.staff_role()) = 'admin');

create function public.manage_staff_access(p_actor uuid,p_user_id uuid,p_role text,p_active boolean)
returns void language plpgsql security invoker set search_path = public,pg_temp as $$
begin
 -- Serialize role changes, including concurrent removal of the last two admins.
 perform pg_advisory_xact_lock(5819021);
 if not exists(select 1 from profiles where id=p_actor and active and role='admin') then raise exception 'Admin aktif diperlukan'; end if;
 if p_role is not null and p_role not in ('admin','cashier','kitchen','bar') then raise exception 'Role tidak valid'; end if;
 if p_active and not exists(select 1 from auth.identities where user_id=p_user_id and provider='google') then raise exception 'Akun Google terverifikasi diperlukan'; end if;
 if p_active and p_role is null then raise exception 'Role diperlukan untuk akses aktif'; end if;
 if p_actor=p_user_id and (not p_active or p_role is distinct from 'admin') then raise exception 'Tidak dapat menonaktifkan akses admin sendiri'; end if;
 update profiles set role=p_role,active=p_active where id=p_user_id;
 if not found then raise exception 'Pengguna tidak ditemukan'; end if;
 if not exists(select 1 from profiles where active and role='admin') then raise exception 'Admin terakhir harus tetap aktif'; end if;
end $$;
revoke all on function public.manage_staff_access(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.manage_staff_access(uuid,uuid,text,boolean) to service_role;

commit;
