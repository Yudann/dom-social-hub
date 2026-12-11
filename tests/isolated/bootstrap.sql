-- Synthetic Auth/Storage contracts for a NEW local PostgreSQL cluster only.
-- No OAuth, Auth service, Storage service or Realtime service is emulated here.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema storage;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create table auth.identities(user_id uuid references auth.users(id),provider text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$
 select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)
$$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text);
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to anon,authenticated;
create table public.users(id uuid primary key default gen_random_uuid(),name text,email text,password text,role text);
create table public.customers(id uuid primary key default gen_random_uuid(),user_id uuid references public.users(id));
grant usage on schema public,auth,storage to anon,authenticated,service_role;
grant all on all tables in schema auth,storage to service_role;
alter default privileges in schema public grant all on tables to service_role;
create table public.dom_isolated_environment(run_id uuid primary key,kind text not null check(kind='synthetic-local-only'));
revoke all on public.dom_isolated_environment from public,anon,authenticated,service_role;
