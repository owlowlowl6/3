import type { Metadata } from "next";
import CartPage from "@/features/storefront/components/CartPage";

export const metadata: Metadata = {
  title: "Shopping Cart | ShZ",
  description: "Review the items in your ShZ shopping cart.",
};

export default function CartRoute() {
  return <CartPage />;
}
