-- Synthetic demo catalogue for a NEW/TEST database after all migrations.
-- Not a production catalogue, and not an instruction to overwrite existing menu data.
begin;
insert into public.categories(name,slug) values
 ('Main Course','main-course'),('Appetizer','appetizer'),('Beverage','beverage')
 on conflict do nothing;
with samples(slug,name,description,price,stock,station) as (
 values
 ('main-course','Contoh · Nasi Ayam','Data demo sintetis',30000,30,'kitchen'),
 ('main-course','Contoh · Nasi Sapi','Data demo sintetis',40000,25,'kitchen'),
 ('main-course','Contoh · Nasi Goreng','Data demo sintetis',28000,35,'kitchen'),
 ('main-course','Contoh · Mie Goreng','Data demo sintetis',26000,25,'kitchen'),
 ('main-course','Contoh · Pasta','Data demo sintetis',35000,20,'kitchen'),
 ('main-course','Contoh · Sandwich','Data demo sintetis',30000,20,'kitchen'),
 ('appetizer','Contoh · Kentang','Data demo sintetis',18000,25,'kitchen'),
 ('appetizer','Contoh · Pangsit','Data demo sintetis',22000,30,'kitchen'),
 ('appetizer','Contoh · Roti Bakar','Data demo sintetis',20000,20,'kitchen'),
 ('appetizer','Contoh · Pisang Goreng','Data demo sintetis',18000,20,'kitchen'),
 ('appetizer','Contoh · Onion Ring','Data demo sintetis',20000,20,'kitchen'),
 ('appetizer','Contoh · Chicken Wings','Data demo sintetis',30000,20,'kitchen'),
 ('beverage','Contoh · Americano','Data demo sintetis',20000,50,'bar'),
 ('beverage','Contoh · Latte','Data demo sintetis',25000,50,'bar'),
 ('beverage','Contoh · Cappuccino','Data demo sintetis',25000,40,'bar'),
 ('beverage','Contoh · Matcha','Data demo sintetis',28000,30,'bar'),
 ('beverage','Contoh · Cokelat','Data demo sintetis',25000,30,'bar'),
 ('beverage','Contoh · Lemon Tea','Data demo sintetis',15000,40,'bar'),
 ('beverage','Contoh · Es Teh','Data demo sintetis',10000,50,'bar'),
 ('beverage','Contoh · Air Mineral','Data demo sintetis',6000,50,'bar')
)
insert into public.products(category_id,name,description,price,stock,station,status)
 select c.id,s.name,s.description,s.price,s.stock,s.station,'available'
 from samples s join public.categories c on c.slug=s.slug
 where not exists(select 1 from public.products p where p.category_id=c.id and p.name=s.name);
insert into public.product_variants(product_id,name,price_adjustment)
 select p.id,v.name,v.extra from public.products p
 cross join(values('Panas',0),('Es',2000)) as v(name,extra)
 where p.name in ('Contoh · Americano','Contoh · Latte','Contoh · Cappuccino')
 on conflict(product_id,name) do nothing;
insert into public.restaurant_tables(table_number,capacity,status)
 select n,4,'available' from generate_series(1,20) n on conflict(table_number) do nothing;
commit;
