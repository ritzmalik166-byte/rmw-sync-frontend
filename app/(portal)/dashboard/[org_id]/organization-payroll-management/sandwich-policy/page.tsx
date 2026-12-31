"use client";

import { useParams } from "next/navigation";
import SandwichManage from "@/components/portal-dashboard/sandwich/SandwichManage";

/** The organization's own sandwich policy, and who lost pay through it. */
export default function SandwichPolicyPage() {
  return <SandwichManage orgId={String(useParams()?.org_id ?? "")} />;
}
