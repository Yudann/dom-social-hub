-- Hardy Coffee and Eatery: indexes for foreign-key joins.
-- Non-destructive performance migration.

create index if not exists customers_user_id_idx
  on public.customers(user_id);

create index if not exists order_items_product_id_idx
  on public.order_items(product_id);

create index if not exists products_category_id_idx
  on public.products(category_id);

create index if not exists stock_movements_product_id_idx
  on public.stock_movements(product_id);
