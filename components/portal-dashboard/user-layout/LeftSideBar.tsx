"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useParams, usePathname } from "next/navigation";
import { FaPaperPlane, FaUser } from "react-icons/fa6";
import PortalSidebar, { readTokenUser, subscribeNoop, type SidebarIcon, type SidebarLink } from "@/components/portal-dashboard/PortalSidebar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { useMyAccess } from "@/lib/featureAccess";
import { useStructureAccess } from "@/lib/orgStructure";
import {
  USER_BOTTOM_TABS,
  USER_DASHBOARD_NAV_ITEMS,
  USER_NAV_CHILDREN,
  USER_SIDEBAR_GROUPS,
  isNavItemOff,
  resolveUserDashboardHref,
  userDashboardRouteActive,
} from "@/lib/userDashboardNav";

/** The employee dashboard's links, shown by the shared portal sidebar. */
export default function LeftSideBar() {
  const params = useParams();
  const pathname = usePathname();
  const orgId = String(params?.org_id ?? "");
  const profile = useEmployeeProfile();
  const token = useSyncExternalStore(subscribeNoop, () => localStorage.getItem("token"), () => null);
  const user = useMemo(() => readTokenUser(token), [token]);
  const off = useMyAccess(orgId)?.off;
  const mayManage = useStructureAccess(orgId)?.can_create ?? false;

  const toLink = (item: { id: string; label: string; icon: SidebarIcon; href: string }): SidebarLink => {
    const href = resolveUserDashboardHref(item.href, orgId);
    return {
      id: item.id, label: item.label, icon: item.icon, href, active: userDashboardRouteActive(pathname, href),
      children: USER_NAV_CHILDREN[item.id]?.filter((c) => !c.managers || mayManage).map((c) => {
        const childHref = resolveUserDashboardHref(c.href, orgId);
        return { id: c.href, label: c.label, icon: c.icon, href: childHref, active: childHref === href ? pathname === href : userDashboardRouteActive(pathname, childHref) };
      }),
    };
  };
  const byId = (id: string) => USER_DASHBOARD_NAV_ITEMS.find((i) => i.id === id);
  const groups = USER_SIDEBAR_GROUPS.map((g) => ({
    title: g.title,
    items: g.ids.flatMap((id) => { const item = id === "dashboard" ? undefined : byId(id); return item && !isNavItemOff(id, off) ? [toLink(item)] : []; }),
  })).filter((g) => g.items.length > 0);

  return (
    <PortalSidebar
      home={toLink(byId("dashboard")!)}
      groups={groups}
      tabs={USER_BOTTOM_TABS.filter((t) => !isNavItemOff(t.id, off)).map(toLink)}
      action={isNavItemOff("my-leaves", off) ? undefined : { label: "Apply Leave", icon: FaPaperPlane, href: `${resolveUserDashboardHref("/user-dashboard/[org_id]/my-leaves", orgId)}?apply=1` }}
      account={{
        name: profile.name, image: profile.image, loading: profile.loading, email: user?.user_email, role: user?.user_role_name ?? "employee",
        links: [{ label: "My Info", icon: FaUser, href: resolveUserDashboardHref("/user-dashboard/[org_id]/my-info", orgId) }],
      }}
      dimScene={groups.some((g) => g.items.some((i) => i.active && i.children?.length))}
    />
  );
}
