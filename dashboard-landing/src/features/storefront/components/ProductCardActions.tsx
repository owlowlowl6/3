"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, X } from "lucide-react";
import { useCart } from "../context/CartProvider";
import { getWishlistProductIds, setWishlistProduct } from "../api/wishlist.service";
import cartIcon from "../assets/icons/cart-icon.png";

type Variant = {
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
    variants: Variant[];
  };
};

export default function ProductCardActions({ product }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addItem } = useCart();
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const { data: wishlistIds = [], isLoading: wishlistLoading } = useQuery({
    queryKey: ["storefront", "wishlist"],
    queryFn: getWishlistProductIds,
    staleTime: 0,\n    refetchOnMount: "always",
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const wishlistMutation = useMutation({
    mutationFn: (shouldSave: boolean) => setWishlistProduct(product.id, shouldSave),
    onMutate: async (shouldSave) => {
      await queryClient.cancelQueries({ queryKey: ["storefront", "wishlist"] });
      const previous = queryClient.getQueryData<string[]>(["storefront", "wishlist"]) ?? [];
      queryClient.setQueryData<string[]>(["storefront", "wishlist"], shouldSave
        ? [...new Set([...previous, product.id])]
        : previous.filter((id) => id !== product.id));
      return { previous };
    },
    onError: (_error, _shouldSave, context) => {
      if (context?.previous) queryClient.setQueryData(["storefront", "wishlist"], context.previous);
    },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["storefront", "wishlist"] }),
      queryClient.invalidateQueries({ queryKey: ["storefront", "wishlist-products"] }),
    ]),
  });

  const isSaved = wishlistIds.includes(product.id);
  const availableVariants = product.variants.filter((variant) => variant.stock > 0);

  function handleWishlist() {
    if (wishlistLoading || wishlistMutation.isPending) return;
    if (wishlistIds === undefined) return;
    // Customers must sign in before a wishlist can be persisted.
    const shouldSave = !isSaved;
    wishlistMutation.mutate(shouldSave, {
      onError: (error) => {
        if (error.message.toLowerCase().includes("sign in")) {
          router.push("/signin?next=%2Fwishlist");
          return;
        }
        setFeedback("Could not update wishlist.");
      },
    });
  }

  function handleAdd(variant: Variant) {
    const result = addItem({
      productId: product.id,
      variantId: variant.id,
      size: variant.size,
      slug: product.slug,
      name: product.name,
      price: variant.price,
      stock: variant.stock,
      imageUrl: product.image_url,
    });
    setFeedback(result.success ? `Size ${variant.size} added to cart.` : result.message);
    if (result.success) setSizePickerOpen(false);
  }

  return (
    <div className="relative flex shrink-0 items-center gap-2 self-end">
      <button
        type="button"
        onClick={handleWishlist}
        disabled={wishlistLoading || wishlistMutation.isPending}
        aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={isSaved}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
      >
        <Heart size={17} className={isSaved ? "fill-rose-400 text-rose-300" : ""} />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setFeedback("");
            setSizePickerOpen((open) => !open);
          }}
          disabled={!availableVariants.length}
          aria-label={`Choose size and add ${product.name} to cart`}
          aria-expanded={sizePickerOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/45 bg-white/15 shadow-sm backdrop-blur-md transition hover:border-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Image src={cartIcon} alt="" width={21} height={21} />
        </button>

        {sizePickerOpen && (
          <div className="absolute bottom-12 right-0 z-30 w-52 rounded-2xl border border-white/30 bg-[#171714]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/65">Choose a size</p>
              <button type="button" onClick={() => setSizePickerOpen(false)} aria-label="Close size selector" className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"><X size={14} /></button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={variant.stock <= 0}
                  onClick={() => handleAdd(variant)}
                  className="rounded-lg border border-white/25 px-2 py-2 text-xs font-medium text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:border-white/10 disabled:text-white/30 disabled:line-through"
                  title={variant.stock > 0 ? `${variant.stock} available` : "Sold out"}
                >
                  {variant.size}
                </button>
              ))}
            </div>
            {feedback && <p role="status" className="mt-2 text-[11px] text-emerald-200">{feedback}</p>}
          </div>
        )}
      </div>
      {feedback && !sizePickerOpen && <span role="status" aria-live="polite" className="max-w-28 text-right text-[10px] leading-4 text-emerald-200">{feedback}</span>}
    </div>
  );
}
