import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import AddToCartButton from "@/features/storefront/components/AddToCartButton";
import CartIconLink from "@/features/storefront/components/CartIconLink";

import fallbackProductImage from "@/features/storefront/assets/products/men-jacket.jpg";
import { getStorefrontProduct } from "@/features/storefront/api/storefront.service";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  return {
    title: product ? `${product.name} | ShZ` : "Product | ShZ",
    description: product?.description || "Explore the ShZ collection.",
  };
}

export default async function StorefrontProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  if (!product) notFound();

  return (
    <main className="min-h-screen bg-[#f7f5f1] px-5 py-8 text-[#191916] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex justify-end"><CartIconLink /></div>
        <Link href="/#collection" className="inline-flex items-center gap-2 text-sm text-neutral-500 transition hover:text-neutral-900">
          <ArrowLeft size={16} /> Back to collection
        </Link>
        <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-16">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-[#e8e5df]">
            <Image src={product.image_url || fallbackProductImage.src} alt={product.name} fill unoptimized priority className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
          </div>
          <div className="flex flex-col justify-center py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-neutral-500">ShZ · The collection</p>
            <h1 className="mt-5 text-4xl font-medium tracking-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-5 text-2xl">{currency.format(Number(product.price))}</p>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <p className="mt-1 text-sm text-neutral-400 line-through">{currency.format(Number(product.compare_at_price))}</p>
            )}
            <p className="mt-8 whitespace-pre-line text-base leading-8 text-neutral-600">{product.description}</p>
            <div className="mt-8 flex items-center gap-2 text-sm text-neutral-600">
              <PackageCheck size={17} />
              {product.stock > 0 ? `${product.stock} available` : "Currently out of stock"}
            </div>
            <AddToCartButton product={{ id: product.id, slug: product.slug, name: product.name, price: Number(product.price), stock: product.stock, image_url: product.image_url }} />
            <p className="mt-5 border-t border-neutral-200 pt-5 text-xs leading-6 text-neutral-500">Secure checkout is available for signed-in customer accounts. Payment is not collected in this demo.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
