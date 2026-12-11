"use client";

import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartProvider";

type ProductVariant = {
  id: string;
  size: string;
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
};

type Props = {
  product: {
    id: string;
    slug: string;
    name: string;
    image_url: string | null;
    variants: ProductVariant[];
  };
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export default function AddToCartButton({ product }: Props) {
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants.find((variant) => variant.stock > 0)?.id ?? product.variants[0]?.id ?? "",
  );
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const selectedVariant = product.variants.find((variant) => variant.id === selectedVariantId);
  const hasDiscount = selectedVariant?.compare_at_price !== null
    && selectedVariant?.compare_at_price !== undefined
    && selectedVariant.compare_at_price > selectedVariant.price;

  const handleAdd = () => {
    if (!selectedVariant) {
      setMessage("Please select an available size.");
      return;
    }
    const result = addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      slug: product.slug,
      name: product.name,
      price: selectedVariant.price,
      stock: selectedVariant.stock,
      imageUrl: product.image_url,
    });
    setMessage(result.success ? `Size ${selectedVariant.size} added to your cart.` : result.message);
    setAdded(result.success);
  };

  return (
    <div className="mt-7">
      <div className="flex flex-wrap items-baseline gap-3">
        <p className="text-2xl font-medium">{selectedVariant ? currency.format(selectedVariant.price) : "Unavailable"}</p>
        {hasDiscount && selectedVariant?.compare_at_price !== null && (
          <p className="text-sm text-white/55 line-through">{currency.format(selectedVariant.compare_at_price)}</p>
        )}
        {hasDiscount && (
          <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/90">Special price</span>
        )}
      </div>

      <fieldset className="mt-6">
        <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Select size</legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((variant) => {
            const selected = variant.id === selectedVariantId;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => { setSelectedVariantId(variant.id); setMessage(""); setAdded(false); }}
                disabled={variant.stock < 1}
                aria-pressed={selected}
                className={`min-w-12 rounded-xl border px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${selected ? "border-white bg-white text-black" : "border-white/35 bg-white/5 text-white hover:bg-white/15"}`}
              >
                {variant.size}
              </button>
            );
          })}
        </div>
      </fieldset>

      {selectedVariant && (
        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-white/70">
          <span>{selectedVariant.stock > 0 ? `${selectedVariant.stock} available in size ${selectedVariant.size}` : "This size is out of stock"}</span>
          {selectedVariant.sku && <span>SKU: {selectedVariant.sku}</span>}
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={!selectedVariant || selectedVariant.stock < 1}
        className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-semibold text-black transition hover:bg-white/85 disabled:cursor-not-allowed disabled:bg-white/40 sm:w-auto"
      >
        {added ? <Check size={17} /> : <ShoppingBag size={17} />}
        {selectedVariant?.stock ? (added ? "Add one more" : "Add to cart") : "Out of stock"}
      </button>
      {message && <p role="status" className={`mt-3 text-sm ${added ? "text-emerald-200" : "text-red-200"}`}>{message}</p>}
    </div>
  );
}
