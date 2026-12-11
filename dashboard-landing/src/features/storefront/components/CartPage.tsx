"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartProvider";
import pageBackground from "../assets/bg.jpg";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export default function CartPage() {
  const { items, subtotal, isHydrated, setQuantity, removeItem } = useCart();

  if (!isHydrated) {
    return <p className="py-24 text-center text-sm text-neutral-500">Loading your cart…</p>;
  }

  return (
    <main className="min-h-screen px-5 py-10 text-[#191916] sm:px-8 sm:py-16" style={{ backgroundImage: `linear-gradient(rgba(247,245,241,.84), rgba(247,245,241,.92)), url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm text-neutral-500 transition hover:text-neutral-900">← Continue shopping</Link>
        <div className="mt-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-neutral-500">Your selection</p>
            <h1 className="mt-2 text-4xl font-medium tracking-tight">Shopping cart</h1>
          </div>
          <p className="text-sm text-neutral-500">{items.length} {items.length === 1 ? "product" : "products"}</p>
        </div>

        {items.length === 0 ? (
          <section className="mt-10 rounded-3xl border border-dashed border-neutral-300 px-6 py-20 text-center">
            <ShoppingBag size={34} className="mx-auto text-neutral-400" />
            <h2 className="mt-5 text-xl font-medium">Your cart is empty</h2>
            <p className="mt-2 text-sm text-neutral-500">Find something considered for your everyday.</p>
            <Link href="/#collection" className="mt-7 inline-flex rounded-full bg-[#191916] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700">Explore the collection</Link>
          </section>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
            <section className="divide-y divide-neutral-200 border-y border-neutral-200">
              {items.map((item) => (
                <article key={item.productId} className="flex gap-4 py-5 sm:gap-6">
                  <Link href={`/products/${item.slug}`} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-[#e8e5df] sm:w-32">
                    {item.imageUrl ? <Image src={item.imageUrl} alt={item.name} fill unoptimized className="object-cover" sizes="128px" /> : <ShoppingBag className="m-auto h-full text-neutral-400" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <Link href={`/products/${item.slug}`} className="font-medium hover:text-neutral-500">{item.name}</Link>
                      <p className="mt-1 text-sm text-neutral-500">{currency.format(item.price)}</p>
                      <p className="mt-1 text-xs text-neutral-400">{item.stock} available</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="inline-flex items-center rounded-full border border-neutral-300">
                        <button type="button" aria-label={`Decrease quantity of ${item.name}`} disabled={item.quantity <= 1} onClick={() => setQuantity(item.productId, item.quantity - 1)} className="p-2.5 disabled:opacity-30"><Minus size={14} /></button>
                        <span className="min-w-8 text-center text-sm tabular-nums">{item.quantity}</span>
                        <button type="button" aria-label={`Increase quantity of ${item.name}`} disabled={item.quantity >= item.stock} onClick={() => setQuantity(item.productId, item.quantity + 1)} className="p-2.5 disabled:opacity-30"><Plus size={14} /></button>
                      </div>
                      <span className="w-20 text-right text-sm font-medium tabular-nums">{currency.format(item.price * item.quantity)}</span>
                      <button type="button" onClick={() => removeItem(item.productId)} aria-label={`Remove ${item.name}`} className="rounded-full p-2 text-neutral-400 transition hover:bg-neutral-200 hover:text-red-600"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-lg font-medium">Order summary</h2>
              <div className="mt-6 flex justify-between text-sm text-neutral-500"><span>Subtotal</span><span>{currency.format(subtotal)}</span></div>
              <div className="mt-3 flex justify-between text-sm text-neutral-500"><span>Shipping</span><span>Calculated at checkout</span></div>
              <div className="mt-5 border-t border-neutral-200 pt-5">
                <div className="flex justify-between font-semibold"><span>Estimated total</span><span>{currency.format(subtotal)}</span></div>
                <p className="mt-2 text-xs leading-5 text-neutral-500">Shipping and any applicable taxes will be confirmed before the order is placed.</p>
              </div>
              <Link href="/checkout" className="mt-7 flex w-full items-center justify-center rounded-full bg-[#191916] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-neutral-700">Continue to checkout</Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
