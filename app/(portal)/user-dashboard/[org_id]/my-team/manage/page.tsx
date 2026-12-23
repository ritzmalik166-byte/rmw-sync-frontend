"use client";

import { useParams } from "next/navigation";
import StructureWorkspace from "@/components/portal-dashboard/org-structure/StructureWorkspace";

/** Department managers arrange their teams here; HR and admins see every department. */
export default function ManageMyTeamsPage() {
  const orgId = String(useParams()?.org_id ?? "");
  return <StructureWorkspace orgId={orgId} mapHref={`/user-dashboard/${orgId}/my-team/map`} />;
}
