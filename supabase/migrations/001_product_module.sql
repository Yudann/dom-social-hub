
create extension if not exists "uuid-ossp";

create table categories(
 id uuid primary key default uuid_generate_v4(),
 name text unique not null,
 slug text unique not null,
 created_at timestamptz default now(),
 updated_at timestamptz default now()
);

create table products(
 id uuid primary key default uuid_generate_v4(),
 category_id uuid references categories(id),
 name text not null,
 description text,
 image_url text,
 price integer not null default 0,
 stock integer not null default 0,
 status text not null default 'available',
 created_at timestamptz default now(),
 updated_at timestamptz default now()
);

create table stock_movements(
 id uuid primary key default uuid_generate_v4(),
 product_id uuid references products(id) on delete cascade,
 type text not null,
 quantity integer not null,
 reason text,
 created_at timestamptz default now()
);

alter table categories enable row level security;
alter table products enable row level security;
alter table stock_movements enable row level security;

create policy "public read categories" on categories for select using(true);
create policy "public read products" on products for select using(true);
create policy "auth manage products" on products for all to authenticated using(true) with check(true);
create policy "auth stock movement" on stock_movements for all to authenticated using(true) with check(true);
