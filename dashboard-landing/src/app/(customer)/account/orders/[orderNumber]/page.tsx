import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { getCustomerOrder } from "@/features/orders/api/customer-orders.server";
import CancelCustomerOrderButton from "@/features/orders/components/CancelCustomerOrderButton";
import pageBackground from "@/features/storefront/assets/bg.jpg";
import ScrollReveal from "@/features/storefront/components/ScrollReveal";

type Props = { params: Promise<{ orderNumber: string }> };

export const metadata: Metadata = { title: "Order details | ShZ" };

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);

const statusSteps = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

const statusDescriptions: Record<string, string> = {
  pending: "Your order has been received.",
  confirmed: "Your order has been confirmed.",
  processing: "Your order is being prepared.",
  shipped: "Your order is on its way.",
  delivered: "Your order has been delivered.",
  cancelled: "This order was cancelled.",
  refunded: "This order has been refunded.",
};

export default async function CustomerOrderDetailsPage({ params }: Props) {
  const { orderNumber: rawOrderNumber } = await params;
  if (!/^\d+$/.test(rawOrderNumber)) notFound();

  const order = await getCustomerOrder(Number(rawOrderNumber));
  if (!order) notFound();

  const currentStep = statusSteps.indexOf(order.status);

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
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-2 text-lg font-bold text-white transition hover:text-white/70 rounded-2xl border border-white/20 bg-black/30 p-2 shadow-sm backdrop-blur-sm"
        >
          <ArrowLeft size={15} /> Back to my orders
        </Link>

        {/* Header card */}
        <ScrollReveal y={28}>
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/20 bg-black/50 p-4 shadow-sm backdrop-blur-sm sm:gap-4 sm:p-5">
          <div>
            <p className="text-white/70">Order #{order.order_number}</p>
            <h1 className="mt-1 break-words text-2xl font-semibold text-white sm:text-3xl">
              Order details
            </h1>
            <p className="mt-2 text-sm text-white/80">
              Placed{" "}
              {new Intl.DateTimeFormat(undefined, {
                dateStyle: "long",
                timeStyle: "short",
              }).format(new Date(order.created_at))}
            </p>
          </div>

          <span className="rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-sm font-medium capitalize text-white backdrop-blur-sm">
            {order.status.replaceAll("_", " ")}
          </span>
        </div>
        </ScrollReveal>

        {/* Order progress */}
        <ScrollReveal y={32} delay={0.06}>
        <div className="min-w-0 rounded-2xl border border-white/20 bg-black/50 p-4 text-white shadow-sm backdrop-blur-sm sm:p-6">
          <div className="flex items-center gap-2">
            <PackageCheck size={18} className="text-white" />
            <h2 className="font-semibold text-white">Order progress</h2>
          </div>
          <p className="mt-2 text-sm text-white/70">
            {statusDescriptions[order.status] ??
              "Your order status has been updated."}
          </p>

          {currentStep >= 0 ? (
            <ol className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
              {statusSteps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-center gap-2 text-xs capitalize"
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      index <= currentStep
                        ? "bg-white text-black"
                        : "bg-white/15 text-white/50"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={
                      index <= currentStep
                        ? "font-semibold text-white"
                        : "text-white/50"
                    }
                  >
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
        </ScrollReveal>

        {/* Items */}
        <ScrollReveal y={34} delay={0.08}>
        <div className="rounded-2xl border border-white/20 bg-black/50 p-5 text-white shadow-sm backdrop-blur-sm sm:p-6">
          <h2 className="font-semibold text-white">Items</h2>
          <div className="mt-4 divide-y divide-white/15">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-medium text-white">{item.product_name}</p>
                  <p className="mt-1 text-xs text-white/60">
                    {item.product_size ? `Size: ${item.product_size} · ` : ""}
                    {item.sku ? `SKU: ${item.sku} · ` : ""}
                    Qty {item.quantity} ·{" "}
                    {money(item.unit_price, order.currency)} each
                  </p>
                </div>
                <p className="font-medium text-white">
                  {money(item.line_total, order.currency)}
                </p>
              </div>
            ))}
          </div>

          <dl className="ml-auto mt-5 w-full max-w-sm space-y-2 border-t border-white/15 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-white/60">Subtotal</dt>
              <dd className="text-white">
                {money(order.subtotal, order.currency)}
              </dd>
            </div>

            {order.discount_total > 0 && (
              <div className="flex justify-between">
                <dt className="text-white/60">Discount</dt>
                <dd className="text-white">
                  -{money(order.discount_total, order.currency)}
                </dd>
              </div>
            )}

            <div className="flex justify-between">
              <dt className="text-white/60">Shipping</dt>
              <dd className="text-white">
                {money(order.shipping_total, order.currency)}
              </dd>
            </div>

            {order.tax_total > 0 && (
              <div className="flex justify-between">
                <dt className="text-white/60">Tax</dt>
                <dd className="text-white">
                  {money(order.tax_total, order.currency)}
                </dd>
              </div>
            )}

            <div className="flex justify-between border-t border-white/15 pt-3 text-base font-semibold">
              <dt className="text-white">Total</dt>
              <dd className="text-white">
                {money(order.total, order.currency)}
              </dd>
            </div>
          </dl>
        </div>
        </ScrollReveal>

        {/* Payment */}
        <ScrollReveal y={30} delay={0.08}>
        <div className="rounded-2xl border border-white/20 bg-black/50 p-5 text-white shadow-sm backdrop-blur-sm sm:p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className="font-semibold text-white">Payment</h2>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium capitalize text-white">
              {order.payment_status}
            </span>
          </div>
          <p className="mt-2 text-sm text-white/70">
            Payment status for this order.
          </p>
        </div>
        </ScrollReveal>

        {/* Cancel / Support */}
        {(order.status === "pending" || order.status === "confirmed") &&
        order.payment_status === "unpaid" ? (
          <ScrollReveal y={30}>
          <div className="rounded-2xl border border-red-400/30 bg-black/50 p-5 text-white shadow-sm backdrop-blur-sm sm:p-6">
            <h2 className="font-semibold text-white">Need to cancel?</h2>
            <p className="mt-2 mb-4 text-sm text-white/70">
              You can cancel this order while it is awaiting confirmation or
              processing has not started. Reserved stock will be returned
              automatically.
            </p>
            <CancelCustomerOrderButton orderNumber={order.order_number} />
          </div>
          </ScrollReveal>
        ) : (order.status === "pending" || order.status === "confirmed") &&
          order.payment_status !== "unpaid" ? (
          <ScrollReveal y={30}>
          <div className="rounded-2xl border border-white/20 bg-black/50 p-5 text-white shadow-sm backdrop-blur-sm sm:p-6">
            <h2 className="font-semibold text-white">
              Need help with this order?
            </h2>
            <p className="mt-2 text-sm text-white/70">
              This order has been paid. Please contact support to discuss
              cancellation and any applicable refund.
            </p>
            <Link
              href="/tickets"
              className="mt-4 inline-flex rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Contact support
            </Link>
          </div>
          </ScrollReveal>
        ) : null}

        {/* Shipping address */}
        {order.shipping_address && (
          <ScrollReveal y={30}>
          <div className="rounded-2xl border border-white/20 bg-black/50 p-5 text-white shadow-sm backdrop-blur-sm sm:p-6">
            <h2 className="font-semibold text-white">Shipping address</h2>
            <div className="mt-3 text-sm leading-6 text-white/70">
              {[
                "full_name",
                "phone",
                "address_line1",
                "address_line2",
                "city",
                "postal_code",
                "country",
              ].map((key) =>
                order.shipping_address?.[key] ? (
                  <p key={key}>{String(order.shipping_address[key])}</p>
                ) : null,
              )}
            </div>
          </div>
          </ScrollReveal>
        )}
      </div>
    </section>
  );
}