"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Heart, ShoppingBag } from "lucide-react";
import WishlistRemoveButton from "./WishlistRemoveButton";
import { getWishlistProducts } from "../api/wishlist.service";
import { useCart } from "../context/CartProvider";
import type { WishlistProduct } from "../api/wishlist.service";
import fallbackProductImage from "../assets/products/men-jacket.jpg";
import ScrollReveal from "./ScrollReveal";
import kidsJacket from "../assets/products/kids-jacket.jpg";
import kidsPants from "../assets/products/kids-pants.jpg";
import menJacket from "../assets/products/men-jacket.jpg";
import menJacket2 from "../assets/products/men-jacket-2.jpg";
import menPants from "../assets/products/men-pants.jpg";
import menPants2 from "../assets/products/men-pants-2.jpg";
import menShort from "../assets/products/men-short.jpg";
import menShort2 from "../assets/products/men-short-2.jpg";
import womenJacket from "../assets/products/women-jacket.jpg";
import womenJacket2 from "../assets/products/women-jacket-2.jpg";
import womenPants from "../assets/products/women-pants.jpg";
import womenPants2 from "../assets/products/woman-pants-2.jpg";
import womenShort from "../assets/products/women-short.jpg";
import womenShort2 from "../assets/products/women-short-2.jpg";

const images: Record<string, string> = {
  "asset:kids-jacket.jpg": kidsJacket.src, "asset:kids-pants.jpg": kidsPants.src,
  "asset:men-jacket.jpg": menJacket.src, "asset:men-jacket-2.jpg": menJacket2.src,
  "asset:men-pants.jpg": menPants.src, "asset:men-pants-2.jpg": menPants2.src,
  "asset:men-short.jpg": menShort.src, "asset:men-short-2.jpg": menShort2.src,
  "asset:women-jacket.jpg": womenJacket.src, "asset:women-jacket-2.jpg": womenJacket2.src,
  "asset:women-pants.jpg": womenPants.src, "asset:women-pants-2.jpg": womenPants2.src,
  "asset:women-short.jpg": womenShort.src, "asset:women-short-2.jpg": womenShort2.src,
};
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function WishlistProductCard({ product }: { product: WishlistProduct }) {
  const { addItem } = useCart();
  const inStockVariants = useMemo(() => product.variants.filter((variant) => variant.stock > 0), [product.variants]);
  const [selectedVariantId, setSelectedVariantId] = useState(inStockVariants[0]?.id ?? "");
  const [feedback, setFeedback] = useState("");

  const selectedVariant = product.variants.find((variant) => variant.id === selectedVariantId) ?? null;
  const isUnavailable = inStockVariants.length === 0;

  function handleAddToCart() {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    const result = addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      slug: product.slug,
      name: product.name,
      price: selectedVariant.price,
      stock: selectedVariant.stock,
      imageUrl: product.image_url ? images[product.image_url] ?? product.image_url : fallbackProductImage.src,
    });
    setFeedback(result.success ? `Size ${selectedVariant.size} added to cart.` : result.message);
  }

  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-white/25 bg-[#171714]/50 p-3 text-white shadow-lg shadow-black/10 backdrop-blur-md transition hover:bg-[#171714]/65">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white/10">
          <Image src={product.image_url ? images[product.image_url] ?? product.image_url : fallbackProductImage.src} alt={product.name} fill unoptimized className={`object-cover transition duration-500 group-hover:scale-105 ${isUnavailable ? "grayscale" : ""}`} />
          {isUnavailable && <span className="absolute left-3 top-3 rounded-full border border-white/25 bg-black/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">Out of stock</span>}
        </div>
        <h2 className="mt-3 text-sm font-medium">{product.name}</h2>
      </Link>

      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-xs text-white/65">{isUnavailable ? "Currently unavailable" : `From ${currency.format(Math.min(...inStockVariants.map((variant) => variant.price)))}`}</p>
        <WishlistRemoveButton productId={product.id} />
      </div>

      {product.variants.length > 0 ? (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/65">Available sizes</p>
            {selectedVariant && <span className="text-[10px] text-white/70">{selectedVariant.stock} left</span>}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {product.variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                disabled={variant.stock <= 0}
                onClick={() => { setSelectedVariantId(variant.id); setFeedback(""); }}
                aria-pressed={selectedVariantId === variant.id}
                className={`rounded-lg border px-2 py-2 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-black/20 disabled:text-white/30 ${selectedVariantId === variant.id ? "border-white bg-white/20 text-white" : "border-white/25 bg-white/5 text-white/80 hover:bg-white/15"}`}
                title={variant.stock > 0 ? `${variant.stock} available` : "Sold out"}
              >
                <span className="block text-xs font-medium">{variant.size}</span>
                <span className="mt-0.5 block text-[10px] text-white/65">{currency.format(variant.price)}</span>
                {variant.stock <= 0 && <span className="block text-[9px] uppercase tracking-wide text-rose-200/70">Sold out</span>}
              </button>
            ))}
          </div>
          {selectedVariant && selectedVariant.compare_at_price && selectedVariant.compare_at_price > selectedVariant.price && (
            <p className="mt-2 text-xs text-white/55"><span className="line-through">{currency.format(selectedVariant.compare_at_price)}</span> <span className="text-emerald-200">Sale price</span></p>
          )}
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-amber-200/20 bg-amber-950/20 px-3 py-2 text-xs text-amber-100">Size options are not configured for this item.</p>
      )}

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!selectedVariant || selectedVariant.stock <= 0}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/45 bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ShoppingBag size={15} />
        {isUnavailable ? "Unavailable" : "Add selected size to cart"}
      </button>
      {feedback && <p role="status" aria-live="polite" className="mt-2 text-center text-[11px] text-emerald-200">{feedback}</p>}
    </article>
  );
}

