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

  async saveProduct(input: Omit<AdminProduct, "id" | "created_at">, id?: string) {
    const query = db().from("products");
    const result = id
      ? await query.update(input).eq("id", id)
      : await query.insert(input);
    if (result.error) throw result.error;
  },

  async deleteProduct(id: string) {
    const { error } = await db().from("products").delete().eq("id", id);
    if (error) throw error;
  },
};
