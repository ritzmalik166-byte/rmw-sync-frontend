import type { ComponentType } from "react";
import { BiSolidUserPlus, BiTask } from "react-icons/bi";
import {
  MdAdminPanelSettings,
  MdEvent,
  MdFactCheck,
  MdHistory,
  MdHome,
  MdOutlineChat,
  MdOutlineEventNote,
  MdOutlineManageAccounts,
  MdPayments,
  MdSchedule,
  MdSpaceDashboard,
  MdVpnKey,
  MdWifi,
} from "react-icons/md";
import { Package } from "lucide-react";
import {
  organizationHasParentFeature,
  organizationHasSubFeature,
  type OrgFeatureGroup,
} from "@/lib/orgFeatureAccess";

export type ManagementNavIcon = ComponentType<{ className?: string }>;

export type ManagementNavTile = {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: ManagementNavIcon;
  requiredFeature?: string;
  requiredFeatureAny?: string[];
  parentFeatureKey?: string;
  subFeatureId?: string;
};

type NavTemplate = Omit<ManagementNavTile, "href"> & {
  path: string;
};

function dashboardPath(orgId: string | number, suffix: string): string {
  const base = `/dashboard/${encodeURIComponent(String(orgId))}`;
  return suffix.startsWith("/") ? `${base}${suffix}` : `${base}/${suffix}`;
}

