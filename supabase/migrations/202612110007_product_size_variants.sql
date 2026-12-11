-- Product size variants with independent prices, stock and SKU.
begin;

create table if not exists ecommerce.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references ecommerce.products(id) on delete cascade,
  size text not null,
  sku text,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= price),
  stock integer not null default 0 check (stock >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size),
  unique (sku)
);

create index if not exists product_variants_product_active_idx
  on ecommerce.product_variants(product_id, is_active, sort_order);

alter table ecommerce.product_variants enable row level security;

drop policy if exists "Public can read active product variants" on ecommerce.product_variants;
create policy "Public can read active product variants"
  on ecommerce.product_variants for select
  to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1 from ecommerce.products p
      where p.id = product_variants.product_id and p.is_active = true
    )
  );

drop policy if exists "Catalog managers manage product variants" on ecommerce.product_variants;
create policy "Catalog managers manage product variants"
  on ecommerce.product_variants for all
  to authenticated
  using (ecommerce.has_permission('products.manage'))
  with check (ecommerce.has_permission('products.manage'));

grant select on ecommerce.product_variants to anon, authenticated;
grant insert, update, delete on ecommerce.product_variants to authenticated;

alter table ecommerce.order_items
  add column if not exists variant_id uuid references ecommerce.product_variants(id) on delete set null,
  add column if not exists product_size text;

-- Existing catalog stock is distributed across the initial size range.
-- Prices are intentionally editable per variant after this seed.
insert into ecommerce.product_variants
  (product_id, size, sku, price, compare_at_price, stock, sort_order)
select
  p.id,
  sizes.size,
  case when p.sku is null then null else p.sku || '-' || replace(sizes.size, ' ', '') end,
  round((p.price + sizes.price_delta)::numeric, 2),
  case when p.compare_at_price is null then null
       else round((p.compare_at_price + sizes.price_delta)::numeric, 2) end,
  (p.stock / sizes.size_count) +
    case when sizes.position <= (p.stock % sizes.size_count) then 1 else 0 end,
  sizes.position
from ecommerce.products p
join ecommerce.categories c on c.id = p.category_id
cross join lateral (
  select s.size, s.price_delta, s.position, count(*) over ()::integer as size_count
  from (values
    ('XS', 0::numeric, 1), ('S', 0::numeric, 2), ('M', 0::numeric, 3),
    ('L', 2::numeric, 4), ('XL', 4::numeric, 5), ('XXL', 6::numeric, 6)
  ) as s(size, price_delta, position)
  where c.slug in ('men', 'women')
  union all
  select s.size, 0::numeric, s.position, 6
  from (values
    ('2Y', 1), ('4Y', 2), ('6Y', 3), ('8Y', 4), ('10Y', 5), ('12Y', 6)
  ) as s(size, position)
  where c.slug = 'kids'
) sizes
where p.is_active = true
on conflict (product_id, size) do nothing;

create or replace function ecommerce.sync_product_stock_from_variants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_product_id uuid;
begin
  if tg_op = 'DELETE' then
    v_product_id := old.product_id;
  else
    v_product_id := new.product_id;
  end if;

  update ecommerce.products p
  set stock = coalesce((
    select sum(pv.stock)::integer
    from ecommerce.product_variants pv
    where pv.product_id = v_product_id and pv.is_active = true
  ), 0)
  where p.id = v_product_id;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

drop trigger if exists sync_product_stock_from_variants on ecommerce.product_variants;
create trigger sync_product_stock_from_variants
  after insert or update of stock, is_active, product_id or delete
  on ecommerce.product_variants
  for each row execute function ecommerce.sync_product_stock_from_variants();

