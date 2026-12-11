"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { StorefrontCategory } from "@/features/storefront/api/storefront.service";

type Props = {
  selectedCategory?: string;
};

async function fetchStorefrontCategories(): Promise<StorefrontCategory[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .schema("ecommerce")
    .from("categories")
    .select("id, name, slug, description, image_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as StorefrontCategory[];
}

export default function CategoryFilter({ selectedCategory }: Props) {
  const { data: categories = [], isPending, isError } = useQuery({
    queryKey: ["storefront", "categories"],
    queryFn: fetchStorefrontCategories,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return (
    <nav className="mt-8 flex flex-wrap gap-2" aria-label="Filter products by category">
      <Link
        href="/#collection"
        aria-current={!selectedCategory ? "page" : undefined}
        className={`rounded-full border px-4 py-2 text-sm transition ${!selectedCategory ? "border-white/45 bg-[#191916]/80 text-white shadow-md backdrop-blur-md" : "border-white/55 bg-white/10 text-white shadow-sm backdrop-blur-md hover:border-white hover:bg-white/20"}`}
      >
        All pieces
      </Link>
      {isPending ? <span className="px-3 py-2 text-xs text-white/60">Loading categories…</span> : isError ? <span role="alert" className="px-3 py-2 text-xs text-amber-200">Categories unavailable</span> : categories.map((item) => (
        <Link
          key={item.id}
          href={`/?category=${encodeURIComponent(item.slug)}#collection`}
          aria-current={selectedCategory === item.slug ? "page" : undefined}
          className={`rounded-full border px-4 py-2 text-sm transition ${selectedCategory === item.slug ? "border-white/45 bg-[#191916]/80 text-white shadow-md backdrop-blur-md" : "border-white/55 bg-white/10 text-white shadow-sm backdrop-blur-md hover:border-white hover:bg-white/20"}`}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}
