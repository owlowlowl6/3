"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { setWishlistProduct, type WishlistProduct } from "../api/wishlist.service";

export default function WishlistRemoveButton({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => setWishlistProduct(productId, false),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["storefront", "wishlist-products"] });
      const previous = queryClient.getQueryData<WishlistProduct[]>(["storefront", "wishlist-products"]);
      const previousIds = queryClient.getQueryData<string[]>(["storefront", "wishlist"]);
      queryClient.setQueryData<WishlistProduct[]>(["storefront", "wishlist-products"], (items = []) =>
        items.filter((item) => item.id !== productId),
      );
      queryClient.setQueryData<string[]>(["storefront", "wishlist"], (ids = []) =>
        ids.filter((id) => id !== productId),
      );
      return { previous, previousIds };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["storefront", "wishlist-products"], context.previous);
      if (context?.previousIds) queryClient.setQueryData(["storefront", "wishlist"], context.previousIds);
    },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["storefront", "wishlist-products"] }),
      queryClient.invalidateQueries({ queryKey: ["storefront", "wishlist"] }),
    ]),
  });

  return (
    <button
      type="button"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      aria-label="Remove from wishlist"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:border-rose-200/60 hover:bg-rose-400/15 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
    >
      <Heart size={16} className="fill-rose-300 text-rose-300" />
    </button>
  );
}
