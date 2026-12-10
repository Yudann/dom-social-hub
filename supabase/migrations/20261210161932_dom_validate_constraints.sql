-- Follow dom_production_cutover (O/M/C) after preflight reports no invalid historic rows.
-- VALIDATE scans data without rewriting balances, order snapshots, payments or identities.
-- Keep the deferred flags unchanged if lock acquisition or validation fails.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
alter table public.restaurant_tables validate constraint dom_table_values;
alter table public.products validate constraint dom_product_required_fields;
alter table public.categories validate constraint dom_category_name;
alter table public.order_items validate constraint dom_item_valid;
alter table public.products validate constraint dom_product_stock_nonnegative;
alter table public.products validate constraint dom_product_price_nonnegative;
commit;
