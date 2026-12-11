import type { Metadata } from "next";
import { redirect } from "next/navigation";

import AccessControlPage from "@/features/access-control/components/AccessControlPage";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Access Control",
  description: "Manage ecommerce admin permissions",
};

export default async function AdminAccessPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/signin");

  const { data: admin, error } = await supabase
    .from("admins")
    .select("role, isverified")
    .eq("id", user.id)
    .maybeSingle();

  if (
    error ||
    !admin ||
    admin.isverified === false ||
    admin.role.toLowerCase() !== "super_admin"
  ) {
    redirect("/admin");
  }

  return <AccessControlPage />;
}
