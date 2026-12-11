export type EcommerceOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type EcommercePaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export type EcommerceOrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_size: string | null;
  sku: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type EcommerceOrder = {
  id: string;
  order_number: number;
  customer_profile_id: string;
  status: EcommerceOrderStatus;
  payment_status: EcommercePaymentStatus;
  currency: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  tax_total: number;
  total: number;
  shipping_address: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  customer: {
    full_name: string;
    email: string;
    phone: string | null;
  };
  items: EcommerceOrderItem[];
};
