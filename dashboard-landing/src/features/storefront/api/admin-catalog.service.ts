import { createClient } from "@/lib/supabase/client";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
};

export type AdminProduct = {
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
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
};

export type AdminProductVariant = {
  id: string;
  product_id: string;
  size: string;
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  sort_order: number;
  is_active: boolean;
};

export type ProductVariantInput = Omit<AdminProductVariant, "id" | "product_id">;

const db = () => createClient().schema("ecommerce");

export const adminCatalogService = {
  async getCategories(): Promise<AdminCategory[]> {
    const { data, error } = await db()
      .from("categories")
      .select("id, name, slug, description, image_url, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw error;
    return (data ?? []) as AdminCategory[];
  },

  async saveCategory(input: Omit<AdminCategory, "id">, id?: string) {
    const query = db().from("categories");
    const result = id
      ? await query.update(input).eq("id", id)
      : await query.insert(input);
    if (result.error) throw result.error;
  },

  async deleteCategory(id: string) {
    const { error } = await db().from("categories").delete().eq("id", id);
    if (error) throw error;
  },

  async getProducts(): Promise<AdminProduct[]> {
    const { data, error } = await db()
      .from("products")
      .select("id, category_id, name, slug, description, sku, price, compare_at_price, stock, image_url, is_active, is_featured, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as AdminProduct[];
  },

  async saveProduct(input: Omit<AdminProduct, "id" | "created_at">, id?: string): Promise<string> {
    const query = db().from("products");
    const result = id
      ? await query.update(input).eq("id", id).select("id").single()
      : await query.insert(input).select("id").single();
    if (result.error) throw result.error;
    return result.data.id as string;
  },

  async getProductVariants(productId: string): Promise<AdminProductVariant[]> {
    const { data, error } = await db()
      .from("product_variants")
      .select("id, product_id, size, sku, price, compare_at_price, stock, sort_order, is_active")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((variant) => ({
      ...variant,
      price: Number(variant.price),
      compare_at_price: variant.compare_at_price == null ? null : Number(variant.compare_at_price),
      stock: Number(variant.stock),
    })) as AdminProductVariant[];
  },

  async saveProductVariants(productId: string, variants: ProductVariantInput[]) {
    const existing = await this.getProductVariants(productId);
    if (variants.length) {
      const { error } = await db()
        .from("product_variants")
        .upsert(
          variants.map((variant) => ({ ...variant, product_id: productId })),
          { onConflict: "product_id,size" },
        );
      if (error) throw error;
    }

    const retainedSizes = new Set(variants.map((variant) => variant.size));
    const obsolete = existing.filter((variant) => !retainedSizes.has(variant.size));
    for (const variant of obsolete) {
      const { error } = await db()
        .from("product_variants")
        .update({ is_active: false })
        .eq("id", variant.id);
      if (error) throw error;
    }
  },

  async deleteProduct(id: string) {
    const { error } = await db().from("products").delete().eq("id", id);
    if (error) throw error;
  },
};
