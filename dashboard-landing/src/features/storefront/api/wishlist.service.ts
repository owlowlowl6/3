import { createClient } from "@/lib/supabase/client";

export type WishlistVariant = {
  id: string;
  size: string;
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
};

export type WishlistProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image_url: string | null;
  variants: WishlistVariant[];
};

export async function getWishlistProductIds(): Promise<string[]> {
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return [];

  const { data: profile, error: profileError } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return [];

  const { data, error } = await supabase
    .schema("ecommerce")
    .from("wishlist_items")
    .select("product_id")
    .eq("customer_profile_id", profile.id);
  if (error) throw error;
  return (data ?? []).map((item) => item.product_id as string);
}

export async function getWishlistProducts(): Promise<WishlistProduct[]> {
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to view your wishlist.");

  const { data: profile, error: profileError } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return [];

  const { data, error } = await supabase
    .schema("ecommerce")
    .from("wishlist_items")
    .select("product_id, products(id, name, slug, description, price, image_url, is_active)")
    .eq("customer_profile_id", profile.id)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const products = (data ?? [])
    .map((item) => item.products as unknown as (Omit<WishlistProduct, "variants"> & { is_active: boolean }) | null)
    .filter((product): product is Omit<WishlistProduct, "variants"> & { is_active: boolean } => Boolean(product?.is_active));

  if (!products.length) return [];

  const { data: variantRows, error: variantsError } = await supabase
    .schema("ecommerce")
    .from("product_variants")
    .select("id, product_id, size, sku, price, compare_at_price, stock")
    .in("product_id", products.map((product) => product.id))
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (variantsError) throw variantsError;

  const variantsByProduct = new Map<string, WishlistVariant[]>();
  for (const variant of variantRows ?? []) {
    const variants = variantsByProduct.get(variant.product_id) ?? [];
    variants.push({
      id: variant.id,
      size: variant.size,
      sku: variant.sku,
      price: Number(variant.price),
      compare_at_price: variant.compare_at_price === null ? null : Number(variant.compare_at_price),
      stock: Number(variant.stock),
    });
    variantsByProduct.set(variant.product_id, variants);
  }

  return products.map(({ is_active: _isActive, ...product }) => ({
    ...product,
    price: Number(product.price),
    variants: variantsByProduct.get(product.id) ?? [],
  }));
}

export async function setWishlistProduct(productId: string, shouldSave: boolean): Promise<void> {
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to save products.");

  const { data: profile, error: profileError } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new Error("A customer profile is required to save products.");

  const wishlist = supabase.schema("ecommerce").from("wishlist_items");
  if (shouldSave) {
    const { error } = await wishlist.upsert(
      { customer_profile_id: profile.id, product_id: productId },
      { onConflict: "customer_profile_id,product_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    return;
  }

  const { error } = await wishlist
    .delete()
    .eq("customer_profile_id", profile.id)
    .eq("product_id", productId);
  if (error) throw error;
}
