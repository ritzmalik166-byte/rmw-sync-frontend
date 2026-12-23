"use client";

import { useParams } from "next/navigation";
import AttendanceRecords from "@/components/portal-dashboard/employee-portal/AttendanceRecords";

export default function ManagementMyAttendancePage() {
  return <AttendanceRecords path={`/dashboard/${String(useParams()?.org_id ?? "")}/my-attendance-history`} />;
}
