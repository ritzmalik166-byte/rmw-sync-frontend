"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useParams, usePathname } from "next/navigation";
import {
  NavAccess, NavAnalytics, NavApply, NavAssets, NavAssign, NavAttendance, NavChat, NavCheck, NavDashboard, NavDashboards, NavHistory, NavHolidays, NavLeaves, NavLeaveTypes, NavMeetings, NavNewHire, NavOrganization,
  NavPayroll, NavPeople, NavPerson, NavPunchPlaces, NavRequests, NavRoles, NavRules, NavSalary, NavSandwich, NavShiftAttendance, NavShifts, NavShiftSalary, NavTaskList, NavTasks, NavTeams,
} from "@/components/portal-dashboard/kit/navIcons";
import { TeamLinks } from "@/components/portal-dashboard/Layout/Header";
import PortalSidebar, { readTokenUser, subscribeNoop, type SidebarIcon, type SidebarLink } from "@/components/portal-dashboard/PortalSidebar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShellOptional } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { useMyAccess } from "@/lib/featureAccess";
import { isCurrentUserOrgAdmin } from "@/lib/orgAdminAccess";
import {
  fetchOrganizationFeatureGroups,
  organizationHasParentFeature,
  organizationHasSubFeature,
  persistOrganizationFeatureAccess,
  readOrganizationFeatureSnapshot,
  type OrgFeatureGroup,
} from "@/lib/orgFeatureAccess";

type NavChild = {
  id: string; label: string; icon: SidebarIcon; path: string;
  /** The feature this page belongs to, when it is not the one of the item it sits under. */
  feature?: string;
};
type NavItem = {
  /** Also the feature that unlocks it, unless `features` lists others. Children are unlocked one by one by their id. */
  id: string; label: string; description?: string; icon: SidebarIcon; path: string; children?: NavChild[];
  /** Any one of these unlocks it. An empty list means everyone. */
  features?: string[];
  /** Detail pages under this path keep the item highlighted. */
  section?: string;
};

const HOME: NavItem = { id: "home", label: "Dashboard", description: "Your company at a glance", icon: NavDashboard, path: "/home", features: ["get-organization-info"] };

