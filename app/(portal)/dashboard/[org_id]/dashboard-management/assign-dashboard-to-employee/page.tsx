"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Dashboards now follow the features a person has; old links and bookmarks land on the overview. */
export default function AssignDashboardRedirect() {
  const { org_id } = useParams<{ org_id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/dashboard/${org_id}/dashboard-management/manage-assigned-dashboards`); }, [router, org_id]);
  return null;
}
