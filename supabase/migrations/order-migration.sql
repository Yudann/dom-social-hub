-- Order Management Migration

create table orders(
 id uuid primary key default uuid_generate_v4(),
 order_number text unique not null,
 customer_name text,
 status text not null default 'pending',
 total_amount integer not null default 0,
 created_at timestamptz default now(),
 updated_at timestamptz default now()
);

create table order_items(
 id uuid primary key default uuid_generate_v4(),
 order_id uuid references orders(id) on delete cascade,
 product_id uuid references products(id),
 quantity integer not null,
 price integer not null,
 subtotal integer not null,
 created_at timestamptz default now()
);

alter table orders enable row level security;
alter table order_items enable row level security;

create policy "public manage orders"
on orders
for all
using(true)
with check(true);

create policy "public manage order items"
on order_items
for all
using(true)
with check(true);
