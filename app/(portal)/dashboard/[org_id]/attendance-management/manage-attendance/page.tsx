"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import EmployeeAttendanceProfile from "./EmployeeAttendanceProfile";
import ManageAttendanceList, { AttendanceSkeleton } from "./ManageAttendanceList";

function ManageAttendancePageContent() {
  const employeeId = useSearchParams().get("employee_id");
  return employeeId ? <EmployeeAttendanceProfile employeeId={employeeId} /> : <ManageAttendanceList />;
}

export default function ManageAttendancePage() {
  return <Suspense fallback={<AttendanceSkeleton />}><ManageAttendancePageContent /></Suspense>;
}