function templatesForOrg(orgId: string | number): NavTemplate[] {
  return [
    {
      id: "home",
      label: "Home",
      description: "Organization overview",
      path: "/home",
      icon: MdHome,
      requiredFeature: "get-organization-info",
    },
    {
      id: "manage-employees",
      label: "Manage employees",
      description: "Employee directory",
      path: "/organization-employees/manage-employees",
      icon: BiSolidUserPlus,
      requiredFeature: "employee-management",
      parentFeatureKey: "employee-management",
      subFeatureId: "manage-employee",
    },
    {
      id: "employee-onboarding",
      label: "New hires",
      description: "Onboarding pipeline",
      path: "/organization-employees/employee-onboarding",
      icon: BiSolidUserPlus,
      requiredFeature: "employee-management",
      parentFeatureKey: "employee-management",
      subFeatureId: "employee-onboarding",
    },
    {
      id: "background-verification",
      label: "Background verification",
      description: "Verification queue",
      path: "/organization-employees/background-verification",
      icon: BiSolidUserPlus,
      requiredFeature: "employee-management",
      parentFeatureKey: "employee-management",
      subFeatureId: "background-verification",
    },
    {
      id: "manage-employee-leaves",
      label: "Manage employee leaves",
      description: "Review leave requests",
      path: "/organization-employees/manage-employee-leaves",
      icon: MdOutlineEventNote,
      requiredFeature: "employee-management",
      parentFeatureKey: "employee-management",
      subFeatureId: "employee-leave-management",
    },
    {
      id: "team-management",
      label: "Teams & departments",
      description: "Departments, managers, teams and the map",
      path: "/organization-employees/manage-teams",
      icon: BiSolidUserPlus,
      requiredFeature: "employee-management",
      parentFeatureKey: "employee-management",
      subFeatureId: "team-management",
    },
    {
      id: "organization-roles",
      label: "Roles & designations",
      description: "Roles, job titles and who holds them",
      path: "/organization-employees/roles-designations",
      icon: MdAdminPanelSettings,
      requiredFeatureAny: ["employees-roles-management", "organization-roles"],
    },
    {
      id: "manage-organization-features",
      label: "Feature access",
      description: "Who can open which feature",
      path: "/organization-features/manage-organization-features",
      icon: MdVpnKey,
      requiredFeature: "employees-features-management",
      parentFeatureKey: "employees-features-management",
      subFeatureId: "manage-organization-features",
    },
    {
      id: "manage-assigned-dashboards",
      label: "Dashboards",
      description: "Which dashboard each person opens",
      path: "/dashboard-management/manage-assigned-dashboards",
      icon: MdSpaceDashboard,
      requiredFeature: "dashboard-management",
      parentFeatureKey: "dashboard-management",
      subFeatureId: "manage-assigned-dashboards",
    },
    {
      id: "manage-company-shifts",
      label: "Shifts",
      description: "Working days, hours and who works them",
      path: "/organization-settings/manage-company-shifts",
      icon: MdSchedule,
      requiredFeature: "company-shift-management",
      parentFeatureKey: "company-shift-management",
      subFeatureId: "manage-shifts",
    },
    {
      id: "organization-holidays",
      label: "Company holidays",
      description: "Holiday calendar",
      path: "/organization-settings/organization-holidays",
      icon: MdEvent,
      requiredFeature: "company-holiday-management",
      parentFeatureKey: "company-holiday-management",
      subFeatureId: "manage-holidays",
    },
    {
      id: "manage-attendance",
      label: "Manage attendance",
      description: "Org attendance records",
      path: "/attendance-management/manage-attendance",
      icon: MdFactCheck,
      requiredFeature: "company-attendance-management",
      parentFeatureKey: "company-attendance-management",
      subFeatureId: "manage-attendances",
    },
    {
      id: "punch-locations",
      label: "Punch locations",
      description: "Where people may punch with the app or website",
      path: "/attendance-management/punch-locations",
      icon: MdFactCheck,
      requiredFeature: "company-attendance-management",
      parentFeatureKey: "company-attendance-management",
      subFeatureId: "punch-locations",
    },
    {
      id: "manage-leave-types",
      label: "Manage leave types",
      description: "Leave policies",
      path: "/organization-leave/manage-leave-types",
      icon: MdOutlineEventNote,
      requiredFeature: "company-leave-management",
      parentFeatureKey: "company-leave-management",
      subFeatureId: "manage-leave-types",
    },
    {
      id: "manage-employee-salary",
      label: "Manage salary",
      description: "Payroll & compensation",
      path: "/organization-payroll-management/manage-employee-salary",
      icon: MdPayments,
      requiredFeature: "payroll-management",
      parentFeatureKey: "payroll-management",
      subFeatureId: "manage-salary",
    },
    {
      id: "sandwich-policy",
      label: "Sandwich policy",
      description: "Weekly offs and holidays next to an absence",
      path: "/organization-payroll-management/sandwich-policy",
      icon: MdOutlineEventNote,
      requiredFeature: "payroll-management",
      parentFeatureKey: "payroll-management",
      subFeatureId: "sandwich-policy",
    },
    {
      id: "manage-employees-tasks",
      label: "Employee tasks",
      description: "Task overview",
      path: "/tasks-management/manage-employees-tasks",
      icon: BiTask,
      requiredFeature: "task-management",
      parentFeatureKey: "task-management",
      subFeatureId: "manage-employees-tasks",
    },
    {
      id: "assign-task-to-employees",
      label: "Assign tasks",
      description: "Delegate work",
      path: "/tasks-management/assign-task-to-employees",
      icon: BiTask,
      requiredFeature: "task-management",
      parentFeatureKey: "task-management",
      subFeatureId: "assign-task-to-employees",
    },
    {
      id: "manage-organization-information",
      label: "Organization info",
      description: "Company profile, addresses & office IPs",
      path: "/organization-settings/manage-organization-information",
      icon: MdOutlineManageAccounts,
      requiredFeatureAny: ["manage-organization-information", "company-ip-addresses-management"],
    },
    {
      id: "my-attendance-history",
      label: "My attendance",
      description: "Your punch history",
      path: "/my-attendance-history",
      icon: MdHistory,
    },
    {
      id: "my-leaves",
      label: "My leaves",
      description: "Apply and track your leave",
      path: "/my-leaves",
      icon: MdOutlineEventNote,
    },
    {
      id: "my-salary",
      label: "My salary",
      description: "Your own payslips and PF, behind your password",
      path: "/my-salary",
      icon: MdPayments,
    },
    {
      id: "my-info",
      label: "My profile",
      description: "Your details, contact and password",
      path: "/my-info",
      icon: MdOutlineManageAccounts,
    },
    {
      id: "sync-connection",
      label: "Chat",
      description: "Messages & calls",
      path: "/sync-connection",
      icon: MdOutlineChat,
    },
    {
      id: "asset-handover",
      label: "Asset Management",
      description: "Assign, hand over & tickets",
      path: "/asset-management",
      icon: Package,
    },
  ];
}

export function buildManagementDashboardNavTiles(
  orgId: string | number,
): ManagementNavTile[] {
  return templatesForOrg(orgId).map((item) => ({
    id: item.id,
    label: item.label,
    description: item.description,
    href: dashboardPath(orgId, item.path),
    icon: item.icon,
    requiredFeature: item.requiredFeature,
    requiredFeatureAny: item.requiredFeatureAny,
    parentFeatureKey: item.parentFeatureKey,
    subFeatureId: item.subFeatureId,
  }));
}

