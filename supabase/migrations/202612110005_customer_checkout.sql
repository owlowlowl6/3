-- Secure customer checkout RPC.
-- The browser submits product IDs and quantities only. Prices, stock, customer
-- identity, and order totals are resolved and enforced inside this transaction.

begin;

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
  v_email text;
  v_full_name text;
  v_customer_profile_id uuid;
  v_item record;
  v_product record;
  v_subtotal numeric(12,2) := 0;
  v_order_id uuid;
  v_order_number bigint;
  v_item_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'The cart must contain between 1 and 30 products.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    where jsonb_typeof(item.value) is distinct from 'object'
       or coalesce(item.value->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(item.value->>'quantity', '') !~ '^[1-9][0-9]*$'
       or (item.value->>'quantity')::integer > 20
  ) then
    raise exception 'The cart contains an invalid product or quantity.';
  end if;

  select count(*), count(distinct item.value->>'product_id')
    into v_item_count, v_order_number
  from jsonb_array_elements(p_items) as item(value);

  if v_item_count <> v_order_number then
    raise exception 'Each product may appear only once in the cart.';
  end if;

  if jsonb_typeof(p_shipping_address) is distinct from 'object'
     or length(trim(coalesce(p_shipping_address->>'full_name', ''))) not between 2 and 120
     or length(trim(coalesce(p_shipping_address->>'phone', ''))) not between 5 and 40
     or length(trim(coalesce(p_shipping_address->>'address_line1', ''))) not between 5 and 240
     or length(trim(coalesce(p_shipping_address->>'city', ''))) not between 2 and 100
     or length(trim(coalesce(p_shipping_address->>'postal_code', ''))) not between 2 and 24
     or length(trim(coalesce(p_shipping_address->>'country', ''))) not between 2 and 80 then
    raise exception 'Please provide complete shipping details.';
  end if;

  -- Lock products in a deterministic order to prevent overselling and reduce
  -- deadlock risk when two customers check out at the same time.
  for v_item in
    select
      (item.value->>'product_id')::uuid as product_id,
      (item.value->>'quantity')::integer as quantity
    from jsonb_array_elements(p_items) as item(value)
    order by (item.value->>'product_id')::uuid
  loop
    select p.id, p.name, p.sku, p.price, p.stock
      into v_product
    from ecommerce.products p
    where p.id = v_item.product_id
      and p.is_active = true
    for update;

    if not found then
      raise exception 'A product in your cart is no longer available.';
    end if;

    if v_product.stock < v_item.quantity then
      raise exception 'Insufficient stock for product: %.', v_product.name;
    end if;

    v_subtotal := v_subtotal + (v_product.price * v_item.quantity);
  end loop;

  v_email := nullif(auth.jwt()->>'email', '');
  v_full_name := nullif(auth.jwt()->'user_metadata'->>'full_name', '');

  if v_email is null then
    raise exception 'Your account must have a verified email address to place an order.';
  end if;

  select cp.id
    into v_customer_profile_id
  from ecommerce.customer_profiles cp
  where cp.auth_user_id = v_user_id
  for update;

  if v_customer_profile_id is null then
    insert into ecommerce.customer_profiles (
      auth_user_id, full_name, email
    )
    values (
      v_user_id,
      coalesce(v_full_name, split_part(v_email, '@', 1)),
      v_email
    )
    returning id into v_customer_profile_id;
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
    'pending',
    'unpaid',
    'USD',
    v_subtotal,
    0,
    0,
    0,
    v_subtotal,
    p_shipping_address
  )
  returning id, order_number into v_order_id, v_order_number;

  for v_item in
    select
      (item.value->>'product_id')::uuid as product_id,
      (item.value->>'quantity')::integer as quantity
    from jsonb_array_elements(p_items) as item(value)
    order by (item.value->>'product_id')::uuid
  loop
    select p.id, p.name, p.sku, p.price
      into v_product
    from ecommerce.products p
    where p.id = v_item.product_id;

    insert into ecommerce.order_items (
      order_id,
      product_id,
      product_name,
      sku,
      quantity,
      unit_price,
      line_total
    )
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.sku,
      v_item.quantity,
      v_product.price,
      v_product.price * v_item.quantity
    );

    update ecommerce.products
    set stock = stock - v_item.quantity
    where id = v_item.product_id;
  end loop;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total', v_subtotal,
    'currency', 'USD'
  );
end;
$function$;

revoke all on function ecommerce.create_customer_order(jsonb, jsonb) from public;
revoke all on function ecommerce.create_customer_order(jsonb, jsonb) from anon;
grant execute on function ecommerce.create_customer_order(jsonb, jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
