"use client";

import { useParams } from "next/navigation";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import ManagementHome from "@/components/portal-dashboard/home/ManagementHome";

export default function HomePage() {
  const ctx = useManagementDashboardContext();
  const orgId = String(useParams()?.org_id ?? "");

  if (!ctx) return <p className="hrms-card p-6 text-[#0b0b4f]">Home</p>;
  if (ctx.loading) return <HomeSkeleton />;
  if (!ctx.organization || !ctx.user) {
    return <p className="hrms-card p-6 text-[14.5px] font-medium text-[#0b0b4f]">Your organization could not be loaded. Please refresh the page.</p>;
  }
  return <ManagementHome organization={ctx.organization} user={ctx.user} orgId={orgId} />;
}
