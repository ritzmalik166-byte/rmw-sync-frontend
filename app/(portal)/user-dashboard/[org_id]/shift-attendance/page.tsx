"use client";

import { useParams } from "next/navigation";
import ShiftAttendanceMonth from "@/components/portal-dashboard/shifts/ShiftAttendanceMonth";

/** The employee's own attendance by shift (testing, next to Attendance history). */
export default function MyShiftAttendancePage() {
  return <ShiftAttendanceMonth orgId={String(useParams()?.org_id ?? "")} />;
}
