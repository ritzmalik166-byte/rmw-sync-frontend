"use client";

import { useMemo } from "react";
import { useParams, usePathname } from "next/navigation";
import AppHeader from "@/components/portal-dashboard/kit/AppHeader";
import { NavDashboards, NavPerson } from "@/components/portal-dashboard/kit/navIcons";
import { readTokenUser } from "@/components/portal-dashboard/PortalSidebar";
import UserHeaderNotifications from "@/components/portal-dashboard/user-layout/UserHeaderNotifications";
import UserHeaderSettings from "@/components/portal-dashboard/user-layout/UserHeaderSettings";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import UserHeaderFeatureSearch from "@/components/portal-dashboard/user-layout/UserHeaderFeatureSearch";
import { useMyAccess } from "@/lib/featureAccess";
import { roleLabel } from "@/lib/orgAdminAccess";
import { useStructureAccess } from "@/lib/orgStructure";
import { useIsSyncConnectionRoute } from "@/lib/useIsSyncConnectionRoute";
import { useStoredToken } from "@/lib/useStoredToken";
import {
  USER_DASHBOARD_NAV_ITEMS, USER_NAV_CHILDREN, buildUserFeatureSearchCatalog, isNavItemOff, resolveUserDashboardHref, userDashboardRouteActive,
} from "@/lib/userDashboardNav";

/** Header of the employee dashboard: its links for the shared header. */
export default function UserHeader() {
  const orgId = String(useParams()?.org_id ?? "");
  const pathname = usePathname();
  const profile = useEmployeeProfile();
  const access = useMyAccess(orgId);
  const token = useStoredToken();
  const role = useMemo(() => readTokenUser(token)?.user_role_name, [token]);
  const mayManage = useStructureAccess(orgId)?.can_create ?? false;
  const isChat = useIsSyncConnectionRoute();

  // Section of the current route (for the page title) and its sub-page links, if any.
  const section = USER_DASHBOARD_NAV_ITEMS.find((item) => userDashboardRouteActive(pathname, resolveUserDashboardHref(item.href, orgId)));
  const sectionHref = section ? resolveUserDashboardHref(section.href, orgId) : "";
  const subLinks = (section ? USER_NAV_CHILDREN[section.id] ?? [] : []).filter((c) => !c.managers || mayManage);
  const searchEntries = useMemo(() => buildUserFeatureSearchCatalog(orgId).filter((e) => !isNavItemOff(e.id, access?.off)), [orgId, access]);

  return (
    <AppHeader homeHref={orgId ? `/user-dashboard/${orgId}/home` : "/"} isHome={section?.id === "dashboard"} title={section?.label ?? (pathname.includes("/comp-off") ? "Comp off" : pathname.includes("/regularization") ? "Regularization" : "Page")} description={section?.description} hideTitle={isChat}
      tabs={subLinks.map((l) => {
        const href = resolveUserDashboardHref(l.href, orgId);
        return { id: l.href, label: l.label, href, active: href === sectionHref ? pathname === href : userDashboardRouteActive(pathname, href) };
      })}
      search={<UserHeaderFeatureSearch entries={searchEntries} />}
      notifications={<UserHeaderNotifications orgId={orgId} />}
      settings={<UserHeaderSettings orgId={orgId} />}
      account={{
        name: profile.name, image: profile.image, loading: profile.loading, role: roleLabel(role ?? "employee"),
        links: [
          { href: `/user-dashboard/${orgId}/my-info`, label: "My Info", icon: NavPerson },
          ...(access?.dashboard === "management" ? [{ href: `/dashboard/${orgId}/home`, label: "Management dashboard", icon: NavDashboards }] : []),
        ],
      }}
    />
  );
}
