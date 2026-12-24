"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** The old address: roles are now part of Employees. */
export default function CreateNewRoleRedirect() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter();
  useEffect(() => {
    if (orgId) router.replace(`/dashboard/${orgId}/organization-employees/roles-designations?tab=roles&new=role`);
  }, [orgId, router]);
  return null;
}
