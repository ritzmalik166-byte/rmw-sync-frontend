"use client";

import { useParams } from "next/navigation";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import ManagementHome, { ManagementHomeSkeleton } from "@/components/portal-dashboard/home/ManagementHome";

export default function HomePage() {
  const ctx = useManagementDashboardContext();
  const orgId = String(useParams()?.org_id ?? "");

  if (!ctx) return <p className="hrms-card p-6 text-hr-ink">Home</p>;
  if (ctx.loading) return <ManagementHomeSkeleton />;
  if (!ctx.organization || !ctx.user) {
    return <p className="hrms-card p-6 text-[13px] font-medium text-hr-ink">Your organization could not be loaded. Please refresh the page.</p>;
  }
  return <ManagementHome organization={ctx.organization} user={ctx.user} orgId={orgId} />;
}
