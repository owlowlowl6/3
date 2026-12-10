import { createClient } from "@/lib/supabase/client";

export const authService = {
  async login(email: string, password: string) {
    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw error;
    }

    return data;
  },

  async logout() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (error) {
      throw error;
    }
  },

  async getSession() {
    const supabase = createClient();

    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    return data.session;
  },

  async getUserAccess() {
    const supabase = createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      return { kind: "none" as const };
    }

    const { data: admin, error: adminError } = await supabase
      .from("admins")
      .select("role, isverified")
      .eq("id", user.id)
      .maybeSingle();

    if (adminError) {
      throw adminError;
    }

    const adminRole = admin?.role?.toLowerCase();
    if (
      admin &&
      admin.isverified !== false &&
      (adminRole === "super_admin" || adminRole === "admin")
    ) {
      return { kind: "admin" as const, role: adminRole };
    }

    const { data: customerProfile, error: customerError } = await supabase
      .schema("ecommerce")
      .from("customer_profiles")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      throw customerError;
    }

    return customerProfile
      ? { kind: "customer" as const }
      : { kind: "none" as const };
  },
};
