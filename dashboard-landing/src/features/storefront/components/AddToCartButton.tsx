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
  const hasDiscount = selectedVariant?.compare_at_price != null
    && selectedVariant.compare_at_price > selectedVariant.price;
  const availableSizes = product.variants.filter((variant) => variant.stock > 0).length;

  const handleAdd = () => {
    if (!selectedVariant || selectedVariant.stock < 1) {
      setMessage("Please select a size that is in stock.");
      setAdded(false);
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
      <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div aria-live="polite" aria-atomic="true">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
              {selectedVariant ? `Price · Size ${selectedVariant.size}` : "Price"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <p className="text-2xl font-semibold tracking-tight text-white">
                {selectedVariant ? currency.format(selectedVariant.price) : "Unavailable"}
              </p>
              {hasDiscount && selectedVariant?.compare_at_price != null && (
                <p className="text-sm text-white/50 line-through">
                  {currency.format(selectedVariant.compare_at_price)}
                </p>
              )}
              {hasDiscount && (
                <span className="rounded-full border border-emerald-200/30 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-100">
                  Special price
                </span>
              )}
            </div>
          </div>
          <span className="text-xs text-white/60">
            {availableSizes} of {product.variants.length} sizes available
          </span>
        </div>

        <fieldset className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
              Select size
            </legend>
            <span className="text-[11px] text-white/45">Unavailable sizes are disabled</span>
          </div>
          {product.variants.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {product.variants.map((variant) => {
                const selected = variant.id === selectedVariantId;
                const inStock = variant.stock > 0;
                const lowStock = inStock && variant.stock <= 3;

                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setMessage("");
                      setAdded(false);
                    }}
                    disabled={!inStock}
                    aria-pressed={selected}
                    aria-label={inStock
                      ? `Size ${variant.size}, ${variant.stock} available`
                      : `Size ${variant.size}, sold out`}
                    className={`group flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#171714] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.03] disabled:text-white/30 disabled:line-through ${selected
                      ? "border-white bg-white text-black shadow-lg shadow-black/15"
                      : "border-white/30 bg-white/[0.04] text-white hover:border-white/70 hover:bg-white/10"}`}
                  >
                    <span className="text-sm font-semibold">{variant.size}</span>
                    <span className={`text-[9px] font-medium no-underline ${!inStock ? "text-white/35" : selected ? "text-black/60" : lowStock ? "text-amber-200" : "text-white/50"}`}>
                      {!inStock ? "Sold out" : lowStock ? `Only ${variant.stock} left` : "In stock"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/65">
              Size options are not available for this product yet.
            </p>
          )}
        </fieldset>

        {selectedVariant && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs">
            <span className={selectedVariant.stock > 3
              ? "text-emerald-100/80"
              : selectedVariant.stock > 0
                ? "text-amber-100"
                : "text-red-200/90"}>
              {selectedVariant.stock > 3
                ? `In stock · ${selectedVariant.stock} available`
                : selectedVariant.stock > 0
                  ? `Low stock · only ${selectedVariant.stock} left`
                  : "This size is currently sold out"}
            </span>
            {selectedVariant.sku && (
              <span className="text-white/45">SKU: {selectedVariant.sku}</span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleAdd}
          disabled={!selectedVariant || selectedVariant.stock < 1}
          className="mt-5 inline-flex w-full items-center justify-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#171714] disabled:cursor-not-allowed disabled:bg-white/35 disabled:text-black/55 sm:w-auto"
        >
          {added ? <Check size={17} /> : <ShoppingBag size={17} />}
          {selectedVariant?.stock ? (added ? "Add one more" : "Add to cart") : "Out of stock"}
        </button>
      </div>
      {message && (
        <p role="status" className={`mt-3 text-sm ${added ? "text-emerald-200" : "text-red-200"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
