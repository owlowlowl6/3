import type { Metadata } from "next";
import { redirect } from "next/navigation";

import ProductsManagement from "@/features/storefront/components/ProductsManagement";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Add product | Admin", description: "Create a product for the ecommerce storefront." };

export default async function UploadPage() {
  const supabase = await createClient();
  const { data: allowed } = await supabase.schema("ecommerce").rpc("has_permission", { permission_code: "products.manage" });
  if (!allowed) redirect("/admin");
  return <ProductsManagement canManageProducts canManageCategories={false} />;
}
