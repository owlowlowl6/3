-- Granular RBAC for the ecommerce schema.
-- CRM/support roles remain independent and are intentionally not modified.
begin;

create table if not exists ecommerce.roles (
  code text primary key,
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  constraint roles_code_format check (code ~ '^[a-z][a-z0-9_]*$')
);

create table if not exists ecommerce.permissions (
  code text primary key,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  constraint permissions_code_format check (code ~ '^[a-z][a-z0-9_.]*$')
);

create table if not exists ecommerce.role_permissions (
  role_code text not null references ecommerce.roles(code) on delete cascade,
  permission_code text not null references ecommerce.permissions(code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_code, permission_code)
);

insert into ecommerce.roles (code, name, description, is_system)
values
  ('super_admin', 'Super Admin', 'Full access to all ecommerce administration capabilities.', true),
  ('admin', 'Admin', 'Access limited to explicitly assigned permissions.', true)
on conflict (code) do update
set name = excluded.name,
    description = excluded.description,
    is_system = true;

insert into ecommerce.permissions (code, name, description)
values
  ('categories.read', 'Read categories', 'View all categories, including inactive categories.'),
  ('categories.manage', 'Manage categories', 'Create, edit, activate, deactivate, and delete categories.'),
  ('products.read', 'Read products', 'View all products, including inactive products.'),
  ('products.manage', 'Manage products', 'Create, edit, activate, deactivate, and delete products.'),
  ('product_images.read', 'Read product images', 'View all product images.'),
  ('product_images.manage', 'Manage product images', 'Add, edit, and delete product images.'),
  ('customers.read', 'Read customers', 'View customer profiles.'),
  ('customers.manage', 'Manage customers', 'Create, edit, and delete customer profiles.'),
  ('orders.read', 'Read orders', 'View customer orders and order items.'),
  ('orders.manage', 'Manage orders', 'Create, edit, and delete orders and order items.'),
  ('storefront.read', 'Read storefront content', 'View all storefront sections, including unpublished sections.'),
  ('storefront.manage', 'Manage storefront content', 'Create, edit, publish, and delete storefront sections.'),
  ('settings.read', 'Read store settings', 'View store settings.'),
  ('settings.manage', 'Manage store settings', 'Create, edit, and delete store settings.'),
  ('roles.read', 'Read roles and permissions', 'View role and permission definitions.'),
  ('roles.manage', 'Manage role assignments', 'Assign and revoke permissions for admin roles.')
on conflict (code) do update
set name = excluded.name,
    description = excluded.description;

-- Only the existing, explicitly designated account is promoted.
update public.admins
set role = 'super_admin',
    updatedat = now()
where id = 'b96ccaf2-89b0-4f9a-ba9c-aa4b55bf6a40'
  and lower(role) = 'admin';

-- Keep the default role least-privileged for future admin records.
alter table public.admins alter column role set default 'admin';

create or replace function ecommerce.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.admins a
    where a.id = (select auth.uid())
      and a.role = 'super_admin'
      and coalesce(a.isverified, true) = true
  );
$function$;

