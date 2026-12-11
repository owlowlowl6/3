"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartProvider";

export default function CartIconLink() {
  const { itemCount, isHydrated } = useCart();

  return (
    <Link
      href="/cart"
      aria-label={isHydrated ? `Shopping cart, ${itemCount} items` : "Shopping cart"}
      className="relative inline-flex items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 text-sm transition hover:border-neutral-900"
    >
      <ShoppingBag size={16} aria-hidden="true" />
      <span>Cart</span>
      {isHydrated && itemCount > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#191916] px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {itemCount}
        </span>
      )}
    </Link>
  );
}
