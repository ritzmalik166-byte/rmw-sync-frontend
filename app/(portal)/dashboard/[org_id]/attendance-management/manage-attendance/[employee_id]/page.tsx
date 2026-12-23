"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import EmployeeAttendanceProfile, { ProfileSkeleton } from "../EmployeeAttendanceProfile";

function EmployeeAttendancePageContent() {
  const params = useParams();
  const fromPath = String(params?.employee_id ?? "");
  const employeeId = useSearchParams().get("employee_id") || (fromPath !== "0" ? fromPath : "");
  return employeeId ? <EmployeeAttendanceProfile employeeId={employeeId} /> : <HomeEmpty>Employee not specified.</HomeEmpty>;
}

export default function EmployeeAttendancePage() {
  return <Suspense fallback={<ProfileSkeleton />}><EmployeeAttendancePageContent /></Suspense>;
}
