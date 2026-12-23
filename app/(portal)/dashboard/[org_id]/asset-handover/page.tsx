"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** The page is now called Asset Management; old links and bookmarks still land there. */
export default function AssetHandoverRedirect() {
  const { org_id } = useParams<{ org_id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/dashboard/${org_id}/asset-management`); }, [router, org_id]);
  return null;
}
