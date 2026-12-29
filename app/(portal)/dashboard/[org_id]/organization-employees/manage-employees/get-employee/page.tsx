"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";

import { HomeEmpty, HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import GetEmployeeClient from "./GetEmployeeClient";

function GetEmployeePageContent() {
  const orgId = String(useParams()?.org_id ?? "");
  const userId = useSearchParams().get("user_id");

  if (!userId) {
    return (
      <HomeEmpty>
        No employee chosen. <Link href={`/dashboard/${orgId}/organization-employees/manage-employees`} className="font-semibold text-hr-primary hover:underline">Pick one from Employees</Link>
      </HomeEmpty>
    );
  }

  return <GetEmployeeClient key={userId} userId={userId} />;
}

export default function GetEmployeePage() {
  return <Suspense fallback={<HomeSkeleton />}><GetEmployeePageContent /></Suspense>;
}
