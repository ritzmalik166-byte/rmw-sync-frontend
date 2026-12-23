"use client";

import { Suspense } from "react";
import LeavesHome from "@/components/portal-dashboard/employee-portal/leaves/LeavesHome";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";

export default function MyLeavesPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <LeavesHome />
    </Suspense>
  );
}
