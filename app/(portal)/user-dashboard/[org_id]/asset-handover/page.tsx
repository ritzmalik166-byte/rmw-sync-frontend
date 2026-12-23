"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** The page is now called Assets; old links and bookmarks still land there. */
export default function AssetHandoverRedirect() {
  const { org_id } = useParams<{ org_id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/user-dashboard/${org_id}/assets`); }, [router, org_id]);
  return null;
}
