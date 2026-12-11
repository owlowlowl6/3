import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { getCustomerOrder } from "@/features/orders/api/customer-orders.server";
import CancelCustomerOrderButton from "@/features/orders/components/CancelCustomerOrderButton";
import pageBackground from "@/features/storefront/assets/bg.jpg";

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
      className="relative isolate min-h-screen w-full space-y-6 px-4 pb-10 pt-24 sm:px-8"
      style={{
        backgroundImage: `url(${pageBackground.src})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-2 text-lg font-bold text-white hover:text-foreground "
        >
          <ArrowLeft size={15} /> Back to my orders
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/35 bg-white/10 p-5 shadow-sm backdrop-blur-md">
          <div>
            <p className="text-white">Order #{order.order_number}</p>
            <h1 className="mt-1 text-3xl font-semibold text-white">
              Order details
            </h1>
            <p className="mt-2 text-sm text-white/85">
              Placed{" "}
              {new Intl.DateTimeFormat(undefined, {
                dateStyle: "long",
                timeStyle: "short",
              }).format(new Date(order.created_at))}
            </p>
          </div>

          <span className="rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-sm font-medium capitalize text-white backdrop-blur-sm">
            {order.status.replaceAll("_", " ")}
          </span>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PackageCheck size={18} />
            <h2 className="font-semibold">Order progress</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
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
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index <= currentStep ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={
                      index <= currentStep
                        ? "font-semibold text-foreground"
                        : "text-muted-foreground"
                    }
                  >
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-semibold">Items</h2>
          <div className="mt-4 divide-y divide-border">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-medium">{item.product_name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.sku ? `SKU: ${item.sku} · ` : ""}Qty {item.quantity} ·{" "}
                    {money(item.unit_price, order.currency)} each
                  </p>
                </div>
                <p className="font-medium">
                  {money(item.line_total, order.currency)}
                </p>
              </div>
            ))}
          </div>
          <dl className="ml-auto mt-5 max-w-sm space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{money(order.subtotal, order.currency)}</dd>
            </div>
            {order.discount_total > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Discount</dt>
                <dd>-{money(order.discount_total, order.currency)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd>{money(order.shipping_total, order.currency)}</dd>
            </div>
            {order.tax_total > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Tax</dt>
                <dd>{money(order.tax_total, order.currency)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{money(order.total, order.currency)}</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className="font-semibold">Payment</h2>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">
              {order.payment_status}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Payment status for this order.
          </p>
        </div>

        {(order.status === "pending" || order.status === "confirmed") &&
        order.payment_status === "unpaid" ? (
          <div className="rounded-2xl border border-red-200 bg-card p-5 sm:p-6 dark:border-red-950">
            <h2 className="font-semibold">Need to cancel?</h2>
            <p className="mt-2 mb-4 text-sm text-muted-foreground">
              You can cancel this order while it is awaiting confirmation or
              processing has not started. Reserved stock will be returned
              automatically.
            </p>
            <CancelCustomerOrderButton orderNumber={order.order_number} />
          </div>
        ) : (order.status === "pending" || order.status === "confirmed") &&
          order.payment_status !== "unpaid" ? (
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="font-semibold">Need help with this order?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              This order has been paid. Please contact support to discuss
              cancellation and any applicable refund.
            </p>
            <Link
              href="/tickets"
              className="mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Contact support
            </Link>
          </div>
        ) : null}
        {order.shipping_address && (
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="font-semibold">Shipping address</h2>
            <div className="mt-3 text-sm leading-6 text-muted-foreground">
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
        )}
      </div>
    </section>
  );
}
