"use client";

import { Suspense, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";

/** Two steps used to have pages of their own; old links open the same step on the New hires page. */
function Redirect({ step }: { step: "reference" | "leave" }) {
  const router = useRouter();
  const orgId = String(useParams()?.org_id ?? "");
  const search = useSearchParams();
  const id = search.get("employee_id"), name = search.get("employee_name");
  useEffect(() => {
    const q = id ? `?${new URLSearchParams({ employee_id: id, employee_name: name ?? "", step })}` : "";
    router.replace(`/dashboard/${orgId}/organization-employees/employee-onboarding${q}`);
  }, [router, orgId, id, name, step]);
  return null;
}

export default function OnboardingRedirect({ step }: { step: "reference" | "leave" }) {
  return <Suspense fallback={null}><Redirect step={step} /></Suspense>;
}
