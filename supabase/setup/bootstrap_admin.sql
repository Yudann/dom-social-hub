-- Run ONLY by the project owner in Supabase SQL Editor after the first Google login.
-- Replace the placeholder with the exact Auth user UUID verified in Authentication > Users.
-- Do not grant roles by user_metadata or automatically trust legacy users.
begin;
do $$
declare v_user_id uuid := '00000000-0000-0000-0000-000000000000';
begin
 perform pg_advisory_xact_lock(5819021);
 if exists(select 1 from public.profiles where active and role='admin') then
  raise exception 'Admin pertama sudah tersedia; gunakan /admin/users';
 end if;
 if not exists(select 1 from auth.identities where user_id=v_user_id and provider='google') then
  raise exception 'Pilih UUID akun Google yang sudah terverifikasi di Auth';
 end if;
 update public.profiles set role='admin',active=true where id=v_user_id;
 if not found then raise exception 'Profil belum tersedia'; end if;
end $$;
commit;
