import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CheckoutForm from "@/features/storefront/components/CheckoutForm";
import pageBackground from "@/features/storefront/assets/bg.jpg";

export const metadata: Metadata = {
  title: "Checkout | ShZ",
  description: "Complete your ShZ order.",
};

export default async function CheckoutPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/signin?next=%2Fcheckout");

  const { data: profile } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("full_name, email")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen px-5 py-10 text-[#191916] sm:px-8 sm:py-16" style={{ backgroundImage: `linear-gradient(rgba(247,245,241,.84), rgba(247,245,241,.92)), url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="mx-auto max-w-6xl">
        <Link href="/cart" className="text-sm text-neutral-500 transition hover:text-neutral-900">← Back to cart</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-500">Almost yours</p>
        <h1 className="mt-2 text-4xl font-medium tracking-tight">Checkout</h1>
        <CheckoutForm initialName={profile?.full_name ?? user.user_metadata?.full_name ?? ""} initialEmail={profile?.email ?? user.email ?? ""} />
      </div>
    </main>
  );
}
