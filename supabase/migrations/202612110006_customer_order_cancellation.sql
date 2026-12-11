-- Customer cancellation is enforced inside the database transaction.
-- Only unpaid pending/confirmed orders can be cancelled; reserved stock is restored atomically.

begin;

create or replace function ecommerce.cancel_customer_order(
  p_order_number bigint
)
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
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select cp.id
    into v_customer_profile_id
  from ecommerce.customer_profiles cp
  where cp.auth_user_id = v_user_id;

  if v_customer_profile_id is null then
    raise exception 'Customer profile not found.';
  end if;

  select o.id, o.status, o.payment_status
    into v_order_id, v_order_status, v_payment_status
  from ecommerce.orders o
  where o.order_number = p_order_number
    and o.customer_profile_id = v_customer_profile_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order_status not in ('pending', 'confirmed') then
    raise exception 'This order can no longer be cancelled.';
  end if;

  if v_payment_status in ('paid', 'refunded') then
    raise exception 'Paid orders cannot be cancelled online. Please contact support.';
  end if;

  -- Restore stock in the same transaction as the status change. The locked
  -- order row and status check prevent a second cancellation/restock.
  update ecommerce.products p
  set stock = p.stock + oi.quantity
  from ecommerce.order_items oi
  where oi.order_id = v_order_id
    and oi.product_id = p.id;

  update ecommerce.orders
  set status = 'cancelled',
      updated_at = now()
  where id = v_order_id;

  return jsonb_build_object(
    'order_number', p_order_number,
    'status', 'cancelled'
  );
end;
$function$;

revoke all on function ecommerce.cancel_customer_order(bigint) from public;
revoke all on function ecommerce.cancel_customer_order(bigint) from anon;
grant execute on function ecommerce.cancel_customer_order(bigint) to authenticated;

notify pgrst, 'reload schema';
commit;
