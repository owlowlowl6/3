"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDownUp, Heart, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { StorefrontProduct, StorefrontProductVariant } from "@/features/storefront/api/storefront.service";
import ProductCardActions from "@/features/storefront/components/ProductCardActions";
import GsapReveal from "@/features/storefront/components/GsapReveal";
import { getWishlistProductIds } from "@/features/storefront/api/wishlist.service";
import fallbackProductImage from "@/features/storefront/assets/products/men-jacket.jpg";
import kidsJacket from "@/features/storefront/assets/products/kids-jacket.jpg";
import kidsPants from "@/features/storefront/assets/products/kids-pants.jpg";
import menJacket from "@/features/storefront/assets/products/men-jacket.jpg";
import menJacket2 from "@/features/storefront/assets/products/men-jacket-2.jpg";
import menPants from "@/features/storefront/assets/products/men-pants.jpg";
import menPants2 from "@/features/storefront/assets/products/men-pants-2.jpg";
import menShort from "@/features/storefront/assets/products/men-short.jpg";
import menShort2 from "@/features/storefront/assets/products/men-short-2.jpg";
import womenJacket from "@/features/storefront/assets/products/women-jacket.jpg";
import womenJacket2 from "@/features/storefront/assets/products/women-jacket-2.jpg";
import womenPants from "@/features/storefront/assets/products/women-pants.jpg";
import womenPants2 from "@/features/storefront/assets/products/woman-pants-2.jpg";
import womenShort from "@/features/storefront/assets/products/women-short.jpg";
import womenShort2 from "@/features/storefront/assets/products/women-short-2.jpg";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type SortOption = "featured" | "price-asc" | "price-desc" | "name-asc";

