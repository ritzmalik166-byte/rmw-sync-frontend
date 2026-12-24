"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Features are now given on the Feature Access page; old links and bookmarks still land there. */
export default function AssignFeaturesRedirect() {
  const { org_id } = useParams<{ org_id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/dashboard/${org_id}/organization-features/manage-organization-features`); }, [router, org_id]);
  return null;
}
