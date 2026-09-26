create table public.restaurant_tables (
 id uuid primary key default extensions.uuid_generate_v4(),
 table_number int not null unique,
 capacity int default 4,
 status varchar(20) default 'available',
 created_at timestamp with time zone default now()
);

insert into public.restaurant_tables(table_number, capacity)
values (1,2),(2,4),(3,4),(4,6),(5,6);
