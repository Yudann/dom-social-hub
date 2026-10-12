-- Assign existing products to their operational preparation station.
-- Beverage categories go to the bar; all other categorized products go to kitchen.

update public.products as product
set station = case
  when lower(category.name) in ('beverage', 'drink', 'minuman', 'coffee', 'kopi')
    then 'bar'
  else 'kitchen'
end
from public.categories as category
where product.category_id = category.id
  and product.station is null;
