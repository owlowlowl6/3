import type { Metadata } from "next";
import { redirect } from "next/navigation";

import EcommerceOrdersManagement from "@/features/orders/components/EcommerceOrdersManagement";
import { getEcommerceOrders } from "@/features/orders/api/ecommerce-orders.server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Orders | Admin",
  description: "Manage ecommerce customer orders and payments.",
};

export default async function OrdersPage() {
  const supabase = await createClient();
  const [{ data: canRead }, { data: canManage }] = await Promise.all([
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "orders.read" }),
    supabase.schema("ecommerce").rpc("has_permission", { permission_code: "orders.manage" }),
  ]);

  if (!canRead && !canManage) redirect("/admin");

  const orders = await getEcommerceOrders();

  return <EcommerceOrdersManagement initialOrders={orders} canManage={!!canManage} />;
}
