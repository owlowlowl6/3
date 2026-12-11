"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, ArrowLeft } from "lucide-react";
import WishlistRemoveButton from "./WishlistRemoveButton";
import { getWishlistProducts } from "../api/wishlist.service";
import fallbackProductImage from "../assets/products/men-jacket.jpg";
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

export default function WishlistPage() {
  const { data: products = [], isPending, isError } = useQuery({
    queryKey: ["storefront", "wishlist-products"],
    queryFn: getWishlistProducts,
    staleTime: 60 * 1000,
  });

  return (
    <main className="min-h-screen px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur-md hover:bg-white/20"><ArrowLeft size={15} /> Back to store</Link>
        <div className="mt-8 flex items-center gap-3"><Heart className="fill-rose-300 text-rose-300" /><h1 className="text-3xl font-medium">My wishlist</h1></div>
        <p className="mt-2 text-sm text-white/65">Pieces you have saved for later.</p>
        {isPending ? <p className="mt-10 rounded-2xl border border-white/20 bg-black/25 p-8 text-center text-sm text-white/70 backdrop-blur-md">Loading your wishlist…</p>
          : isError ? <p role="alert" className="mt-10 rounded-2xl border border-red-200/30 bg-red-950/30 p-8 text-center text-sm text-red-100">Could not load your wishlist. Please try again.</p>
          : products.length ? <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => <article key={product.id} className="group overflow-hidden rounded-2xl border border-white/25 bg-[#171714]/40 p-3 text-white backdrop-blur-md transition hover:bg-[#171714]/55">
              <Link href={`/products/${product.slug}`} className="block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white/10"><Image src={product.image_url ? images[product.image_url] ?? product.image_url : fallbackProductImage.src} alt={product.name} fill unoptimized className="object-cover transition duration-500 group-hover:scale-105" /></div>
                <h2 className="mt-3 text-sm font-medium">{product.name}</h2><p className="mt-1 text-xs text-white/60">{currency.format(product.price)}</p>
              </Link>
              <div className="mt-3 flex justify-end"><WishlistRemoveButton productId={product.id} /></div>
            </article>)}
          </div>
          : <div className="mt-10 rounded-3xl border border-dashed border-white/30 bg-black/20 px-6 py-16 text-center backdrop-blur-md"><Heart className="mx-auto text-white/45" size={28} /><p className="mt-4 text-lg">Your wishlist is empty</p><p className="mt-2 text-sm text-white/60">Save pieces from the collection and they will appear here.</p><Link href="/#collection" className="mt-5 inline-flex rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm text-white hover:bg-white/20">Explore collection</Link></div>}
      </div>
    </main>
  );
}
