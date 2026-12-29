"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FaCalendarDays, FaChevronRight, FaClipboardCheck, FaCommentDots, FaPaperPlane, FaRegCircleCheck, FaRegClock, FaUsers } from "react-icons/fa6";
import type { LeaveBalance } from "@/lib/employeePortal";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";

/** Phone-only pieces of the employee home (shown below the `sm` breakpoint). */

export function Ring({ value, size, stroke, color, track, children }: {
  value: number; size: number; stroke: number; color: string; track: string; children: ReactNode;
}) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  const r = (size - stroke) / 2;
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {pct > 0 ? <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} /> : null}
      </svg>
      <span className="relative text-center">{children}</span>
    </span>
  );
}

export function MobileHero({ greeting, name, image, imageLoading, code, role, status, checkedIn, shift, today, checkInTime, rate, infoHref }: {
  greeting: string; name: string; image: string | null; imageLoading: boolean; code: string; role: string; status: string;
  checkedIn: boolean; shift: string; today: string; checkInTime: string; rate: number; infoHref: string;
}) {
  const facts = [
    { k: "Shift", v: shift, icon: <FaRegClock /> },
    { k: "Today", v: today, icon: <FaCalendarDays /> },
    { k: "Checked in", v: checkInTime, icon: <FaRegCircleCheck /> },
  ];
  return (
    <section className="hrms-banner rounded-xl p-4 text-white sm:hidden">

      <Link href={infoHref} aria-label="View my info" className="relative flex items-center gap-3.5">
        <span className="relative shrink-0">
          <UserAvatar name={name} image={image} loading={imageLoading} className="h-[55px] w-[55px] rounded-xl text-[23.5px] ring-2 ring-white/70" />
          <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-hr-primary ${checkedIn ? "bg-hr-success" : "bg-hr-idle"}`} title={checkedIn ? "Checked in" : "Not checked in"} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] leading-5 text-hr-nav-text">{greeting}</span>
          <span className="block truncate text-[17.5px] font-semibold leading-7">{name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] leading-5 text-hr-nav-text">
            <span className="capitalize">{code} · {role}</span>
            <span className="rounded-full bg-hr-success/25 px-2 font-semibold text-hr-nav-text">{status}</span>
          </span>
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px]" aria-hidden><FaChevronRight /></span>
      </Link>

      <div className="relative mt-4 flex items-center gap-4 rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15">
        <Ring value={rate} size={92} stroke={9} color="var(--color-hr-gold)" track="rgba(255,255,255,0.18)">
          <b className="block text-[16px] leading-5 tabular-nums">{rate}%</b>
          <span className="block text-[11px] leading-3 text-hr-nav-text">this month</span>
        </Ring>
        <dl className="min-w-0 flex-1 space-y-2">
          {facts.map((f) => (
            <div key={f.k} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[12px]" aria-hidden>{f.icon}</span>
              <div className="min-w-0">
                <dt className="text-[11px] leading-[14px] text-hr-nav-text">{f.k}</dt>
                <dd className="truncate text-[12.5px] font-semibold leading-[18px] tabular-nums">{f.v}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Pages that are not in the bottom tab bar, one tap away. */
export function MobileShortcuts({ base }: { base: string }) {
  const items = [
    { href: `${base}/my-leaves?apply=1`, label: "Apply leave", icon: <FaPaperPlane />, tile: "bg-hr-leave" },
    { href: `${base}/tasks-management`, label: "Tasks", icon: <FaClipboardCheck />, tile: "bg-hr-late" },
    { href: `${base}/my-team`, label: "My team", icon: <FaUsers />, tile: "bg-hr-primary" },
    { href: `${base}/sync-connection`, label: "Chat", icon: <FaCommentDots />, tile: "bg-hr-success" },
  ];
  return (
    <nav className="hrms-card grid grid-cols-4 gap-1 p-3 sm:hidden" aria-label="Shortcuts">
      {items.map((i) => (
        <Link key={i.label} href={i.href} className="flex flex-col items-center gap-1.5 rounded-xl py-1 text-center transition active:scale-95">
          <span className={`flex h-10 w-10 items-center justify-center rounded-[17px] text-[16.5px] text-white ${i.tile}`} aria-hidden>{i.icon}</span>
          <span className="text-[11.5px] font-medium leading-4">{i.label}</span>
        </Link>
      ))}
    </nav>
  );
}

const LEAVE_COLORS = ["var(--color-hr-primary)", "var(--color-hr-leave)", "var(--color-hr-success)", "var(--color-hr-late)", "var(--color-hr-absent)"];

export function MobileLeaveRings({ leaves }: { leaves: LeaveBalance[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:hidden">
      {leaves.map((l, i) => (
        <li key={l.leave_type_id} className="flex min-w-0 flex-col items-center text-center">
          <Ring value={l.total_leaves ? (l.remaining_leaves / l.total_leaves) * 100 : 0} size={76} stroke={8} color={LEAVE_COLORS[i % LEAVE_COLORS.length]} track="var(--color-hr-track)">
            <b className="block text-[16.5px] leading-5 tabular-nums">{l.remaining_leaves}</b>
            <span className="block text-[11px] leading-3 text-hr-muted">of {l.total_leaves}</span>
          </Ring>
          <span className="mt-2 text-[11.5px] font-semibold leading-4">{l.leave_type_name}</span>
          <span className="text-[11px] leading-4 text-hr-muted">{l.used_leaves} used</span>
        </li>
      ))}
    </ul>
  );
}
