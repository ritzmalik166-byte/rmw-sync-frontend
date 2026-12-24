"use client";

import type { ReactNode } from "react";
import {
  FaAddressBook, FaBoxOpen, FaBuilding, FaBusinessTime, FaCalendarCheck, FaCalendarDays, FaClipboardList, FaClock, FaCoins, FaCommentDots, FaCube, FaGift, FaKey, FaLeaf,
  FaListCheck, FaMoneyBillWave, FaPuzzlePiece, FaRightFromBracket, FaSitemap, FaTableColumns, FaUmbrellaBeach, FaUser, FaUserCheck, FaUserPlus, FaUserShield, FaUserTie, FaUsers, FaWallet, FaWifi,
} from "react-icons/fa6";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";
import type { Category, Level } from "@/lib/featureAccess";

/** By feature id. A feature without one gets a puzzle piece, so a new feature needs nothing here. */
const ICONS: Record<string, SidebarIcon> = {
  "my-attendance": FaCalendarDays, "my-leaves": FaLeaf, "my-tasks": FaListCheck, "my-team": FaUsers, "my-assets": FaCube, "my-chat": FaCommentDots, "my-salary": FaWallet,
  "my-exit": FaRightFromBracket, "my-shift-attendance": FaBusinessTime, "my-shift-salary": FaCoins,
  "all-employees": FaAddressBook, "new-hires": FaUserPlus, "background-check": FaUserShield, "leave-requests": FaCalendarCheck, teams: FaSitemap, "all-tasks": FaClipboardList, "assign-tasks": FaUserCheck,
  attendance: FaCalendarDays, "leave-types": FaUmbrellaBeach, shifts: FaClock, holidays: FaGift, payroll: FaMoneyBillWave, "asset-management": FaBoxOpen, organization: FaBuilding,
  "office-ips": FaWifi, roles: FaUserTie, "feature-access": FaKey, dashboards: FaTableColumns,
};
export function ServiceIcon({ id }: { id: string }) {
  const Icon = ICONS[id] ?? FaPuzzlePiece;
  return <Icon />;
}

export const CATEGORY = {
  employee: { name: "Employee dashboard", short: "Employee", icon: <FaUser />, tile: "bg-[#d5f2de] text-[#0a7040]", pill: "bg-[#d5f2de] text-[#0a5c36]" },
  management: { name: "Management dashboard", short: "Management", icon: <FaTableColumns />, tile: "bg-[#ece5ff] text-[#5a34cb]", pill: "bg-[#ece5ff] text-[#4a2ab0]" },
} satisfies Record<Category, { name: string; short: string; icon: ReactNode; tile: string; pill: string }>;

export const LEVEL_TEXT: Record<Level, { label: string; meaning: string }> = {
  view: { label: "View", meaning: "Can look, cannot change anything" },
  edit: { label: "Edit", meaning: "Can look, add and change, cannot delete" },
  full: { label: "Full", meaning: "Can do everything, also delete" },
};

