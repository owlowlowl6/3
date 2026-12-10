import type { Metadata } from "next";

import { DashboardClient } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Store administration overview",
};

export default function AdminDashboardPage() {
  return <DashboardClient />;
}
