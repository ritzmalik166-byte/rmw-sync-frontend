"use client";

import { useParams } from "next/navigation";
import PositionsWorkspace from "@/components/portal-dashboard/positions/PositionsWorkspace";

/** Roles, designations, and who holds which. */
export default function RolesDesignationsPage() {
  return <PositionsWorkspace orgId={String(useParams()?.org_id ?? "")} />;
}
