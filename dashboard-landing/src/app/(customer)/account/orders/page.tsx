import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { getCustomerOrders } from "@/features/orders/api/customer-orders.server";
import pageBackground from "@/features/storefront/assets/bg.jpg";

export const metadata: Metadata = { title: "My orders | ShZ" };

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);

const statusClass: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
  refunded: "bg-gray-100 text-gray-700",
};

export default async function CustomerOrdersPage() {
  const orders = await getCustomerOrders();
  return (
    <section className="relative isolate min-h-screen w-full space-y-6 px-4 pb-10 pt-24 sm:px-8" style={{ backgroundImage: `url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="mx-auto w-full max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-medium text-brand-600">Your account</p>
        <h1 className="mt-1 text-3xl font-semibold">My orders</h1>
        <p className="mt-2 text-sm text-muted-foreground">Review your purchases and follow their progress.</p>
      </div>
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <Package className="mx-auto text-muted-foreground" size={32} />
          <h2 className="mt-4 text-lg font-semibold">No orders yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Your orders will appear here after checkout.</p>
          <Link href="/" className="mt-5 inline-flex rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background">Explore the collection</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-border bg-white/90 p-5 text-[#191916] shadow-sm backdrop-blur-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Order #{order.order_number}</p>
                  <p className="mt-1 text-sm font-medium">{new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(order.created_at))}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusClass[order.status] ?? "bg-muted text-foreground"}`}>{order.status.replaceAll("_", " ")}</span>
              </div>
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} items · Payment: <span className="capitalize">{order.payment_status}</span></p>
                  <p className="text-lg font-semibold">{money(order.total, order.currency)}</p>
                </div>
                <Link href={`/account/orders/${order.order_number}`} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700">View details <ArrowRight size={15} /></Link>
              </div>
            </article>
          ))}
        </div>
      )}
      </div>
    </section>
  );
}
