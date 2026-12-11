"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, LogOut, Menu, X } from "lucide-react";
import { getWishlistProductIds } from "@/features/storefront/api/wishlist.service";
import CartIconLink from "@/features/storefront/components/CartIconLink";

import { createClient } from "@/lib/supabase/client";

type StorefrontHeaderActionsProps = {
  isAuthenticated: boolean;
  isCustomer: boolean;
};

const glassButtonClass =
  "rounded-full border border-white/55 bg-white/10 px-4 py-2 text-white shadow-sm backdrop-blur-md transition hover:border-white hover:bg-white/20";

const menuItemClass =
  "flex w-full items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left text-sm text-white transition hover:border-white/35 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

export default function StorefrontHeaderActions({
  isAuthenticated,
  isCustomer,
}: StorefrontHeaderActionsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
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
    <div className="relative flex items-center gap-2">
      {isCustomer ? (
        <>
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

      <CartIconLink />

      {(isAuthenticated || isCustomer) && (
        <div className="relative">
          <button
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="storefront-actions-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className={`${glassButtonClass} inline-flex h-11 w-11 items-center justify-center p-0`}
          >
            {isMenuOpen ? (
              <X size={25} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Menu size={27} strokeWidth={2.5} aria-hidden="true" />
            )}
          </button>

          {isMenuOpen && (
            <div
              id="storefront-actions-menu"
              className="absolute right-0 top-[calc(100%+0.75rem)] z-50 flex w-56 flex-col gap-2 rounded-2xl border border-white/25 bg-[#171714]/85 p-3 shadow-2xl shadow-black/30 backdrop-blur-xl"
            >
              {isCustomer && (
                <Link
                  href="/account/orders"
                  onClick={() => setIsMenuOpen(false)}
                  className={menuItemClass}
                >
                  My orders
                </Link>
              )}
              {isCustomer && (
                <Link
                  href="/tickets"
                  onClick={() => setIsMenuOpen(false)}
                  className={menuItemClass}
                >
                  Tickets
                </Link>
              )}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className={`${menuItemClass} disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <LogOut size={16} />
                  {isSigningOut ? "Signing out…" : "Sign out"}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <span role="alert" className="absolute right-0 top-[calc(100%+4.5rem)] z-50 max-w-56 rounded-lg border border-white/25 bg-black/80 p-2 text-xs text-white" aria-live="polite">
          {error}
        </span>
      )}
    </div>
  );
}
