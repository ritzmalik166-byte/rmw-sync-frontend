"use client";

import { Suspense, useState } from "react";
import { useParams, useRouter, usePathname, useSearchParams } from "next/navigation";
import ShiftAttendanceList from "@/components/portal-dashboard/shifts/ShiftAttendanceList";
import ShiftAttendanceMonth from "@/components/portal-dashboard/shifts/ShiftAttendanceMonth";
import { Loading } from "@/components/portal-dashboard/shifts/shiftUi";
import { thisMonth } from "@/lib/shiftAttendance";

function Content() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter(), pathname = usePathname();
  const employeeId = useSearchParams().get("employee_id");
  const [period, setPeriod] = useState(thisMonth());
  return employeeId
    ? <ShiftAttendanceMonth key={employeeId} orgId={orgId} userId={employeeId} start={period} onBack={(p) => { setPeriod(p); router.push(pathname); }} />
    : <ShiftAttendanceList orgId={orgId} period={period} onPeriod={setPeriod} onOpen={(id) => router.push(`${pathname}?employee_id=${id}`)} />;
}

/** Shift based attendance calculation for everyone (testing, next to the current attendance pages). */
export default function ShiftAttendancePage() {
  return <Suspense fallback={<Loading />}><Content /></Suspense>;
}
