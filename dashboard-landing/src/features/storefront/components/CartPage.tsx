"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartProvider";
import pageBackground from "../assets/bg.jpg";
import ScrollReveal from "./ScrollReveal";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export default function CartPage() {
  const { items, subtotal, isHydrated, setQuantity, removeItem } = useCart();

  if (!isHydrated) {
    return (
      <p className="py-24 text-center text-sm text-white">
        Loading your cart…
      </p>
    );
  }

  return (
    <main
      className="min-h-screen w-full min-w-0 overflow-x-clip px-3 py-8 text-white sm:px-8 sm:py-16"
      style={{
        backgroundImage: `url(${pageBackground.src})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <Link
          href="/"
          className="text-lg font-bold text-white transition hover:text-white/70 h-fit rounded-3xl border border-white/20 bg-black/30 p-3 shadow-sm backdrop-blur-sm"
        >
          ← Continue shopping
        </Link>

        <div className="mt-7 flex items-end justify-between gap-4">
          <div>
          </div>
          <p className="text-sm text-white font-bold h-fit rounded-2xl border border-white/20 bg-black/30 p-3 shadow-sm backdrop-blur-sm">
            {items.length} {items.length === 1 ? "product" : "products"}
          </p>
        </div>

        {items.length === 0 ? (
          <section className="mt-10 rounded-3xl border border-white/40 bg-black/30 px-6 py-20 text-center p-3 shadow-sm backdrop-blur-sm ">
            <ShoppingBag size={34} className="mx-auto text-white" />
            <h2 className="mt-5 text-xl font-bold text-white ">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm font-bold text-white">
              Find something considered for your everyday.
            </p>
            <Link
              href="/#collection"
              className="mt-7 inline-flex rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition hover:bg-white/90"
            >
              Explore the collection
            </Link>
          </section>
        ) : (
          <div className="mt-8 grid min-w-0 grid-cols-1 gap-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
            <section className="divide-y divide-white/20 border-y border-white/20">
              {items.map((item) => (
                <ScrollReveal key={item.variantId} y={30}>
                <article
                  key={item.variantId}
                  className="flex min-w-0 flex-col gap-3 py-5 sm:flex-row sm:gap-6"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative aspect-[4/3] max-h-56 w-full shrink-0 overflow-hidden rounded-xl bg-white/10 sm:aspect-[4/5] sm:max-h-none sm:w-32"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="128px"
                      />
                    ) : (
                      <ShoppingBag className="m-auto h-full text-white" />
                    )}
                  </Link>

                  <div className="flex min-w-0 w-full flex-1 flex-col justify-between gap-4 rounded-2xl border border-white/20 bg-black/20 p-4 shadow-sm backdrop-blur-sm sm:p-5 md:flex-row md:items-center">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-medium text-white hover:text-white/70"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-white/75">Size: {item.size}</p>
                      <p className="mt-1 text-sm text-white">
                        {currency.format(item.price)}
                      </p>
                      <p className="mt-1 text-xs text-white/70">
                        {item.stock} available
                      </p>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
                      <div className="inline-flex items-center rounded-full border border-white/40">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.name}`}
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            setQuantity(item.variantId, item.quantity - 1)
                          }
                          className="p-2.5 text-white disabled:opacity-30"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="min-w-8 text-center text-sm tabular-nums text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          disabled={item.quantity >= item.stock}
                          onClick={() =>
                            setQuantity(item.variantId, item.quantity + 1)
                          }
                          className="p-2.5 text-white disabled:opacity-30"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <span className="min-w-0 flex-1 text-right text-sm font-medium tabular-nums text-white sm:flex-none sm:w-20">
                        {currency.format(item.price * item.quantity)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full p-2 text-white transition hover:bg-white/10 hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
                </ScrollReveal>
              ))}
            </section>

            <ScrollReveal y={38}>
            <aside className="h-fit min-w-0 rounded-2xl border border-white/20 bg-black/40 p-5 shadow-sm backdrop-blur-sm sm:p-6">
              <h2 className="text-lg font-medium text-white">Order summary</h2>

              <div className="mt-6 flex justify-between text-sm text-white">
                <span>Subtotal</span>
                <span>{currency.format(subtotal)}</span>
              </div>

              <div className="mt-3 flex justify-between text-sm text-white">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="mt-5 border-t border-white/20 pt-5">
                <div className="flex justify-between font-semibold text-white">
                  <span>Estimated total</span>
                  <span>{currency.format(subtotal)}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-white/70">
                  Shipping and any applicable taxes will be confirmed before the
                  order is placed.
                </p>
              </div>

              <Link
                href="/checkout"
                className="mt-7 flex w-full items-center justify-center rounded-full bg-white px-6 py-3.5 text-sm font-medium text-black transition hover:bg-white/90"
              >
                Continue to checkout
              </Link>
            </aside>
            </ScrollReveal>
          </div>
        )}
      </div>
    </main>
  );
}