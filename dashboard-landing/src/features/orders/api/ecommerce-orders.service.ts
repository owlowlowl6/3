import { createClient } from "@/lib/supabase/client";
import type { EcommerceOrderStatus, EcommercePaymentStatus } from "../types/ecommerce-order.type";

export async function updateEcommerceOrder(
  orderId: string,
  changes: { status?: EcommerceOrderStatus; payment_status?: EcommercePaymentStatus },
): Promise<void> {
  if (!changes.status && !changes.payment_status) {
    throw new Error("No order changes were provided.");
  }

  const supabase = createClient();
  const { error } = await supabase
    .schema("ecommerce")
    .from("orders")
    .update(changes)
    .eq("id", orderId);

  if (error) throw error;
}
