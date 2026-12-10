import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin");
  }

  const { data: customerProfile, error: customerError } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (customerError || !customerProfile) {
    const { data: admin } = await supabase
      .from("admins")
      .select("role, isverified")
      .eq("id", user.id)
      .maybeSingle();

    const role = admin?.role?.toLowerCase();
    if (
      admin &&
      admin.isverified !== false &&
      (role === "super_admin" || role === "admin")
    ) {
      redirect("/admin");
    }

    redirect("/");
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <nav
          aria-label="Customer navigation"
          className="mb-8 flex items-center justify-between border-b border-border pb-4"
        >
          <span className="text-sm font-semibold">Customer account</span>
          <Link
            href="/tickets"
            className="rounded-lg px-3 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-muted hover:text-brand-700"
          >
            My tickets
          </Link>
        </nav>
        {children}
      </div>
    </main>
  );
}
