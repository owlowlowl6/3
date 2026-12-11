import { createClient } from "@/lib/supabase/server";
import type { EcommerceOrder, EcommerceOrderItem } from "../types/ecommerce-order.type";

type OrderRow = Omit<EcommerceOrder, "customer" | "items">;
type CustomerRow = { id: string; full_name: string; email: string; phone: string | null };

export async function getEcommerceOrders(): Promise<EcommerceOrder[]> {
  const supabase = await createClient();
  const { data: orderData, error: orderError } = await supabase
    .schema("ecommerce")
    .from("orders")
    .select("id, order_number, customer_profile_id, status, payment_status, currency, subtotal, discount_total, shipping_total, tax_total, total, shipping_address, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (orderError) throw orderError;
  const orders = (orderData ?? []) as unknown as OrderRow[];
  if (orders.length === 0) return [];

  const customerIds = [...new Set(orders.map((order) => order.customer_profile_id))];
  const orderIds = orders.map((order) => order.id);

  const [{ data: customerData, error: customerError }, { data: itemData, error: itemError }] =
    await Promise.all([
      supabase.schema("ecommerce").from("customer_profiles")
        .select("id, full_name, email, phone").in("id", customerIds),
      supabase.schema("ecommerce").from("order_items")
        .select("id, order_id, product_id, product_name, product_size, sku, quantity, unit_price, line_total")
        .in("order_id", orderIds)
        .order("created_at", { ascending: true }),
    ]);

  if (customerError) throw customerError;
  if (itemError) throw itemError;

  const customers = new Map(
    ((customerData ?? []) as unknown as CustomerRow[]).map((customer) => [customer.id, customer]),
  );
  const itemsByOrder = new Map<string, EcommerceOrderItem[]>();
  for (const rawItem of (itemData ?? []) as unknown as (EcommerceOrderItem & { order_id: string })[]) {
    const current = itemsByOrder.get(rawItem.order_id) ?? [];
    current.push({
      id: rawItem.id,
      product_id: rawItem.product_id,
      product_name: rawItem.product_name,
      product_size: rawItem.product_size,
      sku: rawItem.sku,
      quantity: rawItem.quantity,
      unit_price: Number(rawItem.unit_price),
      line_total: Number(rawItem.line_total),
    });
    itemsByOrder.set(rawItem.order_id, current);
  }

  return orders.map((order) => {
    const customer = customers.get(order.customer_profile_id);
    return {
      ...order,
      order_number: Number(order.order_number),
      subtotal: Number(order.subtotal),
      discount_total: Number(order.discount_total),
      shipping_total: Number(order.shipping_total),
      tax_total: Number(order.tax_total),
      total: Number(order.total),
      customer: customer
        ? { full_name: customer.full_name, email: customer.email, phone: customer.phone }
        : { full_name: "Unknown customer", email: "", phone: null },
      items: itemsByOrder.get(order.id) ?? [],
    };
  });
}
