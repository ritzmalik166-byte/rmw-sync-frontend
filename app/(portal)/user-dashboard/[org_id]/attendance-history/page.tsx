"use client";

import { useParams } from "next/navigation";
import AttendanceRecords from "@/components/portal-dashboard/employee-portal/AttendanceRecords";

export default function AttendanceDailyRecordsPage() {
  return <AttendanceRecords path={`/user-dashboard/${String(useParams()?.org_id ?? "")}/attendance-history`} />;
}
