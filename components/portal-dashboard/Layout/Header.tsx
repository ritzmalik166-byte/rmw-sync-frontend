"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import AppHeader from "@/components/portal-dashboard/kit/AppHeader";
import { NavDashboard, NavLeaves, NavOrganization, NavPeople, NavPerson } from "@/components/portal-dashboard/kit/navIcons";
import HeaderNotificationsPanel from "@/components/portal-dashboard/Layout/HeaderNotificationsPanel";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell, type ShellNavSection } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import UserHeaderFeatureSearch from "@/components/portal-dashboard/user-layout/UserHeaderFeatureSearch";
import { SettingsMenu } from "@/components/portal-dashboard/user-layout/UserHeaderSettings";
import { activeTeamAssignments, displayTeamTitle, fetchEmployeeTeamAssignments, teamGroupHref, type EmployeeTeamAssignment } from "@/lib/employeeTeams";
import { buildManagementDashboardNavTiles } from "@/lib/managementDashboardNav";
import { isCurrentUserOrgAdmin, roleLabel } from "@/lib/orgAdminAccess";
import { useIsSyncConnectionRoute } from "@/lib/useIsSyncConnectionRoute";

const under = (pathname: string, path?: string) => Boolean(path) && (pathname === path || pathname.startsWith(`${path}/`));

/** Section of the open page: the longest matching path wins. */
function findSection(sections: ShellNavSection[], pathname: string) {
  let best: ShellNavSection | undefined;
  let length = 0;
  for (const s of sections) {
    for (const p of [s.path, ...s.children.map((c) => c.path)]) {
      if (p && p.length > length && under(pathname, p)) {
        length = p.length;
        best = s;
      }
    }
  }
  return best;
}

/** Title for pages that are not in any menu, such as a team page. */
function titleFromPath(pathname: string) {
  const word = pathname.split("/").filter((p) => p && !/^\d+$/.test(p)).at(-1) ?? "";
  const text = word.replace(/-/g, " ");
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

/** The person's own teams; loaded when the Settings popup or the More sheet opens. */
export function TeamLinks({ orgId, onOpen }: { orgId: string; onOpen: () => void }) {
  const [teams, setTeams] = useState<EmployeeTeamAssignment[]>([]);
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    let cancelled = false;
    fetchEmployeeTeamAssignments(orgId, token)
      .then((r) => !cancelled && setTeams(activeTeamAssignments(r.teams)))
      .catch(() => { /* the other links still work */ });
    return () => { cancelled = true; };
  }, [orgId]);
  if (!teams.length) return null;
  return (
    <nav className="border-t border-hr-line p-2.5" aria-label="My teams">
      <p className="px-3 pb-1 pt-0.5 text-[11.5px] font-semibold text-hr-primary">My teams</p>
      {teams.map((t) => (
        <Link key={String(t.id ?? t.team_id)} href={teamGroupHref(orgId, t.team_id)} onClick={onOpen} className="flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-hr-fill">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-hr-fill text-[16px] text-hr-text" aria-hidden><NavPeople /></span>
          <span className="min-w-0 truncate text-[13px] font-semibold text-hr-ink">{displayTeamTitle(t.team_name)}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Header of the admin / HR / manager dashboard, in the same design as the employee one. */
export default function Header() {
  const pathname = usePathname() ?? "";
  const orgId = String(useParams()?.org_id ?? "");
  const base = `/dashboard/${orgId}`;
  const homeHref = orgId ? `${base}/home` : "/";
  const { navSections } = useManagementShell();
  const user = useManagementDashboardContext()?.user;
  const profile = useEmployeeProfile();
  const isChat = useIsSyncConnectionRoute();

  const name = profile.name ?? user?.user_name?.trim() ?? null;
  const isHome = pathname === homeHref;
  const section = findSection(navSections, pathname);
  const title = section?.name ?? (isHome ? "Dashboard" : titleFromPath(pathname));
  const subLinks = section && section.children.length > 1 ? section.children : [];
  const activeSub = subLinks.filter((c) => under(pathname, c.path)).sort((a, b) => b.path!.length - a.path!.length)[0]?.id;
  const organization = navSections.find((s) => s.id === "manage-organization-information");

  // Only pages this person may open are in navSections, so search can never offer a blocked one.
  const searchEntries = useMemo(() => {
    const open = new Set(navSections.flatMap((s) => [s.path, ...s.children.map((c) => c.path)]));
    const tiles = buildManagementDashboardNavTiles(orgId).filter((t) => open.has(t.href));
    const rules = navSections.find((s) => s.id === "rules");
    return [
      ...tiles.map((t) => ({ id: t.id, title: t.label, subtitle: t.description, href: t.href, icon: t.icon })),
      ...(rules?.path && rules.icon ? [{ id: rules.id, title: rules.name, subtitle: rules.description ?? "", href: rules.path, icon: rules.icon }] : []),
    ];
  }, [navSections, orgId]);

  const settings = navSections.flatMap((s) => (s.inSettings && s.path && s.icon ? [{
    href: s.path, label: s.name, description: s.description ?? "", icon: s.icon, tile: "bg-hr-fill text-hr-text", active: s === section,
  }] : []));

  return (
    <AppHeader homeHref={homeHref} isHome={isHome} title={title} description={section?.description} hideTitle={isChat}
      tabs={subLinks.map((l) => ({ id: l.id, label: l.name, href: l.path ?? homeHref, active: l.id === activeSub }))}
      search={<UserHeaderFeatureSearch entries={searchEntries} hint="Jump to employees, attendance, payroll, and more." />}
      notifications={<HeaderNotificationsPanel />}
      settings={<SettingsMenu links={settings} footer={(close) => <TeamLinks orgId={orgId} onOpen={close} />} />}
      account={{
        name, image: profile.image, loading: !name && profile.loading, role: roleLabel(user?.user_role_name),
        links: [
          { href: `${base}/my-info`, label: "View profile", icon: NavPerson },
          organization?.path ? { href: organization.path, label: "Organization", icon: NavOrganization } : { href: `${base}/my-leaves`, label: "My Leaves", icon: NavLeaves },
          ...(isCurrentUserOrgAdmin(user?.user_role_name) ? [] : [{ href: `/user-dashboard/${orgId}/home`, label: "Employee dashboard", icon: NavDashboard }]),
        ],
      }}
    />
  );
}
