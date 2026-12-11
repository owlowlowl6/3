"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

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
          <Link href="/wishlist" className={glassButtonClass}>
            Wishlist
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
