"use client";

import { useParams } from "next/navigation";
import { ColleagueProfileProvider } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import StructureWorkspace from "@/components/portal-dashboard/org-structure/StructureWorkspace";

/** Departments, managers, teams, leads, the editable map and the activity log. */
export default function ManageTeamsPage() {
  const orgId = String(useParams()?.org_id ?? "");
  return (
    <ColleagueProfileProvider>
      <StructureWorkspace orgId={orgId} teamHref={(id) => `/dashboard/${orgId}/organization-employees/teams/0?team_id=${id}`} />
    </ColleagueProfileProvider>
  );
}
