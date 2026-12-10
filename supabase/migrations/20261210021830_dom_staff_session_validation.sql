-- Additive session validation after dom_auth_access; safe before the legacy cutover.
-- A revoked JWT can remain unexpired: verify its session_id against auth.sessions.
begin;
grant usage on schema private to service_role;
create function private.staff_session_exists(p_user_id uuid,p_session_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.sessions s where s.id=p_session_id and s.user_id=p_user_id
   and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function private.staff_session_exists(uuid,uuid) from public,anon,authenticated;
grant execute on function private.staff_session_exists(uuid,uuid) to service_role;
create function public.staff_session_active(p_user_id uuid,p_session_id uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select private.staff_session_exists(p_user_id,p_session_id)
$$;
revoke all on function public.staff_session_active(uuid,uuid) from public,anon,authenticated;
grant execute on function public.staff_session_active(uuid,uuid) to service_role;
create or replace function private.staff_role() returns text language sql stable security definer set search_path='' as $$
 select p.role from public.profiles p
 where p.id=(select auth.uid()) and p.active
 and exists(select 1 from auth.identities i where i.user_id=p.id and i.provider='google')
 and private.staff_session_exists(p.id,nullif((select auth.jwt())->>'session_id','')::uuid)
$$;
commit;
