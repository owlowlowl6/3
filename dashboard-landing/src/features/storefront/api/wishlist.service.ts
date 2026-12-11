import { createClient } from "@/lib/supabase/client";

export type WishlistProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image_url: string | null;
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

  return (data ?? [])
    .map((item) => item.products as unknown as (WishlistProduct & { is_active: boolean }) | null)
    .filter((product): product is WishlistProduct & { is_active: boolean } => Boolean(product?.is_active))
    .map(({ is_active: _isActive, ...product }) => ({ ...product, price: Number(product.price) }));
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
