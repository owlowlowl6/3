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
    <main className="min-h-[100svh] w-full min-w-0 overflow-x-clip px-3 py-8 text-[#191916] sm:px-8 sm:py-16" style={{ backgroundImage: `url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <Link href="/cart" className="inline-flex items-center rounded-full border border-white/30 bg-black/30 px-5 py-3 text-sm font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-white/15">← Back to cart</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-[0.25em] text-white/90">Almost yours</p>
        <h1 className="mt-3 inline-flex rounded-2xl border border-white/30 bg-black/35 px-5 py-3 text-3xl font-semibold tracking-tight text-white shadow-sm backdrop-blur-lg sm:text-4xl">Checkout</h1>
        <CheckoutForm initialName={profile?.full_name ?? user.user_metadata?.full_name ?? ""} initialEmail={profile?.email ?? user.email ?? ""} />
      </div>
    </main>
  );
}
