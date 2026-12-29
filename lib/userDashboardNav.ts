import type { ComponentType } from "react";
import {
  NavShiftAttendance,
  NavCalendar,
  NavAnalytics,
  NavTasks,
  NavTaskList,
  NavShiftSalary,
  NavChat,
  NavAssets,
  NavAttendance,
  NavDashboard,
  NavLeaves,
  NavExit,
  NavRules,
  NavTeams,
  NavPerson,
  NavPeople,
  NavTeamSettings,
  NavMeetings,
  NavSalary,
} from "@/components/portal-dashboard/kit/navIcons";

export type UserDashboardNavIcon = ComponentType<{ className?: string }>;

export type UserDashboardNavItem = {
  id: string;
  label: string;
  icon: UserDashboardNavIcon;
  href: string;
  description: string;
  keywords?: string[];
};

export const USER_DASHBOARD_NAV_ITEMS: UserDashboardNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: NavDashboard,
    href: "/user-dashboard/[org_id]/home",
    description: "Home overview & quick actions",
    keywords: ["home", "overview", "workspace"],
  },
  {
    id: "my-team",
    label: "My Team",
    icon: NavPeople,
    href: "/user-dashboard/[org_id]/my-team",
    description: "Your team, requests & team map",
    keywords: ["team", "members", "manager", "hierarchy", "map", "org chart"],
  },
  {
    id: "assets",
    label: "Assets",
    icon: NavAssets,
    href: "/user-dashboard/[org_id]/assets",
    description: "Your equipment, handovers & repair requests",
    keywords: ["assets", "asset handover", "inventory", "equipment", "laptop", "mouse", "repair", "replacement"],
  },
  {
    id: "my-leaves",
    label: "My Leaves",
    icon: NavLeaves,
    href: "/user-dashboard/[org_id]/my-leaves",
    description: "Apply & track leave requests",
    keywords: ["leave", "vacation", "pto", "apply leave"],
  },
  {
    id: "attendance-history",
    label: "Attendance History",
    icon: NavCalendar,
    href: "/user-dashboard/[org_id]/attendance-history",
    description: "Punch log & hours summary",
    keywords: ["attendance", "punch", "hours", "history"],
  },
  {
    id: "tasks-management",
    label: "Tasks",
    icon: NavTasks,
    href: "/user-dashboard/[org_id]/tasks-management",
    description: "Your task assignments",
    keywords: ["tasks", "projects", "assignments"],
  },
  {
    id: "meetings",
    label: "Meetings",
    icon: NavMeetings,
    href: "/user-dashboard/[org_id]/meetings",
    description: "Join your video meetings",
    keywords: ["meetings", "video", "call", "join"],
  },
  {
    id: "chat",
    label: "Chat",
    icon: NavChat,
    href: "/user-dashboard/[org_id]/sync-connection",
    description: "Messages with your team",
    keywords: ["chat", "messages", "sync"],
  },
  {
    id: "my-info",
    label: "My Info",
    icon: NavPerson,
    href: "/user-dashboard/[org_id]/my-info",
    description: "Your profile, contact & security",
    keywords: ["profile", "me", "account", "details", "employee code", "photo", "email", "phone", "password", "address"],
  },
  {
    id: "my-salary",
    label: "My Salary",
    icon: NavSalary,
    href: "/user-dashboard/[org_id]/my-salary",
    description: "Salary structure, PF & payslips",
    keywords: ["salary", "payslip", "pf", "provident fund", "pay", "ctc"],
  },
  {
    id: "shift-attendance",
    label: "Shift Attendance",
    icon: NavShiftAttendance,
    href: "/user-dashboard/[org_id]/shift-attendance",
    description: "Your attendance calculated from your shift",
    keywords: ["shift based attendance calculation", "weekly off", "roster", "timing"],
  },
  {
    id: "shift-salary",
    label: "Shift Salary",
    icon: NavShiftSalary,
    href: "/user-dashboard/[org_id]/shift-salary",
    description: "Your salary calculated from your shift",
    keywords: ["shift based salary calculation", "pay", "payslip"],
  },
  {
    id: "exit-process",
    label: "Exit Process",
    icon: NavExit,
    href: "/user-dashboard/[org_id]/exit-process",
    description: "Offboarding & exit requests",
    keywords: ["exit", "resign", "offboarding"],
  },
];