create or replace function ecommerce.has_permission(permission_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    ecommerce.is_super_admin()
    or exists (
      select 1
      from public.admins a
      join ecommerce.role_permissions rp on rp.role_code = a.role
      where a.id = (select auth.uid())
        and coalesce(a.isverified, true) = true
        and rp.permission_code = $1
    );
$function$;

create or replace function ecommerce.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    ecommerce.is_super_admin()
    or exists (
      select 1
      from public.admins a
      join ecommerce.role_permissions rp on rp.role_code = a.role
      where a.id = (select auth.uid())
        and coalesce(a.isverified, true) = true
    );
$function$;

revoke all on function ecommerce.is_super_admin() from public;
revoke all on function ecommerce.has_permission(text) from public;
revoke all on function ecommerce.is_admin() from public;
grant execute on function ecommerce.is_super_admin() to authenticated;
grant execute on function ecommerce.has_permission(text) to authenticated;
grant execute on function ecommerce.is_admin() to authenticated;

alter table ecommerce.roles enable row level security;
alter table ecommerce.permissions enable row level security;
alter table ecommerce.role_permissions enable row level security;

drop policy if exists "Authenticated can read roles" on ecommerce.roles;
create policy "Authenticated can read roles"
on ecommerce.roles for select to authenticated
using (ecommerce.has_permission('roles.read') or ecommerce.is_super_admin());

drop policy if exists "Super admins manage roles" on ecommerce.roles;
create policy "Super admins manage roles"
on ecommerce.roles for all to authenticated
using (ecommerce.is_super_admin())
with check (ecommerce.is_super_admin());

drop policy if exists "Authenticated can read permissions" on ecommerce.permissions;
create policy "Authenticated can read permissions"
on ecommerce.permissions for select to authenticated
using (ecommerce.has_permission('roles.read') or ecommerce.is_super_admin());

drop policy if exists "Super admins manage permissions" on ecommerce.permissions;
create policy "Super admins manage permissions"
on ecommerce.permissions for all to authenticated
using (ecommerce.is_super_admin())
with check (ecommerce.is_super_admin());

drop policy if exists "Admins read their role permissions" on ecommerce.role_permissions;
create policy "Admins read their role permissions"
on ecommerce.role_permissions for select to authenticated
using (
  ecommerce.is_super_admin()
  or exists (
    select 1 from public.admins a
    where a.id = (select auth.uid())
      and a.role = role_permissions.role_code
  )
);

drop policy if exists "Super admins manage role permissions" on ecommerce.role_permissions;
create policy "Super admins manage role permissions"
on ecommerce.role_permissions for all to authenticated
using (ecommerce.is_super_admin())
with check (ecommerce.is_super_admin());

grant select on ecommerce.roles, ecommerce.permissions, ecommerce.role_permissions to authenticated;
grant insert, update, delete on ecommerce.roles, ecommerce.permissions, ecommerce.role_permissions to authenticated;

-- The admins registry can be read by its owner (for login role checks) and by Super Admin.
drop policy if exists "Allow authenticated users to read profile" on public.admins;
drop policy if exists "Only admins can insert admins" on public.admins;
drop policy if exists "Only admins can update admins" on public.admins;
drop policy if exists "Only admins can delete admins" on public.admins;

create policy "Users read own admin membership or super admin reads all"
on public.admins for select to authenticated
using (id = (select auth.uid()) or ecommerce.is_super_admin());

create policy "Only super admins can insert admins"
on public.admins for insert to authenticated
with check (ecommerce.is_super_admin());

create policy "Only super admins can update admins"
on public.admins for update to authenticated
using (ecommerce.is_super_admin())
with check (ecommerce.is_super_admin());

create policy "Only super admins can delete admins"
on public.admins for delete to authenticated
using (ecommerce.is_super_admin());

-- Replace broad ecommerce admin policies with permission-specific policies.
drop policy if exists "Admins manage categories" on ecommerce.categories;
drop policy if exists "Admins manage products" on ecommerce.products;
drop policy if exists "Admins manage product images" on ecommerce.product_images;
drop policy if exists "Admins manage customer profiles" on ecommerce.customer_profiles;
drop policy if exists "Admins manage orders" on ecommerce.orders;
drop policy if exists "Admins manage order items" on ecommerce.order_items;
drop policy if exists "Admins manage storefront sections" on ecommerce.storefront_sections;
drop policy if exists "Admins manage store settings" on ecommerce.store_settings;

create policy "Admins read all categories"
on ecommerce.categories for select to authenticated
using (ecommerce.has_permission('categories.read') or ecommerce.has_permission('categories.manage'));

create policy "Admins manage categories"
on ecommerce.categories for all to authenticated
using (ecommerce.has_permission('categories.manage'))
with check (ecommerce.has_permission('categories.manage'));

create policy "Admins read all products"
on ecommerce.products for select to authenticated
using (ecommerce.has_permission('products.read') or ecommerce.has_permission('products.manage'));

create policy "Admins manage products"
on ecommerce.products for all to authenticated
using (ecommerce.has_permission('products.manage'))
with check (ecommerce.has_permission('products.manage'));

create policy "Admins read all product images"
on ecommerce.product_images for select to authenticated
using (ecommerce.has_permission('product_images.read') or ecommerce.has_permission('product_images.manage'));

create policy "Admins manage product images"
on ecommerce.product_images for all to authenticated
using (ecommerce.has_permission('product_images.manage'))
with check (ecommerce.has_permission('product_images.manage'));

create policy "Admins read customer profiles"
on ecommerce.customer_profiles for select to authenticated
using (ecommerce.has_permission('customers.read') or ecommerce.has_permission('customers.manage'));

create policy "Admins manage customer profiles"
on ecommerce.customer_profiles for all to authenticated
using (ecommerce.has_permission('customers.manage'))
with check (ecommerce.has_permission('customers.manage'));

create policy "Admins read all orders"
on ecommerce.orders for select to authenticated
using (ecommerce.has_permission('orders.read') or ecommerce.has_permission('orders.manage'));

create policy "Admins manage orders"
on ecommerce.orders for all to authenticated
using (ecommerce.has_permission('orders.manage'))
with check (ecommerce.has_permission('orders.manage'));

create policy "Admins read all order items"
on ecommerce.order_items for select to authenticated
using (ecommerce.has_permission('orders.read') or ecommerce.has_permission('orders.manage'));

create policy "Admins manage order items"
on ecommerce.order_items for all to authenticated
using (ecommerce.has_permission('orders.manage'))
with check (ecommerce.has_permission('orders.manage'));

create policy "Admins read all storefront sections"
on ecommerce.storefront_sections for select to authenticated
using (ecommerce.has_permission('storefront.read') or ecommerce.has_permission('storefront.manage'));

create policy "Admins manage storefront sections"
on ecommerce.storefront_sections for all to authenticated
using (ecommerce.has_permission('storefront.manage'))
with check (ecommerce.has_permission('storefront.manage'));

create policy "Admins read store settings"
on ecommerce.store_settings for select to authenticated
using (ecommerce.has_permission('settings.read') or ecommerce.has_permission('settings.manage'));

create policy "Admins manage store settings"
on ecommerce.store_settings for all to authenticated
using (ecommerce.has_permission('settings.manage'))
with check (ecommerce.has_permission('settings.manage'));

grant usage on schema ecommerce to authenticated;
grant select on ecommerce.roles, ecommerce.permissions, ecommerce.role_permissions to authenticated;
grant insert, update, delete on ecommerce.roles, ecommerce.permissions, ecommerce.role_permissions to authenticated;

notify pgrst, 'reload schema';
commit;
