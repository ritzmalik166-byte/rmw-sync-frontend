"use client";

import { Suspense, useState } from "react";
import { useParams, useRouter, usePathname, useSearchParams } from "next/navigation";
import ShiftSalaryList, { ShiftSalaryEmployee } from "@/components/portal-dashboard/shifts/ShiftSalaryManage";
import { Loading } from "@/components/portal-dashboard/shifts/shiftUi";
import { thisMonth } from "@/lib/shiftAttendance";

function Content() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter(), pathname = usePathname();
  const employeeId = useSearchParams().get("employee_id");
  const [period, setPeriod] = useState(thisMonth());
  return employeeId
    ? <ShiftSalaryEmployee key={employeeId} orgId={orgId} userId={employeeId} period={period} onPeriod={setPeriod} onBack={() => router.push(pathname)} />
    : <ShiftSalaryList orgId={orgId} period={period} onPeriod={setPeriod} onOpen={(id) => router.push(`${pathname}?employee_id=${id}`)} />;
}

/** Shift based salary calculation for everyone (testing, next to the current payroll). */
export default function ShiftSalaryPage() {
  return <Suspense fallback={<Loading />}><Content /></Suspense>;
}
