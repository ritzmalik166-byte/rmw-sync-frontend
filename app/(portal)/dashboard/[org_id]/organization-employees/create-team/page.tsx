"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Teams are now created on the Teams & departments page; this keeps old links and bookmarks working. */
export default function CreateTeamPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter();
  useEffect(() => {
    if (orgId) router.replace(`/dashboard/${orgId}/organization-employees/manage-teams?tab=create`);
  }, [orgId, router]);
  return null;
}
