import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { getCustomerOrders } from "@/features/orders/api/customer-orders.server";
import pageBackground from "@/features/storefront/assets/bg.jpg";
import ScrollReveal from "@/features/storefront/components/ScrollReveal";

export const metadata: Metadata = { title: "My orders | ShZ" };

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);

const statusClass: Record<string, string> = {
  pending: "bg-amber-400/20 text-amber-200 border border-amber-400/30",
  confirmed: "bg-sky-400/20 text-sky-200 border border-sky-400/30",
  processing: "bg-indigo-400/20 text-indigo-200 border border-indigo-400/30",
  shipped: "bg-violet-400/20 text-violet-200 border border-violet-400/30",
  delivered: "bg-emerald-400/20 text-emerald-200 border border-emerald-400/30",
  cancelled: "bg-rose-400/20 text-rose-200 border border-rose-400/30",
  refunded: "bg-white/10 text-white/80 border border-white/20",
};

export default async function CustomerOrdersPage() {
  const orders = await getCustomerOrders();

  return (
    <section
      className="relative isolate min-h-screen w-full min-w-0 overflow-x-clip space-y-6 px-3 pb-10 pt-24 sm:px-8"
      style={{
        backgroundImage: `url(${pageBackground.src})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6">
        <div>
          <h1 className="mt-1 h-fit rounded-2xl border border-white/20 bg-black/30 p-3 text-center text-2xl font-semibold text-white shadow-sm backdrop-blur-sm">
            My orders
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/30 bg-black/30 px-6 py-16 text-center shadow-sm backdrop-blur-sm">
            <Package className="mx-auto text-white/70" size={32} />
            <h2 className="mt-4 text-lg font-semibold text-white">
              No orders yet
            </h2>
            <p className="mt-2 text-sm text-white/70">
              Your orders will appear here after checkout.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90"
            >
              Explore the collection
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <ScrollReveal key={order.id} y={34}>
              <article
                key={order.id}
                className="min-w-0 rounded-2xl border border-white/20 bg-black/60 p-4 text-white shadow-sm backdrop-blur-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-white/60">
                      Order #{order.order_number}
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: "long",
                      }).format(new Date(order.created_at))}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                      statusClass[order.status] ??
                      "border border-white/20 bg-white/10 text-white"
                    }`}
                  >
                    {order.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-4">
                  <div className="space-y-1">
                    <p className="text-sm text-white/70">
                      {order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      )}{" "}
                      items · Payment:{" "}
                      <span className="capitalize">{order.payment_status}</span>
                    </p>
                    <p className="text-lg font-semibold text-white">
                      {money(order.total, order.currency)}
                    </p>
                  </div>
                  <Link
                    href={`/account/orders/${order.order_number}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-white/70"
                  >
                    View details <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}