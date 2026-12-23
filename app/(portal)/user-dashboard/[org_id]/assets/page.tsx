import { Suspense } from "react";
import AssetsWorkspace from "@/components/portal-dashboard/employee-portal/assets/AssetsWorkspace";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";

export default function AssetsPage() {
  return <Suspense fallback={<HomeSkeleton />}><AssetsWorkspace /></Suspense>;
}