const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "People", items: [
    { id: "employee-management", label: "Employees", description: "Hiring, people and teams", icon: NavPeople, path: "/organization-employees/manage-employees", section: "/organization-employees", children: [
      { id: "manage-employee", label: "All employees", icon: NavPeople, path: "/organization-employees/manage-employees" },
      { id: "employee-onboarding", label: "New hires", icon: NavNewHire, path: "/organization-employees/employee-onboarding" },
      { id: "background-verification", label: "Background check", icon: NavCheck, path: "/organization-employees/background-verification" },
      { id: "team-management", label: "Teams & departments", icon: NavTeams, path: "/organization-employees/manage-teams" },
      { id: "manage-roles", label: "Roles & designations", icon: NavRoles, path: "/organization-employees/roles-designations", feature: "employees-roles-management" },
    ] },
    { id: "task-management", label: "Tasks", description: "Assign work and follow its progress", icon: NavTasks, path: "/tasks-management/manage-employees-tasks", children: [
      { id: "manage-employees-tasks", label: "All tasks", icon: NavTaskList, path: "/tasks-management/manage-employees-tasks" },
      { id: "assign-task-to-employees", label: "Assign task", icon: NavAssign, path: "/tasks-management/assign-task-to-employees" },
    ] },
  ] },
  { title: "Time and pay", items: [
    { id: "company-attendance-management", label: "Attendance", description: "Punches, lates and absences for everyone", icon: NavAttendance, path: "/attendance-management/manage-attendance", children: [
      { id: "manage-attendances", label: "Attendance", icon: NavAttendance, path: "/attendance-management/manage-attendance" },
    ] },
    { id: "punch-locations", label: "Punch locations", description: "Where people may punch with the app or website", icon: NavPunchPlaces, path: "/attendance-management/punch-locations", features: ["company-attendance-management"], children: [
      { id: "punch-locations", label: "Punch locations", icon: NavPunchPlaces, path: "/attendance-management/punch-locations" },
    ] },
    { id: "leave-requests", label: "Leave requests", description: "Leave, attendance queries and corrections to decide", icon: NavRequests, path: "/organization-employees/manage-employee-leaves", features: ["employee-management"], children: [
      { id: "employee-leave-management", label: "Leave requests", icon: NavRequests, path: "/organization-employees/manage-employee-leaves" },
    ] },
    { id: "company-leave-management", label: "Leave types", description: "The kinds of leave people can take", icon: NavLeaveTypes, path: "/organization-leave/manage-leave-types", children: [
      { id: "manage-leave-types", label: "Leave types", icon: NavLeaveTypes, path: "/organization-leave/manage-leave-types" },
    ] },
    { id: "company-shift-management", label: "Shifts", description: "Working days, hours and who works them", icon: NavShifts, path: "/organization-settings/manage-company-shifts", children: [
      { id: "manage-shifts", label: "Shifts", icon: NavShifts, path: "/organization-settings/manage-company-shifts" },
    ] },
    { id: "company-holiday-management", label: "Holidays", description: "Company holiday calendar", icon: NavHolidays, path: "/organization-settings/organization-holidays", children: [
      { id: "manage-holidays", label: "Holidays", icon: NavHolidays, path: "/organization-settings/organization-holidays" },
    ] },
    { id: "payroll-management", label: "Payroll", description: "Salaries and payslips", icon: NavPayroll, path: "/organization-payroll-management/manage-employee-salary", children: [
      { id: "manage-salary", label: "Payroll", icon: NavPayroll, path: "/organization-payroll-management/manage-employee-salary" },
    ] },
    { id: "sandwich-policy", label: "Sandwich policy", description: "Weekly offs and holidays next to an absence", icon: NavSandwich, path: "/organization-payroll-management/sandwich-policy", features: ["payroll-management"], children: [
      { id: "sandwich-policy", label: "Sandwich policy", icon: NavSandwich, path: "/organization-payroll-management/sandwich-policy" },
    ] },
  ] },
  // Same permissions as Attendance and Payroll (see SUB_FEATURE_ALIASES). Remove this group once the shift calculation replaces them.
  { title: "Shift based (beta)", items: [
    { id: "shift-attendance", label: "Shift attendance", description: "Attendance calculated from each person's shift", icon: NavShiftAttendance, path: "/attendance-management/shift-attendance", features: ["company-attendance-management"], children: [
      { id: "shift-attendance", label: "Shift attendance", icon: NavShiftAttendance, path: "/attendance-management/shift-attendance" },
    ] },
    { id: "shift-salary", label: "Shift salary", description: "Salary calculated from each person's shift", icon: NavShiftSalary, path: "/organization-payroll-management/shift-salary", features: ["payroll-management"], children: [
      { id: "shift-salary", label: "Shift salary", icon: NavShiftSalary, path: "/organization-payroll-management/shift-salary" },
    ] },
  ] },
];

/** Set up once, opened rarely: these live in the header's Settings popup, not in the sidebar. */
const SETTINGS: NavItem[] = [
  { id: "manage-organization-information", label: "Organization", description: "Company profile, addresses and office IPs", icon: NavOrganization, path: "/organization-settings/manage-organization-information", features: ["manage-organization-information", "company-ip-addresses-management"] },
  { id: "employees-features-management", label: "Feature Access", description: "Who can open which feature", icon: NavAccess, path: "/organization-features/manage-organization-features", section: "/organization-features", children: [
    { id: "manage-organization-features", label: "Feature access", icon: NavAccess, path: "/organization-features/manage-organization-features" },
  ] },
  { id: "dashboard-management", label: "Dashboards", description: "Which dashboard each person uses", icon: NavDashboards, path: "/dashboard-management/manage-assigned-dashboards", section: "/dashboard-management", children: [
    { id: "manage-assigned-dashboards", label: "Dashboards", icon: NavDashboards, path: "/dashboard-management/manage-assigned-dashboards" },
  ] },
  { id: "rules", label: "Rules & Policy", description: "Shift, late, half-day and leave rules", icon: NavRules, path: "/attendance-management/manage-attendance/rules", features: [] },
];