-- Keep order prices and stock server-authoritative; the client sends variant IDs only.
create or replace function ecommerce.create_customer_order(
  p_items jsonb,
  p_shipping_address jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_customer_profile_id uuid;
  v_item record;
  v_variant record;
  v_subtotal numeric(12,2) := 0;
  v_order_id uuid;
  v_order_number bigint;
  v_item_count integer;
  v_distinct_item_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required.'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'The cart must be a JSON array.'; end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'The cart must contain between 1 and 30 products.';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_items) as item(value)
    where jsonb_typeof(item.value) is distinct from 'object'
      or coalesce(item.value->>'variant_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(item.value->>'quantity', '') !~ '^[1-9][0-9]*$'
      or (item.value->>'quantity')::integer > 20
  ) then raise exception 'The cart contains an invalid variant or quantity.'; end if;

  select count(*), count(distinct item.value->>'variant_id')
    into v_item_count, v_distinct_item_count
  from jsonb_array_elements(p_items) as item(value);
  if v_item_count <> v_distinct_item_count then raise exception 'Each size variant may appear only once in the cart.'; end if;

  if jsonb_typeof(p_shipping_address) is distinct from 'object'
     or length(trim(coalesce(p_shipping_address->>'full_name', ''))) not between 2 and 120
     or length(trim(coalesce(p_shipping_address->>'phone', ''))) not between 5 and 40
     or length(trim(coalesce(p_shipping_address->>'address_line1', ''))) not between 5 and 240
     or length(trim(coalesce(p_shipping_address->>'city', ''))) not between 2 and 100
     or length(trim(coalesce(p_shipping_address->>'postal_code', ''))) not between 2 and 24
     or length(trim(coalesce(p_shipping_address->>'country', ''))) not between 2 and 80 then
    raise exception 'Please provide complete shipping details.';
  end if;

  for v_item in
    select (item.value->>'variant_id')::uuid as variant_id,
           (item.value->>'quantity')::integer as quantity
    from jsonb_array_elements(p_items) as item(value)
    order by (item.value->>'variant_id')::uuid
  loop
    select pv.id, pv.product_id, pv.size, pv.price, pv.stock, pv.sku,
           p.name, p.is_active as product_active
      into v_variant
    from ecommerce.product_variants pv
    join ecommerce.products p on p.id = pv.product_id
    where pv.id = v_item.variant_id and pv.is_active = true
    for update of pv;
    if not found or not v_variant.product_active then raise exception 'A size variant in your cart is no longer available.'; end if;
    if v_variant.stock < v_item.quantity then raise exception 'Insufficient stock for % size of %.', v_variant.size, v_variant.name; end if;
    v_subtotal := v_subtotal + (v_variant.price * v_item.quantity);
  end loop;

  if exists (select 1 from public.admins a where a.id = v_user_id) then
    raise exception 'Staff accounts cannot place customer orders.';
  end if;

  select cp.id into v_customer_profile_id
  from ecommerce.customer_profiles cp where cp.auth_user_id = v_user_id for update;
  if v_customer_profile_id is null then raise exception 'A customer profile is required before checkout.'; end if;

  insert into ecommerce.orders (
    customer_profile_id, status, payment_status, currency, subtotal,
    discount_total, shipping_total, tax_total, total, shipping_address
  ) values (
    v_customer_profile_id, 'pending', 'unpaid', 'USD', v_subtotal,
    0, 0, 0, v_subtotal, p_shipping_address
  ) returning id, order_number into v_order_id, v_order_number;

  for v_item in
    select (item.value->>'variant_id')::uuid as variant_id,
           (item.value->>'quantity')::integer as quantity
    from jsonb_array_elements(p_items) as item(value)
    order by (item.value->>'variant_id')::uuid
  loop
    select pv.id, pv.product_id, pv.size, pv.price, pv.stock, pv.sku, p.name
      into v_variant
    from ecommerce.product_variants pv
    join ecommerce.products p on p.id = pv.product_id
    where pv.id = v_item.variant_id
    for update of pv;

    insert into ecommerce.order_items (
      order_id, product_id, variant_id, product_size, product_name, sku,
      quantity, unit_price, line_total
    ) values (
      v_order_id, v_variant.product_id, v_variant.id, v_variant.size,
      v_variant.name, v_variant.sku, v_item.quantity, v_variant.price,
      v_variant.price * v_item.quantity
    );

    update ecommerce.product_variants
    set stock = stock - v_item.quantity, updated_at = now()
    where id = v_variant.id;
  end loop;

  return jsonb_build_object(
    'order_id', v_order_id, 'order_number', v_order_number,
    'total', v_subtotal, 'currency', 'USD'
  );
end;
$function$;

revoke all on function ecommerce.sync_product_stock_from_variants() from public, anon, authenticated;
revoke all on function ecommerce.create_customer_order(jsonb, jsonb) from public, anon;
grant execute on function ecommerce.create_customer_order(jsonb, jsonb) to authenticated;

create or replace function ecommerce.cancel_customer_order(p_order_number bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_customer_profile_id uuid;
  v_order_id uuid;
  v_order_status text;
  v_payment_status text;
begin
  if v_user_id is null then raise exception 'Authentication required.'; end if;
  select cp.id into v_customer_profile_id
  from ecommerce.customer_profiles cp where cp.auth_user_id = v_user_id;
  if v_customer_profile_id is null then raise exception 'Customer profile not found.'; end if;

  select o.id, o.status, o.payment_status
    into v_order_id, v_order_status, v_payment_status
  from ecommerce.orders o
  where o.order_number = p_order_number and o.customer_profile_id = v_customer_profile_id
  for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order_status not in ('pending', 'confirmed') then raise exception 'This order can no longer be cancelled.'; end if;
  if v_payment_status in ('paid', 'refunded') then raise exception 'Paid orders cannot be cancelled online. Please contact support.'; end if;

  update ecommerce.product_variants pv
  set stock = pv.stock + oi.quantity, updated_at = now()
  from ecommerce.order_items oi
  where oi.order_id = v_order_id and oi.variant_id = pv.id;

  -- Legacy order lines without a variant still restore the product-level stock.
  update ecommerce.products p
  set stock = p.stock + oi.quantity
  from ecommerce.order_items oi
  where oi.order_id = v_order_id and oi.variant_id is null and oi.product_id = p.id;

  update ecommerce.orders set status = 'cancelled', updated_at = now() where id = v_order_id;
  return jsonb_build_object('order_number', p_order_number, 'status', 'cancelled');
end;
$function$;

revoke all on function ecommerce.cancel_customer_order(bigint) from public, anon;
grant execute on function ecommerce.cancel_customer_order(bigint) to authenticated;

notify pgrst, 'reload schema';
commit;
