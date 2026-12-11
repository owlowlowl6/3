"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "../context/CartProvider";

const addressSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(40),
  address_line1: z.string().trim().min(5).max(240),
  address_line2: z.string().trim().max(240),
  city: z.string().trim().min(2).max(100),
  postal_code: z.string().trim().min(2).max(24),
  country: z.string().trim().min(2).max(80),
});

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type FormState = z.infer<typeof addressSchema>;

const fields: { name: keyof FormState; label: string; required: boolean; wide?: boolean; autoComplete: string }[] = [
  { name: "full_name", label: "Full name", required: true, wide: true, autoComplete: "name" },
  { name: "phone", label: "Phone", required: true, autoComplete: "tel" },
  { name: "address_line1", label: "Address line 1", required: true, wide: true, autoComplete: "address-line1" },
  { name: "address_line2", label: "Address line 2 (optional)", required: false, wide: true, autoComplete: "address-line2" },
  { name: "city", label: "City", required: true, autoComplete: "address-level2" },
  { name: "postal_code", label: "Postal code", required: true, autoComplete: "postal-code" },
  { name: "country", label: "Country", required: true, wide: true, autoComplete: "country-name" },
];

export default function CheckoutForm({ initialName, initialEmail }: { initialName: string; initialEmail: string }) {
  const router = useRouter();
  const { items, subtotal, isHydrated, clearCart } = useCart();
  const [values, setValues] = useState<FormState>({
    full_name: initialName,
    phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    postal_code: "",
    country: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (name: keyof FormState, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const parsed = addressSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your shipping details.");
      return;
    }
    if (!items.length) {
      setError("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error: checkoutError } = await supabase.schema("ecommerce").rpc("create_customer_order", {
        p_items: items.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
        p_shipping_address: parsed.data,
      });

      if (checkoutError) throw checkoutError;
      const result = data as { order_number?: number; order_id?: string } | null;
      if (!result?.order_number) throw new Error("The order was created but its confirmation number could not be read.");

      clearCart();
      router.replace(`/checkout/success?order=${result.order_number}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't place your order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) return <p className="py-24 text-center text-sm text-neutral-500">Loading checkout…</p>;

  if (!items.length) {
    return (
      <div className="mt-10 rounded-3xl border border-white/25 bg-black/35 px-6 py-16 text-center text-white shadow-sm backdrop-blur-lg">
        <h2 className="text-xl font-medium text-white">Your cart is empty</h2>
        <a href="/#collection" className="mt-5 inline-flex rounded-full bg-[#191916] px-6 py-3 text-sm text-white">Explore the collection</a>
      </div>
    );
  }

  return (
    <div className="mt-7 grid min-w-0 grid-cols-1 gap-5 sm:mt-9 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={submit} className="min-w-0 rounded-2xl border border-white/25 bg-black/35 p-4 text-white shadow-lg shadow-black/10 backdrop-blur-lg sm:p-8">
        <h2 className="text-xl font-medium text-white">Shipping details</h2>
        <p className="mt-2 text-sm text-white/75">Where should we send your order?</p>
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.name} className={field.wide ? "sm:col-span-2" : ""}>
              <span className="mb-2 block text-sm font-medium text-white">{field.label}{field.required && <span className="text-red-600"> *</span>}</span>
              <input
                name={field.name}
                value={values[field.name]}
                onChange={(event) => updateField(field.name, event.target.value)}
                required={field.required}
                maxLength={field.name === "address_line1" || field.name === "address_line2" ? 240 : field.name === "full_name" ? 120 : 100}
                autoComplete={field.autoComplete}
                className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900"
              />
            </label>
          ))}
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={isSubmitting || !items.length} className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-[#191916] px-7 py-4 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50">
          {isSubmitting ? "Placing order…" : "Place order"}
        </button>
        <p className="mt-3 text-center text-xs leading-5 text-white/75">No payment will be collected in this demo checkout. Your order will be created as unpaid.</p>
      </form>

      <aside className="h-fit min-w-0 rounded-2xl border border-white/25 bg-black/35 p-4 text-white shadow-lg shadow-black/10 backdrop-blur-lg sm:p-6">
        <h2 className="text-lg font-medium text-white">Order summary</h2>
        <div className="mt-5 space-y-4">
          {items.map((item) => (
            <div key={item.variantId} className="flex min-w-0 flex-wrap justify-between gap-2 text-sm">
              <span className="min-w-0 flex-1 text-white/85">{item.name} <span className="text-white/60">· {item.size} · × {item.quantity}</span></span>
              <span className="shrink-0 tabular-nums">{currency.format(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 border-t border-white/20 pt-5">
          <div className="flex justify-between font-semibold"><span>Subtotal</span><span>{currency.format(subtotal)}</span></div>
          <p className="mt-2 text-xs leading-5 text-white/65">Final prices and stock are verified securely when you place the order.</p>
        </div>
        <p className="mt-5 break-all text-xs text-white/65">Signed in as {initialEmail}</p>
      </aside>
    </div>
  );
}
