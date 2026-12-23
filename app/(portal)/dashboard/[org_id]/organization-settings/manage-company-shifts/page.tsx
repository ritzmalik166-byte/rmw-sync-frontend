"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import ShiftSetup from "@/components/portal-dashboard/shifts/ShiftSetup";
import { Loading } from "@/components/portal-dashboard/shifts/shiftUi";

/** Create shifts, set their days and hours, and choose who works them. */
export default function ManageCompanyShiftsPage() {
  const orgId = String(useParams()?.org_id ?? "");
  return <Suspense fallback={<Loading />}><ShiftSetup orgId={orgId} /></Suspense>;
}
