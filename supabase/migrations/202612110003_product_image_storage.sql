-- Product image storage: public reads, permission-gated writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'products',
  'products',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view storefront product images" on storage.objects;
create policy "Public can view storefront product images"
on storage.objects for select
to public
using (bucket_id = 'products');

drop policy if exists "Catalog managers can upload product images" on storage.objects;
create policy "Catalog managers can upload product images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'products'
  and (select ecommerce.has_permission('products.manage'))
);

drop policy if exists "Catalog managers can update product images" on storage.objects;
create policy "Catalog managers can update product images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'products'
  and (select ecommerce.has_permission('products.manage'))
)
with check (
  bucket_id = 'products'
  and (select ecommerce.has_permission('products.manage'))
);

drop policy if exists "Catalog managers can delete product images" on storage.objects;
create policy "Catalog managers can delete product images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'products'
  and (select ecommerce.has_permission('products.manage'))
);