export function DashboardPill({ type, small = false }: { type: Category; small?: boolean }) {
  const c = CATEGORY[type];
  return <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg font-semibold ${small ? "h-6 px-2 text-[11.5px]" : "h-7 px-2.5 text-[12.5px]"} ${c.pill}`}><span aria-hidden>{c.icon}</span>{small ? c.short : c.name}</span>;
}

/** An on/off switch. The visible part is small, the part to tap is 44px high. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange}
      className="group -my-2 flex h-11 w-[52px] shrink-0 items-center justify-end rounded-xl outline-none disabled:cursor-not-allowed disabled:opacity-50">
      <span className={`flex h-[26px] w-[46px] items-center rounded-full p-[3px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-[#5a34cb]/50 group-focus-visible:ring-offset-2 ${on ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb]" : "bg-[#c3bcd3] group-enabled:group-hover:bg-[#aaa1c0]"}`}>
        <span className={`h-5 w-5 rounded-full bg-white shadow-[0_1px_4px_rgba(20,13,64,.35)] transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

export function LevelPicker({ levels, value, onChange, max, disabled, label }: { levels: Level[]; value: Level; onChange: (l: Level) => void; /** Whether the signed-in person may give this level. */ max: (l: Level) => boolean; disabled?: boolean; label: string }) {
  return (
    <div role="radiogroup" aria-label={`What they can do in ${label}`} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-[#ece5f5] p-1">
      {levels.map((l) => (
        <button key={l} type="button" role="radio" aria-checked={value === l} disabled={disabled || !max(l)} title={max(l) ? LEVEL_TEXT[l].meaning : "You do not have this yourself"} onClick={() => onChange(l)}
          className={`h-9 min-w-0 rounded-lg px-2 text-[13px] font-semibold transition disabled:cursor-not-allowed ${value === l ? "bg-white text-[#5a34cb] shadow-sm" : "text-[#4a4d78] enabled:hover:bg-white/60 disabled:opacity-45"}`}>
          {LEVEL_TEXT[l].label}
        </button>
      ))}
    </div>
  );
}

/** Two dashboards with switches and a key. */
export function AccessScene() {
  const shadow = { filter: "drop-shadow(0 6px 8px rgba(20,13,64,.3))" };
  const toggle = (x: number, y: number, on: boolean) => <g key={`${x}-${y}`}><rect x={x} y={y} width="26" height="14" rx="7" fill={on ? "#22c98d" : "#cfc4ee"} /><circle cx={on ? x + 19 : x + 7} cy={y + 7} r="5" fill="#fff" /></g>;
  return (
    <svg viewBox="0 0 240 170" className="h-auto w-[108px] min-[400px]:w-[128px] sm:w-[220px] lg:w-[250px]" aria-hidden>
      <ellipse cx="120" cy="160" rx="100" ry="8" fill="#140d40" opacity=".3" />
      <g transform="rotate(-7 74 96)" style={shadow}>
        <rect x="20" y="36" width="104" height="112" rx="15" fill="#e6f8ec" /><path d="M20 51a15 15 0 0 1 15-15h74a15 15 0 0 1 15 15v9H20z" fill="#22c98d" /><circle cx="35" cy="48" r="4" fill="#fff" /><rect x="45" y="45" width="40" height="6" rx="3" fill="#fff" opacity=".85" />
        {[74, 96, 118].map((y) => <rect key={y} x="32" y={y} width="42" height="8" rx="4" fill="#a9dcbb" />)}{toggle(86, 71, true)}{toggle(86, 93, true)}{toggle(86, 115, true)}
      </g>
      <g transform="rotate(6 160 92)" style={shadow}>
        <rect x="102" y="22" width="116" height="124" rx="16" fill="#fff" /><path d="M102 38a16 16 0 0 1 16-16h84a16 16 0 0 1 16 16v12H102z" fill="#5a34cb" /><circle cx="118" cy="36" r="4" fill="#ffb14d" /><rect x="128" y="33" width="46" height="6" rx="3" fill="#fff" opacity=".85" />
        {[64, 88, 112].map((y) => <rect key={y} x="115" y={y} width="50" height="9" rx="4.5" fill="#d9cff6" />)}{toggle(178, 61, true)}{toggle(178, 85, false)}{toggle(178, 109, true)}
      </g>
      <g transform="rotate(-28 120 140)" style={shadow}><circle cx="98" cy="140" r="16" fill="#ffb14d" /><circle cx="98" cy="140" r="6.5" fill="#4a2fae" /><path d="M113 136h44v8h-8v7h-8v-7h-28z" fill="#ffb14d" /></g>
      <circle cx="16" cy="28" r="5" fill="#ff8c6e" /><circle cx="228" cy="150" r="4" fill="#2fe39b" /><circle cx="96" cy="14" r="4" fill="#b9a5ff" />
    </svg>
  );
}
