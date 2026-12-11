import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import pageBackground from "@/features/storefront/assets/bg.jpg";
import { createClient } from "@/lib/supabase/server";
import CartIconLink from "@/features/storefront/components/CartIconLink";
import CollectionBrowser from "@/features/storefront/components/CollectionBrowser";
import CategoryFilter from "@/features/storefront/components/CategoryFilter";
import StorefrontHeaderActions from "@/features/storefront/components/StorefrontHeaderActions";

export const metadata: Metadata = {
  title: "ShZ | Everyday pieces, considered",
  description: "Explore the ShZ collection of considered everyday essentials.",
};

type StorefrontPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function StorefrontPage({
  searchParams,
}: StorefrontPageProps) {
  const { category } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isCustomer = false;
  if (user) {
    const { data: customerProfile } = await supabase
      .schema("ecommerce")
      .from("customer_profiles")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    isCustomer = Boolean(customerProfile);
  }

  return (
    <main
      className="min-h-screen w-full min-w-0 overflow-x-clip text-[#191916]"
      style={{
        backgroundImage: `url(${pageBackground.src})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <header className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-3 py-5 sm:flex-row sm:px-8 sm:py-6">
        <Link
          href="/"
          className="rounded-full border border-white/45 bg-white/10 px-4 py-2 text-lg tracking-[0.18em] text-white shadow-sm backdrop-blur-md transition hover:border-white/75 hover:bg-white/20"
        >
          ShZ Denim
        </Link>
        <nav className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2 text-xs sm:w-auto sm:justify-end sm:gap-3 sm:text-sm">
          <Link
            href="/#collection"
            className="hidden rounded-full border border-white/45 bg-white/10 px-4 py-2 text-white shadow-sm backdrop-blur-md transition hover:border-white/80 hover:bg-white/20 sm:block"
          >
            Collection
          </Link>
          <StorefrontHeaderActions
            isAuthenticated={Boolean(user)}
            isCustomer={isCustomer}
          />
          <CartIconLink />
        </nav>
      </header>

      <section className="relative isolate min-h-[62svh] w-full overflow-hidden sm:min-h-[78svh]">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src="/videos/video-1.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-black/15" />
        <div className="relative mx-auto flex min-h-[62svh] w-full max-w-7xl items-center px-5 py-16 sm:min-h-[78svh] sm:px-8 sm:py-24">
          <div className="flex flex-col items-start gap-5">
            <h1 className="text-3xl font-medium tracking-[-0.035em] text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
              Denim, Defined.
            </h1>
            <Link
              href="#collection"
              className="inline-flex items-center gap-3 rounded-full border border-white/55 bg-white/15 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-black/15 backdrop-blur-md transition hover:border-white/80 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Explore collection <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section
        id="collection"
        className="mx-auto w-full max-w-7xl px-3 py-12 sm:px-8 sm:py-24"
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="mt-3 text-3xl font-medium tracking-tight text-white sm:text-4xl">
              The collection
            </h2>
          </div>
        </div>

        <CategoryFilter selectedCategory={category} />
        <CollectionBrowser categorySlug={category} />
      </section>

      <section
        aria-label="ShZ campaign video"
        className="relative isolate min-h-[42svh] w-full overflow-hidden sm:min-h-[68svh]"
      >
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src="/videos/video-2.mp4" type="video/mp4" />
        </video>
      </section>

      <footer className="px-5 pb-7 pt-4 sm:px-8 sm:pb-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[1.75rem] border border-white/25 bg-[#171714]/25 text-white shadow-xl shadow-black/10 backdrop-blur-md">
          <div className="flex flex-col gap-8 px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-8">
            <div className="max-w-sm">
              <p className="mt-3 text-sm leading-6 text-white/75">
                Thoughtful essentials, considered details, and everyday style
                made simple.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">
                Need a hand?
              </span>
              <Link
                href="/tickets"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-white/20"
              >
                Customer support <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className="mx-6 border-t border-white/15 sm:mx-9" />
          <div className="flex flex-col gap-2 px-6 py-4 text-[11px] text-white/55 sm:flex-row sm:items-center sm:justify-between sm:px-9">
            <span>© 2026 ShZ. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