/** The feature HR can switch off for each item (server/config/accessCatalog.js). Items not listed are always there. */
const NAV_FEATURE: Record<string, string> = {
  "my-team": "my-team", assets: "my-assets", "my-leaves": "my-leaves", "attendance-history": "my-attendance", "tasks-management": "my-tasks", chat: "my-chat",
  "my-salary": "my-salary", "shift-attendance": "my-shift-attendance", "shift-salary": "my-shift-salary", "exit-process": "my-exit",
};
/** `off`: the switched-off features of the signed-in person, from useMyAccess. */
export const isNavItemOff = (id: string, off?: string[]) => Boolean(NAV_FEATURE[id] && off?.includes(NAV_FEATURE[id]));

/** Sidebar sections. Ids refer to USER_DASHBOARD_NAV_ITEMS; exit-process lives in the header settings menu instead. */
export const USER_SIDEBAR_GROUPS: { title: string; ids: string[] }[] = [
  { title: "Overview", ids: ["dashboard"] },
  { title: "Attendance", ids: ["attendance-history", "my-leaves"] },
  { title: "Work", ids: ["tasks-management", "my-team", "assets", "meetings", "chat"] },
  { title: "Account", ids: ["my-info", "my-salary"] },
  { title: "Shift based (beta)", ids: ["shift-attendance", "shift-salary"] },
];

/** Child links shown under a sidebar item and in the header while inside its route. */
/** `managers`: only shown to people who may change departments or teams. */
export const USER_NAV_CHILDREN: Record<string, { label: string; icon: UserDashboardNavIcon; href: string; managers?: boolean }[]> = {
  "attendance-history": [
    { label: "Daily records", icon: NavTaskList, href: "/user-dashboard/[org_id]/attendance-history" },
    { label: "Analytics", icon: NavAnalytics, href: "/user-dashboard/[org_id]/attendance-history/analytics" },
    { label: "Punch log", icon: NavAttendance, href: "/user-dashboard/[org_id]/attendance-history/punches" },
    { label: "Rules & policy", icon: NavRules, href: "/user-dashboard/[org_id]/attendance-history/rules" },
  ],
  "my-team": [
    { label: "Members", icon: NavPeople, href: "/user-dashboard/[org_id]/my-team" },
    { label: "Team map", icon: NavTeams, href: "/user-dashboard/[org_id]/my-team/map" },
    { label: "Manage teams", icon: NavTeamSettings, href: "/user-dashboard/[org_id]/my-team/manage", managers: true },
  ],
};

/** Phone tabs in order of importance; the first four that are switched on are shown, the rest is under More. */
export const USER_BOTTOM_TABS = [
  { id: "dashboard", label: "Home" },
  { id: "attendance-history", label: "Attendance" },
  { id: "my-leaves", label: "Leaves" },
  { id: "tasks-management", label: "Tasks" },
  { id: "chat", label: "Chat" },
  { id: "my-info", label: "My info" },
].flatMap(({ id, label }) => {
  const item = USER_DASHBOARD_NAV_ITEMS.find((i) => i.id === id);
  return item ? [{ ...item, label }] : [];
});

type NavIconTheme = {
  bg: string;
  text: string;
  activeBg: string;
  activeRing: string;
};

