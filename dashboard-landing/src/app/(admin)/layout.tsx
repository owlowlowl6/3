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
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !admin) {
    redirect("/tickets");
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
