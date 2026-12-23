import { Suspense } from "react";
import AssetManagement from "@/components/portal-dashboard/asset-management/AssetManagement";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";

export default function AssetManagementPage() {
  return <div className="p-3 [font-family:var(--font-inter),system-ui,sans-serif] sm:p-5"><Suspense fallback={<HomeSkeleton />}><AssetManagement /></Suspense></div>;
}
