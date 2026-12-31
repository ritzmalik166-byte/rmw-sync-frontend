"use client";

import { useParams } from "next/navigation";
import PunchManage from "@/components/portal-dashboard/punch/PunchManage";

/** Where people may punch in and out with the app or the website, and whose phones and faces are approved. */
export default function PunchLocationsPage() {
  return <PunchManage orgId={String(useParams()?.org_id ?? "")} />;
}
