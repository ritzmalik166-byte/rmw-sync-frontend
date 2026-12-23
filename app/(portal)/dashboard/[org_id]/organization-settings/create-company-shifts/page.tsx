"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Shifts are now created on the Shifts page; this keeps old links and bookmarks working. */
export default function CreateCompanyShiftsPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter();
  useEffect(() => {
    if (orgId) router.replace(`/dashboard/${orgId}/organization-settings/manage-company-shifts?new=1`);
  }, [orgId, router]);
  return null;
}
