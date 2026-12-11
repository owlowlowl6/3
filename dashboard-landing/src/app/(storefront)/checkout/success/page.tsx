import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, PackageCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Order confirmed | ShZ",
  description: "Your ShZ order has been created.",
};

type Props = { searchParams: Promise<{ order?: string }> };

export default async function CheckoutSuccessPage({ searchParams }: Props) {
  const { order } = await searchParams;
  const orderNumber = order && /^\d+$/.test(order) ? order : null;

  return (
    <main className="flex min-h-screen w-full items-center justify-center overflow-x-clip bg-[#f7f5f1] px-3 py-10 text-[#191916] sm:px-5 sm:py-16">
      <section className="w-full min-w-0 max-w-xl rounded-3xl bg-white px-5 py-9 text-center shadow-sm sm:px-12 sm:py-12">
        <CheckCircle2 size={48} className="mx-auto text-emerald-600" strokeWidth={1.5} />
        <p className="mt-7 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-500">Thank you</p>
        <h1 className="mt-3 break-words text-2xl font-medium tracking-tight sm:text-3xl">Your order is placed</h1>
        {orderNumber && <p className="mt-4 text-sm text-neutral-500">Order number <span className="font-semibold text-neutral-900">#{orderNumber}</span></p>}
        <p className="mx-auto mt-5 max-w-sm text-sm leading-6 text-neutral-500">Your order has been received. Payment is currently marked as unpaid because online payment is not enabled yet.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#191916] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700"><PackageCheck size={16} /> Continue shopping</Link>
          <Link href="/tickets" className="inline-flex items-center justify-center rounded-full border border-neutral-300 px-6 py-3 text-sm font-medium hover:border-neutral-900">My account</Link>
        </div>
      </section>
    </main>
  );
}
