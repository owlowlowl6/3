-- Allow order readers to see the customer details required by order management.
-- This does not grant access to the general customer directory.
begin;

drop policy if exists "Order readers can view customer details"
on ecommerce.customer_profiles;

create policy "Order readers can view customer details"
on ecommerce.customer_profiles
for select
to authenticated
using (
  ecommerce.has_permission('orders.read')
  or ecommerce.has_permission('orders.manage')
);

notify pgrst, 'reload schema';
commit;
