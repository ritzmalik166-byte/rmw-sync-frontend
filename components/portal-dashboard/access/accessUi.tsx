"use client";

import type { ReactNode } from "react";
import {
  FaAddressBook, FaBoxOpen, FaBuilding, FaBusinessTime, FaCalendarCheck, FaCalendarDays, FaClipboardList, FaClock, FaCoins, FaCommentDots, FaCube, FaGift, FaKey, FaLeaf,
  FaListCheck, FaLocationDot, FaMoneyBillWave, FaPuzzlePiece, FaRightFromBracket, FaSitemap, FaTableColumns, FaUmbrellaBeach, FaUser, FaUserCheck, FaUserPlus, FaUserShield, FaUserTie, FaUsers, FaWallet, FaWifi,
} from "react-icons/fa6";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";
import type { Category, Level } from "@/lib/featureAccess";

/** By feature id. A feature without one gets a puzzle piece, so a new feature needs nothing here. */
const ICONS: Record<string, SidebarIcon> = {
  "my-attendance": FaCalendarDays, "my-leaves": FaLeaf, "my-tasks": FaListCheck, "my-team": FaUsers, "my-assets": FaCube, "my-chat": FaCommentDots, "my-salary": FaWallet,
  "my-exit": FaRightFromBracket, "my-shift-attendance": FaBusinessTime, "my-shift-salary": FaCoins,
  "all-employees": FaAddressBook, "new-hires": FaUserPlus, "background-check": FaUserShield, "leave-requests": FaCalendarCheck, teams: FaSitemap, "all-tasks": FaClipboardList, "assign-tasks": FaUserCheck,
  attendance: FaCalendarDays, "punch-locations": FaLocationDot, "leave-types": FaUmbrellaBeach, shifts: FaClock, holidays: FaGift, payroll: FaMoneyBillWave, "asset-management": FaBoxOpen, organization: FaBuilding,
  "office-ips": FaWifi, roles: FaUserTie, "feature-access": FaKey, dashboards: FaTableColumns,
};
export function ServiceIcon({ id }: { id: string }) {
  const Icon = ICONS[id] ?? FaPuzzlePiece;
  return <Icon />;
}

export const CATEGORY = {
  employee: { name: "Employee dashboard", short: "Employee", icon: <FaUser />, tile: "bg-hr-success-soft text-hr-success-ink", pill: "bg-hr-success-soft text-hr-success-ink" },
  management: { name: "Management dashboard", short: "Management", icon: <FaTableColumns />, tile: "bg-hr-half-soft text-hr-primary", pill: "bg-hr-half-soft text-hr-primary" },
} satisfies Record<Category, { name: string; short: string; icon: ReactNode; tile: string; pill: string }>;

export const LEVEL_TEXT: Record<Level, { label: string; meaning: string }> = {
  view: { label: "View", meaning: "Can look, cannot change anything" },
  edit: { label: "Edit", meaning: "Can look, add and change, cannot delete" },
  full: { label: "Full", meaning: "Can do everything, also delete" },
};

export function DashboardPill({ type, small = false }: { type: Category; small?: boolean }) {
  const c = CATEGORY[type];
  return <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg font-semibold ${small ? "h-6 px-2 text-[11px]" : "h-7 px-2.5 text-[11.5px]"} ${c.pill}`}><span aria-hidden>{c.icon}</span>{small ? c.short : c.name}</span>;
}

/** An on/off switch. The visible part is small, the part to tap is 44px high. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange}
      className="group -my-2 flex h-10 w-[52px] shrink-0 items-center justify-end rounded-xl outline-none disabled:cursor-not-allowed disabled:opacity-50">
      <span className={`flex h-[26px] w-[46px] items-center rounded-full p-[3px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-hr-primary/50 group-focus-visible:ring-offset-2 ${on ? "bg-hr-primary" : "bg-hr-idle group-enabled:group-hover:bg-hr-idle"}`}>
        <span className={`h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

export function LevelPicker({ levels, value, onChange, max, disabled, label }: { levels: Level[]; value: Level; onChange: (l: Level) => void; /** Whether the signed-in person may give this level. */ max: (l: Level) => boolean; disabled?: boolean; label: string }) {
  return (
    <div role="radiogroup" aria-label={`What they can do in ${label}`} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-hr-fill p-1">
      {levels.map((l) => (
        <button key={l} type="button" role="radio" aria-checked={value === l} disabled={disabled || !max(l)} title={max(l) ? LEVEL_TEXT[l].meaning : "You do not have this yourself"} onClick={() => onChange(l)}
          className={`h-9 min-w-0 rounded-lg px-2 text-[12px] font-semibold transition disabled:cursor-not-allowed ${value === l ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted enabled:hover:bg-white disabled:opacity-45"}`}>
          {LEVEL_TEXT[l].label}
        </button>
      ))}
    </div>
  );
}
