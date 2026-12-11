-- Demo catalog seed based on the product image filenames in storefront/assets/products.
-- Safe to re-run: categories and products are upserted by their stable slugs.
-- Image URLs use asset:<filename> tokens; storefront.service.ts resolves these
-- tokens to the matching bundled Next.js assets at render time.

begin;

insert into ecommerce.categories (name, slug, description, is_active, sort_order)
values
  ('Men', 'men', 'Everyday essentials and considered staples for men.', true, 1),
  ('Women', 'women', 'Modern wardrobe essentials for women.', true, 2),
  ('Kids', 'kids', 'Comfortable everyday pieces for little ones.', true, 3)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  is_active = true,
  sort_order = excluded.sort_order;

with category_ids as (
  select slug, id from ecommerce.categories where slug in ('men', 'women', 'kids')
),
seed_products (
  category_slug, name, slug, description, sku, price, compare_at_price,
  stock, image_url, is_active, is_featured
) as (
  values
    ('men', 'Classic Everyday Jacket', 'men-classic-jacket', 'A versatile everyday jacket with a clean, timeless silhouette.', 'SHZ-M-JKT-001', 89.00::numeric, 119.00::numeric, 24, 'asset:men-jacket.jpg', true, true),
    ('men', 'Modern Utility Jacket', 'men-utility-jacket', 'A modern layer designed for effortless everyday styling.', 'SHZ-M-JKT-002', 96.00::numeric, 129.00::numeric, 18, 'asset:men-jacket-2.jpg', true, false),
    ('men', 'Relaxed Fit Trousers', 'men-relaxed-trousers', 'Comfortable trousers with an easy, relaxed fit.', 'SHZ-M-PNT-001', 64.00::numeric, 84.00::numeric, 30, 'asset:men-pants.jpg', true, false),
    ('men', 'Tailored Everyday Pants', 'men-tailored-pants', 'A refined wardrobe staple for smart-casual outfits.', 'SHZ-M-PNT-002', 72.00::numeric, 92.00::numeric, 20, 'asset:men-pants-2.jpg', true, false),
    ('men', 'Casual Summer Shorts', 'men-casual-shorts', 'Lightweight shorts made for relaxed days.', 'SHZ-M-SHT-001', 38.00::numeric, 49.00::numeric, 36, 'asset:men-short.jpg', true, false),
    ('men', 'Essential Weekend Shorts', 'men-weekend-shorts', 'An easy-wearing short for warm-weather essentials.', 'SHZ-M-SHT-002', 42.00::numeric, 55.00::numeric, 28, 'asset:men-short-2.jpg', true, false),
    ('women', 'Relaxed Women Jacket', 'women-relaxed-jacket', 'A contemporary jacket that layers effortlessly.', 'SHZ-W-JKT-001', 92.00::numeric, 125.00::numeric, 22, 'asset:women-jacket.jpg', true, true),
    ('women', 'Structured Women Jacket', 'women-structured-jacket', 'A polished outer layer with a versatile modern look.', 'SHZ-W-JKT-002', 104.00::numeric, 139.00::numeric, 16, 'asset:women-jacket-2.jpg', true, false),
    ('women', 'Everyday Wide-Leg Pants', 'women-wide-leg-pants', 'Comfort-first trousers for a clean everyday wardrobe.', 'SHZ-W-PNT-001', 68.00::numeric, 89.00::numeric, 26, 'asset:women-pants.jpg', true, false),
    ('women', 'Classic Straight Pants', 'women-straight-pants', 'A versatile straight-leg silhouette for daily wear.', 'SHZ-W-PNT-002', 74.00::numeric, 96.00::numeric, 19, 'asset:women-pants-2.jpg', true, false),
    ('women', 'Relaxed Summer Shorts', 'women-relaxed-shorts', 'An effortless warm-weather essential.', 'SHZ-W-SHT-001', 36.00::numeric, 48.00::numeric, 32, 'asset:women-short.jpg', true, false),
    ('women', 'Everyday Tailored Shorts', 'women-tailored-shorts', 'A smart-casual short with an easy, versatile feel.', 'SHZ-W-SHT-002', 40.00::numeric, 52.00::numeric, 25, 'asset:women-short-2.jpg', true, false),
    ('kids', 'Kids Everyday Jacket', 'kids-everyday-jacket', 'A comfortable outer layer for everyday adventures.', 'SHZ-K-JKT-001', 54.00::numeric, 69.00::numeric, 20, 'asset:kids-jacket.jpg', true, true),
    ('kids', 'Kids Casual Pants', 'kids-casual-pants', 'Easy-to-wear everyday pants made for comfort and movement.', 'SHZ-K-PNT-001', 32.00::numeric, 42.00::numeric, 27, 'asset:kids-pants.jpg', true, false)
)
insert into ecommerce.products (
  category_id, name, slug, description, sku, price, compare_at_price,
  stock, image_url, is_active, is_featured
)
select
  c.id, p.name, p.slug, p.description, p.sku, p.price, p.compare_at_price,
  p.stock, p.image_url, p.is_active, p.is_featured
from seed_products p
join category_ids c on c.slug = p.category_slug
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  sku = excluded.sku,
  price = excluded.price,
  compare_at_price = excluded.compare_at_price,
  stock = excluded.stock,
  image_url = excluded.image_url,
  is_active = excluded.is_active,
  is_featured = excluded.is_featured;

commit;

select
  c.name as category,
  p.name as product,
  p.sku,
  p.price,
  p.stock,
  p.is_active,
  p.image_url
from ecommerce.products p
left join ecommerce.categories c on c.id = p.category_id
where p.slug in (
  'men-classic-jacket', 'men-utility-jacket', 'men-relaxed-trousers',
  'men-tailored-pants', 'men-casual-shorts', 'men-weekend-shorts',
  'women-relaxed-jacket', 'women-structured-jacket', 'women-wide-leg-pants',
  'women-straight-pants', 'women-relaxed-shorts', 'women-tailored-shorts',
  'kids-everyday-jacket', 'kids-casual-pants'
)
order by c.sort_order, p.name;
