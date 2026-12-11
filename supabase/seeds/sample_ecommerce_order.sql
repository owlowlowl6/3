-- One-time demo seed for the ecommerce order-management screen.
-- Run manually in Supabase SQL Editor after ecommerce products and the demo
-- customer profile have been created. This does not create Auth/CRM users.
-- Safe guard: refuses to add a duplicate seed if any ecommerce order exists.

begin;

do $$
declare
  v_customer_profile_id uuid;
  v_order_id uuid;
  v_order_number bigint;
  v_subtotal numeric(12,2);
  v_product_count integer;
begin
  if exists (select 1 from ecommerce.orders) then
    raise exception 'Seed cancelled: ecommerce.orders is not empty.';
  end if;

  select cp.id
    into v_customer_profile_id
  from ecommerce.customer_profiles cp
  where cp.auth_user_id = '7a97fc63-48dd-4087-9db1-7dec2783337e'::uuid
    and cp.email = 'customer.demo@example.com';

  if v_customer_profile_id is null then
    raise exception 'Seed cancelled: the approved demo customer profile was not found.';
  end if;

  select count(*), coalesce(sum(p.price), 0)
    into v_product_count, v_subtotal
  from (
    select id, price
    from ecommerce.products
    where is_active = true
    order by created_at asc, id asc
    limit 3
  ) p;

  if v_product_count = 0 then
    raise exception 'Seed cancelled: no active ecommerce products were found. Add at least one active product first.';
  end if;

  insert into ecommerce.orders (
    customer_profile_id,
    status,
    payment_status,
    currency,
    subtotal,
    discount_total,
    shipping_total,
    tax_total,
    total,
    shipping_address
  )
  values (
    v_customer_profile_id,
    'confirmed',
    'paid',
    'USD',
    v_subtotal,
    0,
    0,
    0,
    v_subtotal,
    null
  )
  returning id, order_number into v_order_id, v_order_number;

  insert into ecommerce.order_items (
    order_id,
    product_id,
    product_name,
    sku,
    quantity,
    unit_price,
    line_total
  )
  select
    v_order_id,
    p.id,
    p.name,
    p.sku,
    1,
    p.price,
    p.price
  from (
    select id, name, sku, price
    from ecommerce.products
    where is_active = true
    order by created_at asc, id asc
    limit 3
  ) p;

  raise notice 'Created sample order #% with % item(s), total % USD.',
    v_order_number, v_product_count, v_subtotal;
end;
$$;

commit;

-- Verify the created order and its line items.
select
  o.order_number,
  o.status,
  o.payment_status,
  o.currency,
  o.total,
  cp.full_name as customer_name,
  cp.email as customer_email,
  count(oi.id) as item_count
from ecommerce.orders o
join ecommerce.customer_profiles cp on cp.id = o.customer_profile_id
left join ecommerce.order_items oi on oi.order_id = o.id
where cp.auth_user_id = '7a97fc63-48dd-4087-9db1-7dec2783337e'::uuid
group by o.id, cp.full_name, cp.email
order by o.created_at desc;
