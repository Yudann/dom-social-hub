-- Fresh database ONLY. Historical index migration 005 references customers.
-- Run after 001 and order-migration, before 005. The current app never logs in through these tables.
create table if not exists public.users(
 id uuid primary key default gen_random_uuid(),name text not null,email text unique not null,
 password text,role text,created_at timestamptz default now()
);
create table if not exists public.customers(
 id uuid primary key default gen_random_uuid(),user_id uuid references public.users(id),
 customer_name text not null,phone text,table_number text,created_at timestamptz default now()
);
alter table public.users enable row level security;
alter table public.customers enable row level security;
revoke all on public.users,public.customers from public,anon,authenticated;
