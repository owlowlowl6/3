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
    <main className="relative min-h-screen w-full bg-transparent text-foreground">
      <div className="pointer-events-none absolute left-0 right-0 top-7 z-20 px-4 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/"
            className="pointer-events-auto inline-flex items-center rounded-full border border-white/50 bg-[#171714]/30 px-4 py-2 text-sm font-medium text-white shadow-sm backdrop-blur-md transition hover:border-white/75 hover:bg-[#171714]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          >
            Back to store
          </Link>
        </div>
      </div>
      <div className="w-full">
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Back to store
          </Link>
        </div>
        {children}
      </div>
    </main>
  );
}
