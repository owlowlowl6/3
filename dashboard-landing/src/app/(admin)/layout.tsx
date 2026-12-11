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

  if (role === "super_admin") {
    return (
      <AdminLayoutClient isSuperAdmin permissionCodes={[]}>
        {children}
      </AdminLayoutClient>
    );
  }

  const { data: assignedPermissions, error: permissionsError } = await supabase
    .schema("ecommerce")
    .from("role_permissions")
    .select("permission_code")
    .eq("role_code", role!);

  const permissionCodes = permissionsError
    ? []
    : (assignedPermissions ?? []).map((item) => item.permission_code);

  return (
    <AdminLayoutClient
      isSuperAdmin={false}
      permissionCodes={permissionCodes}
    >
      {children}
    </AdminLayoutClient>
  );
}