const CHAT: NavItem = { id: "chat", label: "Chat", description: "Messages and groups", icon: NavChat, path: "/sync-connection", features: [] };
const MEETINGS: NavItem = { id: "meetings", label: "Meetings", description: "Schedule and join video meetings", icon: NavMeetings, path: "/meetings", features: [] };
const ASSETS: NavItem = { id: "assets", label: "Assets", description: "Your items, tickets and handovers", icon: NavAssets, path: "/asset-management", features: [] };
/** The same page for people who were given Asset Management: the whole company's assets. */
const ASSET_MANAGEMENT: NavItem = { ...ASSETS, label: "Asset Management", description: "Assign, hand over and look after company assets" };
/** HR and managers also have their own attendance and leave; the admin does not. */
const MY_ATTENDANCE: NavItem = { id: "my-attendance", label: "My attendance", description: "Your own punches and working hours", icon: NavHistory, path: "/my-attendance-history", features: [], children: [
  { id: "my-daily-records", label: "Daily records", icon: NavHistory, path: "/my-attendance-history" },
  { id: "my-attendance-analytics", label: "Analytics", icon: NavAnalytics, path: "/my-attendance-history/analytics" },
  { id: "my-punch-log", label: "Punch log", icon: NavAttendance, path: "/my-attendance-history/punches" },
  { id: "my-attendance-rules", label: "Rules & policy", icon: NavRules, path: "/my-attendance-history/rules" },
] };
const MY_LEAVES: NavItem = { id: "my-leaves", label: "My leaves", description: "Your leave balance and requests", icon: NavLeaves, path: "/my-leaves", features: [] };

/** Opens only after the login password is entered again (my-salary/SalaryGate). */
const MY_SALARY: NavItem = { id: "my-salary", label: "My salary", description: "Your own payslips, PF and salary, behind your password", icon: NavSalary, path: "/my-salary", features: [] };
const MY_PROFILE: NavItem = { id: "my-info", label: "My profile", description: "Your details, contact and password", icon: NavPerson, path: "/my-info", features: [] };

/** Their own pages that HR can switch off (lib/featureAccess.ts). */
const OWN_FEATURES: Record<string, string> = { "my-attendance": "my-attendance", "my-leaves": "my-leaves", "my-salary": "my-salary", assets: "my-assets", chat: "my-chat" };

/** Phone tabs in order of importance; the first four a person may open are shown, the rest is under More. */
const TABS = ["home", "employee-management", "company-attendance-management", "leave-requests", "my-attendance", "my-leaves", "chat", "assets"];
const TAB_LABELS: Record<string, string> = { home: "Home", "leave-requests": "Approvals", "my-attendance": "My attendance" };

/** Same rules as before: the parent feature must be granted, and at least one of its pages. */
function allowed(item: NavItem, granted: OrgFeatureGroup[]): NavItem | null {
  const keys = item.features ?? [item.id];
  if (!keys.length) return item;
  const key = keys.find((k) => organizationHasParentFeature(granted, k));
  if (!item.children) return key ? item : null;
  const children = item.children.filter((c) => (c.feature ?? key) !== undefined && organizationHasSubFeature(granted, c.feature ?? key, c.id));
  if (!children.length) return null;
  // open a page they may see, not one that was not granted to them
  const ownPath = children.some((c) => c.path === item.path) || !item.children.some((c) => c.path === item.path);
  return { ...item, children, path: ownPath ? item.path : children[0].path };
}

