"use client";

import { useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { createClient } from "@/lib/supabase/client";
import type { StorefrontCategory } from "@/features/storefront/api/storefront.service";

gsap.registerPlugin(ScrollTrigger, useGSAP);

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
  const navRef = useRef<HTMLElement>(null);
  const { data: categories = [], isPending, isError } = useQuery({
    queryKey: ["storefront", "categories"],
    queryFn: fetchStorefrontCategories,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const chips = navRef.current?.querySelectorAll("[data-category-chip]");
      if (!chips?.length) return;
      gsap.fromTo(
        chips,
        { autoAlpha: 0, y: 18 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: navRef.current,
            start: "top 94%",
            once: true,
          },
        },
      );
    });
    return () => media.revert();
  }, { scope: navRef, dependencies: [categories.length], revertOnUpdate: true });

  return (
    <nav ref={navRef} className="mt-8 flex flex-wrap gap-2" aria-label="Filter products by category">
      <Link
        href="/#collection"
        aria-current={!selectedCategory ? "page" : undefined}
        data-category-chip className={`rounded-full border px-4 py-2 text-sm transition ${!selectedCategory ? "border-white/45 bg-[#191916]/80 text-white shadow-md backdrop-blur-md" : "border-white/55 bg-white/10 text-white shadow-sm backdrop-blur-md hover:border-white hover:bg-white/20"}`}
      >
        All pieces
      </Link>
      {isPending ? <span className="px-3 py-2 text-xs text-white/60">Loading categories…</span> : isError ? <span role="alert" className="px-3 py-2 text-xs text-amber-200">Categories unavailable</span> : categories.map((item) => (
        <Link
          key={item.id}
          data-category-chip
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
