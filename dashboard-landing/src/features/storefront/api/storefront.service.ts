import { createClient } from "@/lib/supabase/server";
import kidsJacket from "@/features/storefront/assets/products/kids-jacket.jpg";
import kidsPants from "@/features/storefront/assets/products/kids-pants.jpg";
import menJacket from "@/features/storefront/assets/products/men-jacket.jpg";
import menJacket2 from "@/features/storefront/assets/products/men-jacket-2.jpg";
import menPants from "@/features/storefront/assets/products/men-pants.jpg";
import menPants2 from "@/features/storefront/assets/products/men-pants-2.jpg";
import menShort from "@/features/storefront/assets/products/men-short.jpg";
import menShort2 from "@/features/storefront/assets/products/men-short-2.jpg";
import womenJacket from "@/features/storefront/assets/products/women-jacket.jpg";
import womenJacket2 from "@/features/storefront/assets/products/women-jacket-2.jpg";
import womenPants from "@/features/storefront/assets/products/women-pants.jpg";
import womenPants2 from "@/features/storefront/assets/products/woman-pants-2.jpg";
import womenShort from "@/features/storefront/assets/products/women-short.jpg";
import womenShort2 from "@/features/storefront/assets/products/women-short-2.jpg";

const localProductImages: Record<string, string> = {
  "asset:kids-jacket.jpg": kidsJacket.src,
  "asset:kids-pants.jpg": kidsPants.src,
  "asset:men-jacket.jpg": menJacket.src,
  "asset:men-jacket-2.jpg": menJacket2.src,
  "asset:men-pants.jpg": menPants.src,
  "asset:men-pants-2.jpg": menPants2.src,
  "asset:men-short.jpg": menShort.src,
  "asset:men-short-2.jpg": menShort2.src,
  "asset:women-jacket.jpg": womenJacket.src,
  "asset:women-jacket-2.jpg": womenJacket2.src,
  "asset:women-pants.jpg": womenPants.src,
  "asset:women-pants-2.jpg": womenPants2.src,
  "asset:women-short.jpg": womenShort.src,
  "asset:women-short-2.jpg": womenShort2.src,
};

const resolveProductImage = <T extends { image_url: string | null }>(product: T): T => ({
  ...product,
  image_url: product.image_url
    ? localProductImages[product.image_url] ?? product.image_url
    : null,
});

export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
};

export type StorefrontProductVariant = {
  id: string;
  size: string;
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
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
    products: ((products ?? []) as StorefrontProduct[]).map(resolveProductImage),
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
  if (!data) return null;

  const { data: variants, error: variantsError } = await supabase
    .schema("ecommerce")
    .from("product_variants")
    .select("id, size, sku, price, compare_at_price, stock")
    .eq("product_id", data.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (variantsError) throw variantsError;

  return {
    ...resolveProductImage(data as StorefrontProduct),
    variants: (variants ?? []).map((variant) => ({
      ...variant,
      price: Number(variant.price),
      compare_at_price: variant.compare_at_price === null ? null : Number(variant.compare_at_price),
    })) as StorefrontProductVariant[],
  };
}

export async function getStorefrontCategories(): Promise<StorefrontCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("categories")
    .select("id, name, slug, description, image_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as StorefrontCategory[];
}