/** The admin / HR / manager dashboard's links, shown by the same sidebar as the employee dashboard. */
export default function LeftSideBar() {
  const params = useParams();
  const pathname = usePathname() ?? "";
  const orgId = String(params?.org_id ?? "1");
  const base = `/dashboard/${orgId}`;
  const ctx = useManagementDashboardContext();
  const profile = useEmployeeProfile();
  const setNavSections = useManagementShellOptional()?.setNavSections;
  const token = useSyncExternalStore(subscribeNoop, () => localStorage.getItem("token"), () => null);
  const tokenUser = useMemo(() => readTokenUser(token), [token]);
  const role = ctx?.user?.user_role_name ?? tokenUser?.user_role_name ?? null;
  const isAdmin = Boolean(role) && isCurrentUserOrgAdmin(role);

  const off = useMyAccess(orgId)?.off;

  const [granted, setGranted] = useState<OrgFeatureGroup[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const cached = readOrganizationFeatureSnapshot(orgId);
      if (cached?.groups?.length) {
        setGranted(cached.groups);
        setLoaded(true);
      }
      const savedToken = localStorage.getItem("token");
      const groups = savedToken ? await fetchOrganizationFeatureGroups(orgId, savedToken).catch(() => null) : null;
      if (cancelled) return;
      if (groups) setGranted(groups);
      setLoaded(true);
    }
    void load();
    return () => { cancelled = true; };
  }, [orgId]);

  const { home, groups, settings } = useMemo(() => {
    const visible = (items: NavItem[]) => (isAdmin ? items : loaded ? items.map((i) => allowed(i, granted)).filter((i) => i !== null) : []);
    const main = GROUPS.map((g) => ({ ...g, items: visible(g.items) }));
    const assets = isAdmin || organizationHasSubFeature(granted, "asset-management", "manage-assets") ? ASSET_MANAGEMENT : ASSETS;
    const seesAttendance = main.some((g) => g.items.some((i) => i.id === "company-attendance-management"));
    return {
      // the rules page is part of company attendance, so it follows that permission
      settings: visible(SETTINGS).filter((i) => i.id !== "rules" || seesAttendance),
      home: visible([HOME])[0] as NavItem | undefined,
      groups: [
        ...main,
        { title: "Workspace", items: isAdmin ? [MEETINGS, CHAT, assets] : [assets, MEETINGS, CHAT].filter((i) => !off?.includes(OWN_FEATURES[i.id])) },
        { title: "My account", items: [MY_PROFILE, MY_SALARY, ...(isAdmin ? [] : [MY_ATTENDANCE, MY_LEAVES])].filter((i) => !off?.includes(OWN_FEATURES[i.id])) },
      ].filter((g) => g.items.length > 0),
    };
  }, [isAdmin, loaded, granted, off]);

  // What the route guard lets this person open. Chat, assets and their own pages are always open.
  useEffect(() => {
    if (!loaded) return;
    const paths = [home, ...groups.flatMap((g) => g.items), ...settings].flatMap((i) => (i && i.features?.length !== 0 ? [i.path, ...(i.children ?? []).map((c) => c.path)] : []));
    persistOrganizationFeatureAccess(orgId, granted, [...new Set(paths)].map((p) => base + p));
  }, [orgId, base, granted, home, groups, settings, loaded, pathname]);

  // The header builds the page title, sub-page tabs, search and Settings popup from this.
  useEffect(() => {
    setNavSections?.([{ title: "Overview", items: home ? [home] : [] }, ...groups, { title: "Settings", items: settings }].flatMap((g) => g.items.map((i) => ({
      id: i.id, name: i.label, description: i.description, icon: i.icon, inSettings: g.title === "Settings", group: g.title, path: base + i.path, children: (i.children ?? []).map((c) => ({ id: c.id, name: c.label, path: base + c.path })),
    }))));
  }, [base, home, groups, settings, setNavSections]);

  // Longest matching path wins, so a detail page highlights its own section only.
  const fits = (path?: string) => (path && (pathname === base + path || pathname.startsWith(`${base}${path}/`)) ? path.length : 0);
  const all = [home ?? HOME, ...groups.flatMap((g) => g.items), ...settings];
  const strength = (i: NavItem) => Math.max(fits(i.path), fits(i.section), ...(i.children ?? []).map((c) => fits(c.path)));
  const best = Math.max(...all.map(strength));
  const toLink = (i: NavItem): SidebarLink => {
    const bestChild = Math.max(0, ...(i.children ?? []).map((c) => fits(c.path)));
    return {
      id: i.id, label: i.label, icon: i.icon, href: base + i.path, active: best > 0 && strength(i) === best,
      // a single page needs no sub-menu
      children: (i.children?.length ?? 0) > 1 ? i.children!.map((c) => ({ id: c.id, label: c.label, icon: c.icon, href: base + c.path, active: bestChild > 0 && fits(c.path) === bestChild })) : undefined,
    };
  };

  const links = groups.map((g) => ({ title: g.title, items: g.items.map(toLink) }));
  const tabs = TABS.flatMap((id) => {
    const item = all.find((i) => i.id === id);
    return item ? [{ ...toLink(item), label: TAB_LABELS[id] ?? item.label }] : [];
  }).slice(0, 4);

  return (
    <PortalSidebar
      home={toLink(home ?? HOME)}
      groups={links}
      tabs={tabs}
      settings={settings.map(toLink)}
      moreFooter={(close) => <TeamLinks orgId={orgId} onOpen={close} />}
      action={isAdmin ? undefined : off?.includes("my-leaves") ? undefined : { label: "Apply Leave", icon: NavApply, href: `${base}/my-leaves?apply=1` }}
      orgName={ctx?.organization?.org_name?.trim() || profile.orgName}
    />
  );
}
