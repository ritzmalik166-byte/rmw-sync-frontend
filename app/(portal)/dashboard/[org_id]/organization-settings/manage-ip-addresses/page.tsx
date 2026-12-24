"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Office IPs are now a section of the organization page; this keeps old links and bookmarks working. */
export default function ManageIPAddressesPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter();
  useEffect(() => {
    if (orgId) router.replace(`/dashboard/${orgId}/organization-settings/manage-organization-information?section=office-ips`);
  }, [orgId, router]);
  return null;
}
