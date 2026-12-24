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
    <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-4 text-white shadow-[0_14px_30px_rgba(74,47,174,0.35)] sm:hidden">
      <span className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
      <span className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-[#8b5cf6]/30 blur-2xl" aria-hidden />

      <Link href={infoHref} aria-label="View my info" className="relative flex items-center gap-3.5">
        <span className="relative shrink-0">
          <UserAvatar name={name} image={image} loading={imageLoading} className="h-[55px] w-[55px] rounded-[20px] text-[23.5px] ring-2 ring-white/70" />
          <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[#3d2894] ${checkedIn ? "bg-[#22d38a]" : "bg-slate-300"}`} title={checkedIn ? "Checked in" : "Not checked in"} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] leading-5 text-[#d9d2fa]">{greeting}</span>
          <span className="block truncate text-[17.5px] font-bold leading-7 tracking-[-0.03em]">{name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] leading-5 text-[#e6e0ff]">
            <span className="capitalize">{code} · {role}</span>
            <span className="rounded-full bg-[#22d38a]/25 px-2 font-semibold text-[#a5f5cf]">{status}</span>
          </span>
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px]" aria-hidden><FaChevronRight /></span>
      </Link>

      <div className="relative mt-4 flex items-center gap-4 rounded-[20px] bg-white/10 p-3.5 ring-1 ring-white/15">
        <Ring value={rate} size={92} stroke={9} color="#2fe39b" track="rgba(255,255,255,0.18)">
          <b className="block text-[16px] leading-5 tracking-[-0.03em] tabular-nums">{rate}%</b>
          <span className="block text-[10px] leading-3 text-[#d9d2fa]">this month</span>
        </Ring>
        <dl className="min-w-0 flex-1 space-y-2">
          {facts.map((f) => (
            <div key={f.k} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[12px]" aria-hidden>{f.icon}</span>
              <div className="min-w-0">
                <dt className="text-[11px] leading-[14px] text-[#d9d2fa]">{f.k}</dt>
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
    { href: `${base}/my-leaves?apply=1`, label: "Apply leave", icon: <FaPaperPlane />, tile: "from-[#8b5cf6] to-[#5a34cb]" },
    { href: `${base}/tasks-management`, label: "Tasks", icon: <FaClipboardCheck />, tile: "from-[#ffae45] to-[#f97316]" },
    { href: `${base}/my-team`, label: "My team", icon: <FaUsers />, tile: "from-[#4aa8ff] to-[#0b62c8]" },
    { href: `${base}/sync-connection`, label: "Chat", icon: <FaCommentDots />, tile: "from-[#22c98d] to-[#0b8f50]" },
  ];
  return (
    <nav className="hrms-card grid grid-cols-4 gap-1 p-3 sm:hidden" aria-label="Shortcuts">
      {items.map((i) => (
        <Link key={i.label} href={i.href} className="flex flex-col items-center gap-1.5 rounded-2xl py-1 text-center transition active:scale-95">
          <span className={`flex h-10 w-10 items-center justify-center rounded-[17px] bg-gradient-to-br text-[16.5px] text-white shadow-[0_5px_12px_rgba(60,40,140,0.22)] ${i.tile}`} aria-hidden>{i.icon}</span>
          <span className="text-[11.5px] font-medium leading-4">{i.label}</span>
        </Link>
      ))}
    </nav>
  );
}

const LEAVE_COLORS = ["#7145e2", "#1487f5", "#0dbb85", "#fba806", "#fb3358"];

export function MobileLeaveRings({ leaves }: { leaves: LeaveBalance[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:hidden">
      {leaves.map((l, i) => (
        <li key={l.leave_type_id} className="flex min-w-0 flex-col items-center text-center">
          <Ring value={l.total_leaves ? (l.remaining_leaves / l.total_leaves) * 100 : 0} size={76} stroke={8} color={LEAVE_COLORS[i % LEAVE_COLORS.length]} track="#e9e4f2">
            <b className="block text-[16.5px] leading-5 tabular-nums">{l.remaining_leaves}</b>
            <span className="block text-[10.5px] leading-3 text-[#4a4d78]">of {l.total_leaves}</span>
          </Ring>
          <span className="mt-2 text-[11.5px] font-semibold leading-4">{l.leave_type_name}</span>
          <span className="text-[11px] leading-4 text-[#4a4d78]">{l.used_leaves} used</span>
        </li>
      ))}
    </ul>
  );
}