export function filterManagementNavTiles(
  tiles: ManagementNavTile[],
  groups: OrgFeatureGroup[],
  isAdmin: boolean,
): ManagementNavTile[] {
  if (isAdmin) return tiles;

  return tiles.filter((tile) => {
    if (!tile.requiredFeature && !tile.requiredFeatureAny?.length) {
      return true;
    }

    const matchedParentSlug = tile.requiredFeatureAny?.length
      ? tile.requiredFeatureAny.find((slug) =>
          organizationHasParentFeature(groups, slug),
        )
      : tile.requiredFeature;

    const canSeeParent = tile.requiredFeatureAny?.length
      ? Boolean(matchedParentSlug)
      : organizationHasParentFeature(groups, tile.requiredFeature);

    if (!canSeeParent) return false;

    if (!tile.subFeatureId || !tile.parentFeatureKey) return true;

    return organizationHasSubFeature(
      groups,
      matchedParentSlug || tile.parentFeatureKey,
      tile.subFeatureId,
    );
  });
}

export function managementRouteActive(
  pathname: string | null,
  href: string,
): boolean {
  if (!pathname) return false;
  if (pathname === href) return true;
  return pathname.startsWith(`${href}/`);
}

export type HomeFeatureGroup = {
  id: string;
  label: string;
  description: string;
  icon: ManagementNavIcon;
  items: ManagementNavTile[];
};

const PARENT_GROUP_META: Record<
  string,
  { label: string; description: string; icon: ManagementNavIcon }
> = {
  "employee-management": {
    label: "Employee",
    description: "Hiring, roster, teams & leave",
    icon: BiSolidUserPlus,
  },
  "employees-features-management": {
    label: "Features access",
    description: "Organization feature control",
    icon: MdVpnKey,
  },
  "dashboard-management": {
    label: "Dashboards",
    description: "Assign dashboards to staff",
    icon: MdSpaceDashboard,
  },
  "company-ip-addresses-management": {
    label: "IP addresses",
    description: "Office network allowlist",
    icon: MdWifi,
  },
  "company-shift-management": {
    label: "Shifts",
    description: "Shift templates & schedules",
    icon: MdSchedule,
  },
  "company-holiday-management": {
    label: "Holidays",
    description: "Company holiday calendar",
    icon: MdEvent,
  },
  "company-attendance-management": {
    label: "Attendance",
    description: "Organization attendance",
    icon: MdFactCheck,
  },
  "company-leave-management": {
    label: "Leave",
    description: "Leave types & policies",
    icon: MdOutlineEventNote,
  },
  "payroll-management": {
    label: "Payroll",
    description: "Salary & compensation",
    icon: MdPayments,
  },
  "task-management": {
    label: "Tasks",
    description: "Assign and track work",
    icon: BiTask,
  },
};

function humanizeFeatureKey(key: string): string {
  return key
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Group flat nav tiles into parent modules with sub-features for home UI. */
export function groupManagementNavTiles(
  tiles: ManagementNavTile[],
): HomeFeatureGroup[] {
  const parentBuckets = new Map<string, ManagementNavTile[]>();
  const standalone: ManagementNavTile[] = [];

  for (const tile of tiles) {
    if (tile.parentFeatureKey) {
      const list = parentBuckets.get(tile.parentFeatureKey) ?? [];
      list.push(tile);
      parentBuckets.set(tile.parentFeatureKey, list);
    } else {
      standalone.push(tile);
    }
  }

  const groups: HomeFeatureGroup[] = standalone.map((tile) => ({
    id: tile.id,
    label: tile.label,
    description: tile.description,
    icon: tile.icon,
    items: [tile],
  }));

  for (const [parentKey, items] of parentBuckets) {
    const meta = PARENT_GROUP_META[parentKey];
    const sorted = [...items].sort((a, b) => a.label.localeCompare(b.label));
    groups.push({
      id: parentKey,
      label: meta?.label ?? humanizeFeatureKey(parentKey),
      description: meta?.description ?? sorted[0]?.description ?? "",
      icon: meta?.icon ?? sorted[0]?.icon ?? MdHome,
      items: sorted,
    });
  }

  return groups.sort((a, b) => a.label.localeCompare(b.label));
}
