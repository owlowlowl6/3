import type { Metadata } from "next";

import SupportDashboardClient from "../../(other-pages)/DashboardClient";

export const metadata: Metadata = {
  title: "Support Dashboard",
  description: "Support workspace overview",
};

export default function SupportDashboardPage() {
  return <SupportDashboardClient />;
}
