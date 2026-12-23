"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { HomeEmpty, HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import EmployeeSalaryClient from "./EmployeeSalaryClient";

function EmployeeSalaryPageContent() {
  const fromPath = String(useParams()?.employee_id ?? "");
  const employeeId = useSearchParams().get("employee_id") || (fromPath !== "0" ? fromPath : "");
  return employeeId ? <EmployeeSalaryClient key={employeeId} employeeId={employeeId} /> : <HomeEmpty>Employee not specified. Open this page from Payroll.</HomeEmpty>;
}

export function EmployeeSalaryPageClientWithSuspense() {
  return <Suspense fallback={<HomeSkeleton />}><EmployeeSalaryPageContent /></Suspense>;
}
