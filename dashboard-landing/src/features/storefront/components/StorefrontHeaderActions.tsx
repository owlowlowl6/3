"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, LogOut } from "lucide-react";
import { getWishlistProductIds } from "@/features/storefront/api/wishlist.service";

import { createClient } from "@/lib/supabase/client";

type StorefrontHeaderActionsProps = {
  isAuthenticated: boolean;
  isCustomer: boolean;
};

const glassButtonClass =
  "rounded-full border border-white/55 bg-white/10 px-4 py-2 text-white shadow-sm backdrop-blur-md transition hover:border-white hover:bg-white/20";

export default function StorefrontHeaderActions({
  isAuthenticated,
  isCustomer,
}: StorefrontHeaderActionsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { data: wishlistIds = [] } = useQuery({
    queryKey: ["storefront", "wishlist"],
    queryFn: getWishlistProductIds,
    enabled: isCustomer,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setIsSigningOut(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        setError("Sign out failed. Please try again.");
        setIsSigningOut(false);
        return;
      }

      queryClient.clear();
      router.replace("/signin");
      router.refresh();
    } catch {
      setError("Sign out failed. Please try again.");
      setIsSigningOut(false);
    }
  }

  return (
    <>
      {isCustomer ? (
        <>
          <Link href="/account/orders" className={glassButtonClass}>
            My orders
          </Link>
          <Link href="/tickets" className={glassButtonClass}>
            Tickets
          </Link>
          <Link href="/wishlist" className={`${glassButtonClass} inline-flex items-center gap-2`}>
            <Heart size={14} className="fill-rose-300 text-rose-300" />
            Wishlist
            <span className="inline-flex min-w-5 items-center justify-center rounded-full border border-white/25 bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white" aria-label={`${wishlistIds.length} saved products`}>
              {wishlistIds.length}
            </span>
          </Link>
        </>
      ) : !isAuthenticated ? (
        <Link href="/signin" className={glassButtonClass}>
          Account
        </Link>
      ) : null}

      {isAuthenticated && (
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className={`${glassButtonClass} inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60`}
          aria-label="Sign out"
        >
          <LogOut size={15} />
          {isSigningOut ? "Signing out…" : "Sign out"}
        </button>
      )}

      {error && (
        <span role="alert" className="text-xs text-white" aria-live="polite">
          {error}
        </span>
      )}
    </>
  );
}
