import type { Metadata } from "next";
import { redirect } from "next/navigation";

import ProductsManagement from "@/features/storefront/components/ProductsManagement";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catalog | Admin", description: "Manage ecommerce products and categories." };

export default async function ProductsPage() {
  const supabase = await createClient();
  const [
    { data: canReadProducts },
    { data: canManageProducts },
    { data: canReadCategories },
    { data: canManageCategories },
  ] = await Promise.all([
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "products.read" }),
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "products.manage" }),
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "categories.read" }),
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "categories.manage" }),
  ]);

  if (!canReadProducts && !canManageProducts && !canReadCategories && !canManageCategories) {
    redirect("/admin");
  }

  return (
    <ProductsManagement
      canReadProducts={!!canReadProducts || !!canManageProducts}
      canManageProducts={!!canManageProducts}
      canReadCategories={!!canReadCategories || !!canManageCategories}
      canManageCategories={!!canManageCategories}
      initialTab={!canReadProducts && !canManageProducts ? "categories" : "products"}
    />
  );
}
