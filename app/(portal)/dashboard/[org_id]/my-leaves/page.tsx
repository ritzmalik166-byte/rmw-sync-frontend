"use client";

import { Suspense } from "react";
import EmployeeLeaves from "@/components/portal-dashboard/employee-portal/leaves/EmployeeLeaves";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";

/** HR and managers apply for their own leave with the same page as employees, under the management page header. */
export default function ManagementMyLeavesPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <EmployeeLeaves pageHero />
    </Suspense>
  );
}
