-- Customer wishlist: each customer can save active catalog products to their own list.
create table if not exists ecommerce.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  customer_profile_id uuid not null references ecommerce.customer_profiles(id) on delete cascade,
  product_id uuid not null references ecommerce.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint wishlist_items_customer_product_unique unique (customer_profile_id, product_id)
);

create index if not exists wishlist_items_customer_created_idx
  on ecommerce.wishlist_items (customer_profile_id, created_at desc);

alter table ecommerce.wishlist_items enable row level security;

grant select, insert, delete on ecommerce.wishlist_items to authenticated;

drop policy if exists "Customers manage their own wishlist" on ecommerce.wishlist_items;

create policy "Customers manage their own wishlist"
on ecommerce.wishlist_items
for all
to authenticated
using (
  exists (
    select 1
    from ecommerce.customer_profiles cp
    where cp.id = wishlist_items.customer_profile_id
      and cp.auth_user_id = (select auth.uid())
  )
  and not exists (
    select 1 from public.admins a where a.id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from ecommerce.customer_profiles cp
    where cp.id = wishlist_items.customer_profile_id
      and cp.auth_user_id = (select auth.uid())
  )
  and not exists (
    select 1 from public.admins a where a.id = (select auth.uid())
  )
);
