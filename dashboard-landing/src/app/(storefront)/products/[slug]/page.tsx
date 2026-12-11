import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, PackageCheck, Sparkles } from "lucide-react";
import AddToCartButton from "@/features/storefront/components/AddToCartButton";
import CartIconLink from "@/features/storefront/components/CartIconLink";

import fallbackProductImage from "@/features/storefront/assets/products/men-jacket.jpg";
import pageBackground from "@/features/storefront/assets/bg.jpg";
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
    title: product ? product.name + " | ShZ" : "Product | ShZ",
    description: product?.description || "Explore the ShZ collection.",
  };
}

export default async function StorefrontProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  if (!product) notFound();

  const hasDiscount = product.compare_at_price !== null && product.compare_at_price > product.price;

  return (
    <main
      className="min-h-screen w-full px-5 pb-12 pt-6 text-white sm:px-8 sm:pb-16 sm:pt-8"
      style={{
        backgroundImage: "url(" + pageBackground.src + ")",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xl font-semibold tracking-[0.18em] text-white transition hover:text-white/75">
            ShZ Denim
          </Link>
          <CartIconLink />
        </header>

        <div className="mt-8">
          <Link
            href="/#collection"
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#171714]/25 px-4 py-2 text-sm text-white/90 backdrop-blur-md transition hover:border-white/60 hover:bg-[#171714]/40"
          >
            <ArrowLeft size={15} /> Back to collection
          </Link>
        </div>

        <div className="mt-7 grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="relative aspect-[4/5] max-h-[520px] w-full overflow-hidden rounded-[2rem] border border-white/30 bg-[#171714]/20 shadow-2xl shadow-black/20 backdrop-blur-sm lg:aspect-auto lg:h-full lg:min-h-[560px] lg:max-h-[680px]">
            <Image
              src={product.image_url || fallbackProductImage.src}
              alt={product.name}
              fill
              unoptimized
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 55vw"
            />
            {product.is_featured && (
              <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#171714]/45 px-4 py-2 text-xs font-medium text-white backdrop-blur-md">
                <Sparkles size={14} /> Featured piece
              </span>
            )}
            {product.stock <= 0 && (
              <span className="absolute bottom-5 left-5 rounded-full border border-white/35 bg-[#171714]/65 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                Currently unavailable
              </span>
            )}
          </div>

          <section className="h-full rounded-[2rem] border border-white/30 bg-[#171714]/35 p-6 text-white shadow-2xl shadow-black/15 backdrop-blur-lg sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/65">
              ShZ · The collection
            </p>
            <h1 className="mt-5 text-3xl font-medium leading-tight tracking-tight sm:text-4xl xl:text-5xl">
              {product.name}
            </h1>

            <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-medium">{currency.format(Number(product.price))}</p>
              {hasDiscount && (
                <p className="text-sm text-white/55 line-through">
                  {currency.format(Number(product.compare_at_price))}
                </p>
              )}
              {hasDiscount && (
                <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/90">
                  Special price
                </span>
              )}
            </div>

            <div className="my-7 border-t border-white/20" />

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
                About this piece
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-white/85 sm:text-base">
                {product.description || "A considered everyday essential from the ShZ collection."}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/[0.07] px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-white/85">
                <PackageCheck size={17} />
                <span>Availability</span>
              </div>
              <span className={product.stock > 0 ? "text-sm font-medium text-white" : "text-sm font-medium text-white/60"}>
                {product.stock > 0 ? product.stock + " in stock" : "Out of stock"}
              </span>
            </div>

            {product.sku && (
              <p className="mt-3 text-xs text-white/50">Product code: {product.sku}</p>
            )}

            <AddToCartButton
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: Number(product.price),
                stock: product.stock,
                image_url: product.image_url,
              }}
            />

            <div className="mt-7 flex items-start gap-3 border-t border-white/20 pt-5 text-xs leading-6 text-white/60">
              <Check size={15} className="mt-1 shrink-0" />
              <p>
                Secure checkout is available for signed-in customer accounts. Payment is not collected in this demo.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