export const USER_NAV_ICON_THEMES: Record<string, NavIconTheme> = {
  dashboard: {
    bg: "bg-sky-50",
    text: "text-sky-600",
    activeBg: "bg-sky-100",
    activeRing: "ring-sky-200/80",
  },
  "my-team": {
    bg: "bg-violet-50",
    text: "text-violet-600",
    activeBg: "bg-violet-100",
    activeRing: "ring-violet-200/80",
  },
  assets: {
    bg: "bg-amber-50",
    text: "text-amber-600",
    activeBg: "bg-amber-100",
    activeRing: "ring-amber-200/80",
  },
  "my-leaves": {
    bg: "bg-fuchsia-50",
    text: "text-fuchsia-600",
    activeBg: "bg-fuchsia-100",
    activeRing: "ring-fuchsia-200/80",
  },
  "attendance-history": {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    activeBg: "bg-emerald-100",
    activeRing: "ring-emerald-200/80",
  },
  "tasks-management": {
    bg: "bg-purple-50",
    text: "text-purple-600",
    activeBg: "bg-purple-100",
    activeRing: "ring-purple-200/80",
  },
  meetings: {
    bg: "bg-violet-50",
    text: "text-violet-600",
    activeBg: "bg-violet-100",
    activeRing: "ring-violet-200/80",
  },
  chat: {
    bg: "bg-cyan-50",
    text: "text-cyan-600",
    activeBg: "bg-cyan-100",
    activeRing: "ring-cyan-200/80",
  },
  regularization: {
    bg: "bg-orange-50",
    text: "text-orange-600",
    activeBg: "bg-orange-100",
    activeRing: "ring-orange-200/80",
  },
  "comp-off": {
    bg: "bg-teal-50",
    text: "text-teal-600",
    activeBg: "bg-teal-100",
    activeRing: "ring-teal-200/80",
  },
  "my-info": {
    bg: "bg-sky-50",
    text: "text-sky-600",
    activeBg: "bg-sky-100",
    activeRing: "ring-sky-200/80",
  },
  "my-salary": {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    activeBg: "bg-emerald-100",
    activeRing: "ring-emerald-200/80",
  },
  "shift-attendance": {
    bg: "bg-violet-50",
    text: "text-violet-600",
    activeBg: "bg-violet-100",
    activeRing: "ring-violet-200/80",
  },
  "shift-salary": {
    bg: "bg-amber-50",
    text: "text-amber-600",
    activeBg: "bg-amber-100",
    activeRing: "ring-amber-200/80",
  },
  "exit-process": {
    bg: "bg-rose-50",
    text: "text-rose-600",
    activeBg: "bg-rose-100",
    activeRing: "ring-rose-200/80",
  },
};

const DEFAULT_USER_NAV_ICON_THEME: NavIconTheme = {
  bg: "bg-slate-50",
  text: "text-slate-600",
  activeBg: "bg-slate-100",
  activeRing: "ring-slate-200/80",
};

export function userNavIconTheme(id: string): NavIconTheme {
  return USER_NAV_ICON_THEMES[id] ?? DEFAULT_USER_NAV_ICON_THEME;
}

export function resolveUserDashboardHref(template: string, orgId: string): string {
  return template.replace("[org_id]", orgId);
}

export function userDashboardRouteActive(
  pathname: string | null,
  href: string,
): boolean {
  if (!pathname) return false;
  if (pathname === href) return true;
  return pathname.startsWith(`${href}/`);
}

export type UserFeatureSearchEntry = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: UserDashboardNavIcon;
};

export function buildUserFeatureSearchCatalog(orgId: string): UserFeatureSearchEntry[] {
  return USER_DASHBOARD_NAV_ITEMS.map((item) => ({
    id: item.id,
    title: item.label,
    subtitle: item.description,
    href: resolveUserDashboardHref(item.href, orgId),
    icon: item.icon,
  }));
}

export function filterUserFeatureSearchCatalog(
  catalog: UserFeatureSearchEntry[],
  query: string,
): UserFeatureSearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return catalog.filter((entry) => {
    const item = USER_DASHBOARD_NAV_ITEMS.find((n) => n.id === entry.id);
    const haystack = [
      entry.title,
      entry.subtitle,
      ...(item?.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q) || q.split(/\s+/).every((word) => haystack.includes(word));
  });
}

export function highlightUserSearchMatch(
  text: string,
  query: string,
): { text: string; match: boolean }[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return [{ text, match: false }];
  const parts: { text: string; match: boolean }[] = [];
  if (idx > 0) parts.push({ text: text.slice(0, idx), match: false });
  parts.push({ text: text.slice(idx, idx + q.length), match: true });
  if (idx + q.length < text.length) {
    parts.push({ text: text.slice(idx + q.length), match: false });
  }
  return parts;
}
