import { createClient } from "@/lib/supabase/client";

export type AccessPermission = {
  code: string;
  name: string;
  description: string | null;
};

export type AdminMember = {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  role: string;
  isverified: boolean | null;
};

export type AccessControlData = {
  permissions: AccessPermission[];
  assignedPermissionCodes: string[];
  members: AdminMember[];
};

export const accessControlService = {
  async getAccessControlData(): Promise<AccessControlData> {
    const supabase = createClient();

    const [permissionsResult, assignmentsResult, membersResult] =
      await Promise.all([
        supabase
          .schema("ecommerce")
          .from("permissions")
          .select("code, name, description")
          .order("code"),
        supabase
          .schema("ecommerce")
          .from("role_permissions")
          .select("permission_code")
          .eq("role_code", "admin"),
        supabase
          .from("admins")
          .select("id, firstname, lastname, email, role, isverified")
          .order("createdat", { ascending: true }),
      ]);

    if (permissionsResult.error) throw permissionsResult.error;
    if (assignmentsResult.error) throw assignmentsResult.error;
    if (membersResult.error) throw membersResult.error;

    return {
      permissions: permissionsResult.data ?? [],
      assignedPermissionCodes: (assignmentsResult.data ?? []).map(
        (assignment) => assignment.permission_code,
      ),
      members: membersResult.data ?? [],
    };
  },

  async setAdminPermission(permissionCode: string, enabled: boolean) {
    const supabase = createClient();

    if (enabled) {
      const { error } = await supabase
        .schema("ecommerce")
        .from("role_permissions")
        .upsert(
          { role_code: "admin", permission_code: permissionCode },
          { onConflict: "role_code,permission_code" },
        );

      if (error) throw error;
      return;
    }

    const { error } = await supabase
      .schema("ecommerce")
      .from("role_permissions")
      .delete()
      .eq("role_code", "admin")
      .eq("permission_code", permissionCode);

    if (error) throw error;
  },
};
