"use client";

import { useParams } from "next/navigation";
import MyShiftSalary from "@/components/portal-dashboard/shifts/MyShiftSalary";

/** The employee's own salary by shift (testing, next to My salary). */
export default function MyShiftSalaryPage() {
  return <MyShiftSalary orgId={String(useParams()?.org_id ?? "")} />;
}
