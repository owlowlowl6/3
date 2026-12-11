"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw, Search } from "lucide-react";
import { updateEcommerceOrder } from "../api/ecommerce-orders.service";
import type {
  EcommerceOrder,
  EcommerceOrderStatus,
  EcommercePaymentStatus,
} from "../types/ecommerce-order.type";

type Props = {
  initialOrders: EcommerceOrder[];
  canManage: boolean;
};

const orderStatuses: EcommerceOrderStatus[] = [
  "pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded",
];
const paymentStatuses: EcommercePaymentStatus[] = [
  "unpaid", "pending", "paid", "failed", "refunded",
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
};

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  confirmed: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  processing: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  shipped: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  delivered: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  refunded: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  unpaid: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  paid: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  failed: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
};

const inputClass = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function addressLines(address: Record<string, unknown> | null) {
  if (!address) return [];
  return Object.entries(address)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    .map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`);
}

export default function EcommerceOrdersManagement({ initialOrders, canManage }: Props) {
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const matchesQuery = !query || [
        String(order.order_number),
        order.customer.full_name,
        order.customer.email,
        order.items.map((item) => item.product_name).join(" "),
      ].join(" ").toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [orders, search, statusFilter]);

  const updateOrder = async (
    order: EcommerceOrder,
    changes: { status?: EcommerceOrderStatus; payment_status?: EcommercePaymentStatus },
  ) => {
    if (!canManage) return;
    setSavingId(order.id);
    setError("");
    setNotice("");
    try {
      await updateEcommerceOrder(order.id, changes);
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...changes } : item));
      setNotice(`Order #${order.order_number} updated.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this order.");
    } finally {
      setSavingId(null);
    }
  };

  const totalRevenue = orders
    .filter((order) => order.payment_status === "paid")
    .reduce((sum, order) => sum + order.total, 0);
  const pendingCount = orders.filter((order) => order.status === "pending").length;
  const fulfilledCount = orders.filter((order) => order.status === "delivered").length;

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Store management</p>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">Orders</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Review customer purchases, payment and fulfillment status.</p>
        </div>
        <span className="inline-flex items-center gap-2 text-sm text-gray-500"><RefreshCw size={15}/>{orders.length} recent orders</span>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><p className="text-sm text-gray-500">Orders</p><p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{orders.length}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><p className="text-sm text-gray-500">Pending</p><p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{pendingCount}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 bg-white p-5 dark:bg-gray-900"><p className="text-sm text-gray-500">Paid revenue · recent orders</p><p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{money(totalRevenue, orders[0]?.currency ?? "USD")}</p><p className="mt-1 text-xs text-gray-500">{fulfilledCount} delivered</p></div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order, customer or product…" className={`${inputClass} w-full pl-9`} />
        </label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={inputClass} aria-label="Filter by order status">
          <option value="all">All statuses</option>
          {orderStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center"><p className="font-medium text-gray-800 dark:text-white">No orders found</p><p className="mt-1 text-sm text-gray-500">Orders will appear here when customers place them.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/70">
                <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="align-top">
                    <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">#{order.order_number}</td>
                    <td className="px-5 py-4"><p className="font-medium text-gray-800 dark:text-gray-100">{order.customer.full_name}</p><p className="mt-0.5 text-xs text-gray-500">{order.customer.email}</p></td>
                    <td className="px-5 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">{new Date(order.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">{money(order.total, order.currency)}</td>
                    <td className="px-5 py-4">
                      {canManage ? <select aria-label={`Payment status for order ${order.order_number}`} disabled={savingId === order.id} value={order.payment_status} onChange={(event) => void updateOrder(order, { payment_status: event.target.value as EcommercePaymentStatus })} className={inputClass}>{paymentStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select> : <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[order.payment_status]}`}>{statusLabels[order.payment_status]}</span>}
                    </td>
                    <td className="px-5 py-4">
                      {canManage ? <select aria-label={`Order status for order ${order.order_number}`} disabled={savingId === order.id} value={order.status} onChange={(event) => void updateOrder(order, { status: event.target.value as EcommerceOrderStatus })} className={inputClass}>{orderStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select> : <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[order.status]}`}>{statusLabels[order.status]}</span>}
                    </td>
                    <td className="px-5 py-4"><button type="button" onClick={() => setExpandedId(expandedId === order.id ? null : order.id)} aria-expanded={expandedId === order.id} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">{expandedId === order.id ? <>Hide <ChevronUp size={14}/></> : <>View <ChevronDown size={14}/></>}</button></td>
                  </tr>
                ))}
                {filteredOrders.map((order) => expandedId === order.id ? (
                  <tr key={`${order.id}-details`} className="bg-gray-50/70 dark:bg-gray-800/30">
                    <td colSpan={7} className="px-5 py-5">
                      <div className="grid gap-6 lg:grid-cols-2">
                        <div>
                          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Customer & shipping</h3>
                          <p className="text-sm text-gray-800 dark:text-gray-200">{order.customer.full_name}</p>
                          <p className="text-sm text-gray-500">{order.customer.email}</p>
                          {order.customer.phone && <p className="text-sm text-gray-500">{order.customer.phone}</p>}
                          <div className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-300">{addressLines(order.shipping_address).length ? addressLines(order.shipping_address).map((line) => <p key={line}>{line}</p>) : <p>No shipping address saved.</p>}</div>
                        </div>
                        <div>
                          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Items ({order.items.length})</h3>
                          {order.items.length ? <div className="space-y-3">{order.items.map((item) => <div key={item.id} className="flex justify-between gap-4 text-sm"><div><p className="font-medium text-gray-800 dark:text-gray-100">{item.product_name}</p><p className="text-xs text-gray-500">{item.product_size ? `Size ${item.product_size} · ` : ""}{item.sku || "No SKU"} · Qty {item.quantity} · {money(item.unit_price, order.currency)} each</p></div><p className="font-medium text-gray-900 dark:text-white">{money(item.line_total, order.currency)}</p></div>)}</div> : <p className="text-sm text-gray-500">No items recorded.</p>}
                          <div className="mt-4 space-y-1 border-t border-gray-200 pt-3 text-sm dark:border-gray-700">
                            <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{money(order.subtotal, order.currency)}</span></div>
                            <div className="flex justify-between text-gray-500"><span>Discount</span><span>−{money(order.discount_total, order.currency)}</span></div>
                            <div className="flex justify-between text-gray-500"><span>Shipping</span><span>{money(order.shipping_total, order.currency)}</span></div>
                            <div className="flex justify-between text-gray-500"><span>Tax</span><span>{money(order.tax_total, order.currency)}</span></div>
                            <div className="flex justify-between pt-2 font-semibold text-gray-900 dark:text-white"><span>Total</span><span>{money(order.total, order.currency)}</span></div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : null)}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-400">Showing up to the 100 most recent orders.</p>
    </section>
  );
}
