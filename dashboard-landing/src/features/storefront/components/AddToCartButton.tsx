"use client";

import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartProvider";

type Props = {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    stock: number;
    image_url: string | null;
  };
};

export default function AddToCartButton({ product }: Props) {
  const { addItem } = useCart();
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    const result = addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: Number(product.price),
      stock: product.stock,
      imageUrl: product.image_url,
    });

    setMessage(result.success ? "Added to your cart." : result.message);
    setAdded(result.success);
  };

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={handleAdd}
        disabled={product.stock < 1}
        className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#191916] px-7 py-4 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-400 sm:w-auto"
      >
        {added ? <Check size={17} /> : <ShoppingBag size={17} />}
        {product.stock > 0 ? (added ? "Add one more" : "Add to cart") : "Out of stock"}
      </button>
      {message && (
        <p role="status" className={`mt-3 text-sm ${added ? "text-emerald-700" : "text-red-600"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
