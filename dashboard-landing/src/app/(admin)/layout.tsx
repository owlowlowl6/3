import React from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import AdminLayoutClient from "../../layout/AdminLayoutClient";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin");
  }

  const { data: admin, error } = await supabase
    .from("admins")
    .select("role, isverified")
    .eq("id", user.id)
    .maybeSingle();

  const role = admin?.role?.toLowerCase();
  const hasAdminAccess =
    !error &&
    admin !== null &&
    admin.isverified !== false &&
    (role === "super_admin" || role === "admin");

  if (!hasAdminAccess) {
    redirect("/tickets");
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