type Props = {
  categorySlug?: string;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const localProductImages: Record<string, string> = {
  "asset:kids-jacket.jpg": kidsJacket.src,
  "asset:kids-pants.jpg": kidsPants.src,
  "asset:men-jacket.jpg": menJacket.src,
  "asset:men-jacket-2.jpg": menJacket2.src,
  "asset:men-pants.jpg": menPants.src,
  "asset:men-pants-2.jpg": menPants2.src,
  "asset:men-short.jpg": menShort.src,
  "asset:men-short-2.jpg": menShort2.src,
  "asset:women-jacket.jpg": womenJacket.src,
  "asset:women-jacket-2.jpg": womenJacket2.src,
  "asset:women-pants.jpg": womenPants.src,
  "asset:women-pants-2.jpg": womenPants2.src,
  "asset:women-short.jpg": womenShort.src,
  "asset:women-short-2.jpg": womenShort2.src,
};

type CollectionProduct = StorefrontProduct & { variants: StorefrontProductVariant[] };

async function fetchCategoryProducts(categorySlug?: string): Promise<CollectionProduct[]> {
  const supabase = createClient();
  let categoryId: string | null = null;

  if (categorySlug) {
    const { data: category, error: categoryError } = await supabase
      .schema("ecommerce")
      .from("categories")
      .select("id")
      .eq("slug", categorySlug)
      .eq("is_active", true)
      .maybeSingle();

    if (categoryError) throw categoryError;
    if (!category) return [];
    categoryId = category.id;
  }

  let query = supabase
    .schema("ecommerce")
    .from("products")
    .select("id, category_id, name, slug, description, sku, price, compare_at_price, stock, image_url, is_featured")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (categoryId) query = query.eq("category_id", categoryId);

  const { data, error } = await query;
  if (error) throw error;

  const productRows = data ?? [];
  const productIds = productRows.map((product) => product.id);
  const { data: variantRows, error: variantsError } = productIds.length
    ? await supabase
        .schema("ecommerce")
        .from("product_variants")
        .select("id, product_id, size, sku, price, compare_at_price, stock")
        .in("product_id", productIds)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
    : { data: [], error: null };
  if (variantsError) throw variantsError;

  const variantsByProduct = new Map<string, StorefrontProductVariant[]>();
  for (const variant of variantRows ?? []) {
    const current = variantsByProduct.get(variant.product_id) ?? [];
    current.push({
      id: variant.id,
      size: variant.size,
      sku: variant.sku,
      price: Number(variant.price),
      compare_at_price: variant.compare_at_price === null ? null : Number(variant.compare_at_price),
      stock: Number(variant.stock),
    });
    variantsByProduct.set(variant.product_id, current);
  }

  return productRows.map((product) => ({
    ...product,
    price: Number(product.price),
    compare_at_price: product.compare_at_price === null ? null : Number(product.compare_at_price),
    stock: Number(product.stock),
    image_url: product.image_url
      ? localProductImages[product.image_url] ?? product.image_url
      : null,
    variants: variantsByProduct.get(product.id) ?? [],
  })) as CollectionProduct[];
}

export default function CollectionBrowser({ categorySlug }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");

  const { data: wishlistIds = [] } = useQuery({
    queryKey: ["storefront", "wishlist"],
    queryFn: getWishlistProductIds,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const {
    data: products = [],
    isError,
    isFetching,
    isPending,
  } = useQuery({
    queryKey: ["storefront", "catalog", categorySlug || "all"],
    queryFn: () => fetchCategoryProducts(categorySlug),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const priceBounds = useMemo(() => {
    if (!products.length) return { min: 0, max: 0 };
    const prices = products.map((product) => Number(product.price));
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const min = minimumPrice.trim() === "" ? null : Number(minimumPrice);
    const max = maximumPrice.trim() === "" ? null : Number(maximumPrice);

    const result = products.filter((product) => {
      const matchesSearch = !query
        || product.name.toLocaleLowerCase().includes(query)
        || (product.description ?? "").toLocaleLowerCase().includes(query)
        || (product.sku ?? "").toLocaleLowerCase().includes(query);
      const price = Number(product.price);
      const matchesMin = min === null || !Number.isFinite(min) || price >= min;
      const matchesMax = max === null || !Number.isFinite(max) || price <= max;
      return matchesSearch && matchesMin && matchesMax;
    });

    if (sort === "price-asc") result.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") result.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [products, search, sort, minimumPrice, maximumPrice]);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const cards = gridRef.current?.querySelectorAll("[data-product-card]");
      if (!cards?.length) return;

      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 42, scale: 0.975 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 88%",
            once: true,
          },
        },
      );
    });
    return () => media.revert();
  }, { scope: gridRef, dependencies: [filteredProducts.length, categorySlug], revertOnUpdate: true });

  const hasFilters = search.trim() !== "" || sort !== "featured"
    || minimumPrice !== "" || maximumPrice !== "";

  const resetFilters = () => {
    setSearch("");
    setSort("featured");
    setMinimumPrice("");
    setMaximumPrice("");
  };

  return (
    <div className="mt-8">
      <GsapReveal y={22}>
      <div className="rounded-[1.5rem] border border-white/75 bg-[#f5f2ec]/90 p-4 text-[#191916] shadow-xl shadow-black/10 backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="collection-search" className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#514e47]"><Search size={13} /> Search collection</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#77736a]" />
              <input id="collection-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, description or SKU" className="h-11 w-full rounded-full border border-black/15 bg-white/90 pl-11 pr-10 text-sm text-[#191916] outline-none transition placeholder:text-[#77736a] focus:border-black/35 focus:bg-white focus:ring-2 focus:ring-black/10" />
              {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#77736a] hover:bg-black/5 hover:text-[#191916]"><X size={15} /></button>}
            </div>
          </div>
          <div className="w-full lg:w-56">
            <label htmlFor="collection-sort" className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#514e47]"><ArrowDownUp size={13} /> Sort by</label>
            <select id="collection-sort" value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="h-11 w-full rounded-full border border-black/15 bg-white/90 px-4 text-sm text-[#191916] outline-none transition focus:border-black/35 focus:ring-2 focus:ring-black/10">
              <option value="featured">Featured & newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-black/10 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div><label htmlFor="collection-min-price" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#514e47]">Min price ($)</label><input id="collection-min-price" type="number" min="0" step="0.01" inputMode="decimal" value={minimumPrice} onChange={(event) => setMinimumPrice(event.target.value)} placeholder={String(priceBounds.min)} className="h-10 w-28 rounded-xl border border-black/15 bg-white/90 px-3 text-sm text-[#191916] outline-none placeholder:text-[#77736a] focus:border-black/35 focus:ring-2 focus:ring-black/10" /></div>
            <div><label htmlFor="collection-max-price" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#514e47]">Max price ($)</label><input id="collection-max-price" type="number" min="0" step="0.01" inputMode="decimal" value={maximumPrice} onChange={(event) => setMaximumPrice(event.target.value)} placeholder={String(priceBounds.max)} className="h-10 w-28 rounded-xl border border-black/15 bg-white/90 px-3 text-sm text-[#191916] outline-none placeholder:text-[#77736a] focus:border-black/35 focus:ring-2 focus:ring-black/10" /></div>
            {minimumPrice !== "" && maximumPrice !== "" && Number(minimumPrice) > Number(maximumPrice) && <p role="alert" className="pb-2 text-xs text-amber-800">Minimum price must not exceed maximum.</p>}
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-xs text-[#514e47]" aria-live="polite"><span className="font-semibold text-[#191916]">{filteredProducts.length}</span> of {products.length} pieces{isFetching ? " · Updating…" : ""}</p>
            {hasFilters && <button type="button" onClick={resetFilters} className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/75 px-3.5 py-2 text-xs font-medium text-[#292923] transition hover:border-black/30 hover:bg-white"><RotateCcw size={13} /> Clear filters</button>}
          </div>
        </div>
      </div>
      </GsapReveal>
      {isPending ? (
        <div className="mt-8 rounded-3xl border border-white/25 bg-white/85 px-6 py-16 text-center text-sm text-[#514e47] backdrop-blur-xl" role="status">Loading collection…</div>
      ) : isError ? (
        <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">Could not load this collection. Please try again.</div>
      ) : filteredProducts.length ? (
        <div ref={gridRef} className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <article key={product.id} data-product-card className="group min-w-0">
              <Link href={`/products/${product.slug}`} className="block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#e8e5df]">
                  <Image src={product.image_url || fallbackProductImage.src} alt={product.name} fill unoptimized className="object-cover transition duration-500 group-hover:scale-[1.04]" sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" />
                  {product.is_featured && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#191916]">Featured</span>}
                  {wishlistIds.includes(product.id) && (
                    <span
                      aria-label="Saved to wishlist"
                      title="Saved to wishlist"
                      className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/55 bg-[#171714]/65 text-rose-300 shadow-lg backdrop-blur-md"
                    >
                      <Heart size={17} className="fill-rose-300" />
                    </span>
                  )}
                  {product.stock <= 0 && <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">Out of stock</span>}
                </div>
              </Link>
              <div className="mt-3 flex min-h-[122px] flex-col rounded-2xl border border-white/40 bg-[#171714]/40 px-3.5 py-3 text-white shadow-lg shadow-black/15 backdrop-blur-lg transition duration-300 group-hover:border-white/60 group-hover:bg-[#171714]/50">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} className="font-medium text-white transition hover:text-white/75">{product.name}</Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/85">{product.description}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">{currency.format(Number(product.price))}</span>
                </div>
                <div className="mt-auto flex items-end justify-end pt-3">
                  <ProductCardActions isSaved={wishlistIds.includes(product.id)} product={{ id: product.id, slug: product.slug, name: product.name, image_url: product.image_url, variants: product.variants }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-black/20 bg-[#f5f2ec]/90 px-6 py-16 text-center text-[#191916] backdrop-blur-xl">
          <SlidersHorizontal className="mx-auto text-[#77736a]" size={30} /><h3 className="mt-4 text-lg font-medium">No matching pieces</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#514e47]">Try a different search or adjust your price range to see more of the collection.</p>
          <button type="button" onClick={resetFilters} className="mt-5 inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/75 px-4 py-2.5 text-sm font-medium text-[#292923] transition hover:bg-white"><RotateCcw size={14} /> Clear filters</button>
        </div>
      )}
    </div>
  );
}
