import type { Metadata } from "next";
import { redirect } from "next/navigation";

import ProductsManagement from "@/features/storefront/components/ProductsManagement";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Categories | Admin", description: "Manage storefront categories." };

export default async function CategoriesPage() {
  const supabase = await createClient();
  const [{ data: canRead }, { data: canManage }] = await Promise.all([
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "categories.read" }),
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "categories.manage" }),
  ]);
  if (!canRead && !canManage) redirect("/admin");
  return <ProductsManagement canManageProducts={false} canManageCategories={!!canManage} initialTab="categories" />;
}