export default function WishlistPage() {
  const { data: products = [], isPending, isError } = useQuery({
    queryKey: ["storefront", "wishlist-products"],
    queryFn: getWishlistProducts,
    staleTime: 60 * 1000,
  });

  return (
    <main className="min-h-screen w-full min-w-0 overflow-x-clip px-3 py-7 text-white sm:px-8 sm:py-8">
      <div className="mx-auto w-full min-w-0 max-w-7xl">
        <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur-md hover:bg-white/20"><ArrowLeft size={15} /> Back to store</Link>
        <div className="mt-8 flex items-center gap-3"><Heart className="fill-rose-300 text-rose-300" /><h1 className="min-w-0 break-words text-2xl font-medium sm:text-3xl">My wishlist</h1></div>
        <p className="mt-2 text-sm text-white">Pieces you have saved for later.</p>
        {isPending ? <p className="mt-10 rounded-2xl border border-white/20 bg-black/25 p-8 text-center text-sm text-white/70 backdrop-blur-md">Loading your wishlist…</p>
          : isError ? <p role="alert" className="mt-10 rounded-2xl border border-red-200/30 bg-red-950/30 p-8 text-center text-sm text-red-100">Could not load your wishlist. Please try again.</p>
          : products.length ? <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => <ScrollReveal key={product.id} y={34}><WishlistProductCard product={product} /></ScrollReveal>)}
          </div>
          : <div className="mt-10 rounded-3xl border border-dashed border-white/30 bg-black/20 px-6 py-16 text-center backdrop-blur-md"><Heart className="mx-auto text-white/45" size={28} /><p className="mt-4 text-lg">Your wishlist is empty</p><p className="mt-2 text-sm text-white/60">Save pieces from the collection and they will appear here.</p><Link href="/#collection" className="mt-5 inline-flex rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm text-white hover:bg-white/20">Explore collection</Link></div>}
      </div>
    </main>
  );
}
