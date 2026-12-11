import { createClient } from "@/lib/supabase/server";

export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
};

export type StorefrontProduct = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  image_url: string | null;
  is_featured: boolean;
};

export async function getStorefrontCatalog(categorySlug?: string) {
  const supabase = await createClient();

  const { data: categories, error: categoriesError } = await supabase
    .schema("ecommerce")
    .from("categories")
    .select("id, name, slug, description, image_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (categoriesError) throw categoriesError;

  const selectedCategory = categories?.find(
    (category) => category.slug === categorySlug,
  );

  let productsQuery = supabase
    .schema("ecommerce")
    .from("products")
    .select(
      "id, category_id, name, slug, description, sku, price, compare_at_price, stock, image_url, is_featured",
    )
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (categorySlug) {
    if (!selectedCategory) {
      return { categories: categories ?? [], products: [], selectedCategory: null };
    }
    productsQuery = productsQuery.eq("category_id", selectedCategory.id);
  }

  const { data: products, error: productsError } = await productsQuery;
  if (productsError) throw productsError;

  return {
    categories: categories ?? [],
    products: (products ?? []) as StorefrontProduct[],
    selectedCategory: selectedCategory ?? null,
  };
}

export async function getStorefrontProduct(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("products")
    .select(
      "id, category_id, name, slug, description, sku, price, compare_at_price, stock, image_url, is_featured",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return (data as StorefrontProduct | null) ?? null;
}
