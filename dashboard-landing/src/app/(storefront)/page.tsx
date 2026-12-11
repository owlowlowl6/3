import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, PackageSearch } from "lucide-react";

import fallbackProductImage from "@/features/storefront/assets/products/men-jacket.jpg";
import pageBackground from "@/features/storefront/assets/bg.jpg";
import { getStorefrontCatalog } from "@/features/storefront/api/storefront.service";
import { createClient } from "@/lib/supabase/server";
import CartIconLink from "@/features/storefront/components/CartIconLink";
import CollectionBrowser from "@/features/storefront/components/CollectionBrowser";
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
  let catalog: Awaited<ReturnType<typeof getStorefrontCatalog>> | null = null;
  let hasError = false;

  try {
    catalog = await getStorefrontCatalog(category);
  } catch {
    hasError = true;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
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

  const products = catalog?.products ?? [];
  const categories = catalog?.categories ?? [];

  return (
    <main className="min-h-screen text-[#191916]" style={{ backgroundImage: `url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <Link
          href="/"
          className="rounded-full border border-white/45 bg-white/10 px-4 py-2 text-lg tracking-[0.18em] text-white shadow-sm backdrop-blur-md transition hover:border-white/75 hover:bg-white/20"
        >
          ShZ Denim
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-3">
          <Link href="/#collection" className="hidden rounded-full border border-white/45 bg-white/10 px-4 py-2 text-white shadow-sm backdrop-blur-md transition hover:border-white/80 hover:bg-white/20 sm:block">Collection</Link>
          <StorefrontHeaderActions isAuthenticated={Boolean(user)} isCustomer={isCustomer} />
          <CartIconLink />
        </nav>
      </header>

      <section className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-white/25 backdrop-blur-[2px] px-7 py-20 sm:px-14 sm:py-28">
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-neutral-600">The new season · ShZ</p>
          <h1 className="mt-6 text-5xl font-medium leading-[1.05] tracking-tight sm:text-7xl">Everyday pieces.<br />Considered design.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-neutral-600">A thoughtful edit of easy-to-wear essentials, made to move with you.</p>
          <Link href="#collection" className="mt-9 inline-flex items-center gap-3 rounded-full border border-white/35 bg-[#191916]/80 px-6 py-3.5 text-sm font-medium text-white shadow-lg shadow-black/15 backdrop-blur-md transition hover:border-white/60 hover:bg-[#191916]/90">
            Explore collection <ArrowRight size={16} />
          </Link>
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] sm:block">
          <div className="absolute inset-0 bg-gradient-to-r from-[#dedbd3] via-transparent to-transparent" />
          <Image src={fallbackProductImage} alt="" fill priority className="object-cover object-center opacity-75 mix-blend-multiply" sizes="48vw" />
        </div>
      </section>

      <section id="collection" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl text-white">The collection</h2>
          </div>
          
        </div>

        <div className="mt-8 flex flex-wrap gap-2" aria-label="Filter products by category">
          <Link href="/#collection" className={`rounded-full border px-4 py-2 text-sm transition ${!category ? "border-white/45 bg-[#191916]/80 text-white shadow-md backdrop-blur-md" : "border-white/55 bg-white/10 text-white shadow-sm backdrop-blur-md hover:border-white hover:bg-white/20"}`}>All pieces</Link>
          {categories.map((item) => (
            <Link key={item.id} href={`/?category=${encodeURIComponent(item.slug)}#collection`} className={`rounded-full border px-4 py-2 text-sm transition ${category === item.slug ? "border-white/45 bg-[#191916]/80 text-white shadow-md backdrop-blur-md" : "border-white/55 bg-white/10 text-white shadow-sm backdrop-blur-md hover:border-white hover:bg-white/20"}`}>
              {item.name}
            </Link>
          ))}
        </div>

        {hasError ? (
          <div role="alert" className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            The collection is temporarily unavailable. Please try again shortly.
          </div>
        ) : products.length ? (
          <CollectionBrowser products={products} />
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-white/35 bg-[#171714]/25 px-6 py-16 text-center text-white backdrop-blur-md">
            <PackageSearch className="mx-auto text-white/60" size={30} />
            <h3 className="mt-4 text-lg font-medium">{category ? "No pieces in this category yet" : "The collection is on its way"}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/70">Products will appear here as soon as they are published from the admin workspace.</p>
            {category && <Link href="/#collection" className="mt-5 inline-flex items-center gap-2 text-sm underline underline-offset-4">View all products <ArrowRight size={14} /></Link>}
          </div>
        )}
      </section>

      <footer className="px-5 pb-7 pt-4 sm:px-8 sm:pb-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[1.75rem] border border-white/25 bg-[#171714]/25 text-white shadow-xl shadow-black/10 backdrop-blur-md">
          <div className="flex flex-col gap-8 px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-8">
            <div className="max-w-sm">
              <p className="mt-3 text-sm leading-6 text-white/75">Thoughtful essentials, considered details, and everyday style made simple.</p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">Need a hand?</span>
              <Link href="/tickets" className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-white/20">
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
