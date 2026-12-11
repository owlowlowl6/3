import { redirect } from "next/navigation";
import WishlistPage from "@/features/storefront/components/WishlistPage";
import pageBackground from "@/features/storefront/assets/bg.jpg";
import { createClient } from "@/lib/supabase/server";

export default async function WishlistRoute() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=%2Fwishlist");

  const { data: profile } = await supabase
    .schema("ecommerce")
    .from("customer_profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!profile) redirect("/");

  return <div style={{ backgroundImage: `url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}><WishlistPage /></div>;
}
