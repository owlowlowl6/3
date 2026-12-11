import { createClient } from "@/lib/supabase/server";

export type CustomerOrderItem = {
  id: string;
  product_name: string;
  product_size: string | null;
  sku: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type CustomerOrder = {
  id: string;
  order_number: number;
  status: string;
  payment_status: string;
  currency: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  tax_total: number;
  total: number;
  shipping_address: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  items: CustomerOrderItem[];
};

type OrderRow = Omit<CustomerOrder, "items">;

async function getCustomerProfileId() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return null;

  const { data: profile, error } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  return profile?.id ?? null;
}

async function attachItems(orders: OrderRow[]): Promise<CustomerOrder[]> {
  if (!orders.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("order_items")
    .select("id, order_id, product_name, product_size, sku, quantity, unit_price, line_total")
    .in("order_id", orders.map((order) => order.id))
    .order("created_at", { ascending: true });

  if (error) throw error;
  const itemsByOrder = new Map<string, CustomerOrderItem[]>();
  for (const item of data ?? []) {
    const current = itemsByOrder.get(item.order_id) ?? [];
    current.push({
      id: item.id,
      product_name: item.product_name,
      product_size: item.product_size,
      sku: item.sku,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      line_total: Number(item.line_total),
    });
    itemsByOrder.set(item.order_id, current);
  }

  return orders.map((order) => ({
    ...order,
    order_number: Number(order.order_number),
    subtotal: Number(order.subtotal),
    discount_total: Number(order.discount_total),
    shipping_total: Number(order.shipping_total),
    tax_total: Number(order.tax_total),
    total: Number(order.total),
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

export async function getCustomerOrders(): Promise<CustomerOrder[]> {
  const profileId = await getCustomerProfileId();
  if (!profileId) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("orders")
    .select("id, order_number, status, payment_status, currency, subtotal, discount_total, shipping_total, tax_total, total, shipping_address, created_at, updated_at")
    .eq("customer_profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return attachItems((data ?? []) as unknown as OrderRow[]);
}

export async function getCustomerOrder(orderNumber: number): Promise<CustomerOrder | null> {
  const profileId = await getCustomerProfileId();
  if (!profileId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("orders")
    .select("id, order_number, status, payment_status, currency, subtotal, discount_total, shipping_total, tax_total, total, shipping_address, created_at, updated_at")
    .eq("customer_profile_id", profileId)
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  const [order] = await attachItems([data as unknown as OrderRow]);
  return order ?? null;
}
