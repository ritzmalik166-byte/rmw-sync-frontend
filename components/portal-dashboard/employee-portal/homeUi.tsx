"use client";

import type { ReactNode } from "react";
import { STATUS_META, type DayStatus } from "@/lib/employeePortal";

/** Building blocks for the illustrated employee home. Other portal pages keep using ./ui. */

export function HomeCard({ icon, iconClassName, title, subtitle, action, children, className = "", bodyClassName = "" }: {
  icon: ReactNode; iconClassName?: string; title: ReactNode; subtitle?: ReactNode; action?: ReactNode;
  children: ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={`hrms-card px-4 pb-4 pt-4 sm:px-[21px] ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-[#e9e0e6] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex shrink-0 items-center justify-center text-[17.5px] ${iconClassName ? `h-[33px] w-[33px] rounded-full ${iconClassName}` : "w-[26px]"}`} aria-hidden>
            {icon}
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold leading-6 tracking-[-0.03em]">{title}</h2>
            {subtitle ? <p className="text-[11.5px] leading-[18px] text-[#4a4d78]">{subtitle}</p> : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      <div className={`pt-3.5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

const STAT_TONES = {
  green: { card: "from-[#e8f8e8] to-[#d9f3e0] border-[#bfe6cb]", icon: "rounded-full bg-[#0b9a55] text-white text-[15px]" },
  orange: { card: "from-[#ffefdd] to-[#fee0c0] border-[#f8d3ab]", icon: "rounded-xl bg-[#ffdcb5] text-[#fb7a0a] text-[20px]" },
  blue: { card: "from-[#e8f2fe] to-[#d5e8fd] border-[#b7d5f7]", icon: "rounded-xl bg-[#cfe4fd] text-[#0b62c8] text-[21px]" },
  purple: { card: "from-[#f6ebfe] to-[#ead9fb] border-[#dcc6f3]", icon: "rounded-xl bg-[#e4d2fb] text-[#6b2fd0] text-[20px]" },
} as const;

export function HomeStat({ tone, icon, label, value, hint, art, artFloating = false }: {
  tone: keyof typeof STAT_TONES; icon: ReactNode; label: ReactNode; value: ReactNode; hint: ReactNode; art: string; artFloating?: boolean;
}) {
  const t = STAT_TONES[tone];
  return (
    <div className={`@container relative min-h-[111px] overflow-hidden rounded-[18px] border bg-gradient-to-br shadow-[0_5px_14px_rgba(88,70,140,0.1),inset_0_1px_0_#fff] ${t.card}`}>
      <img src={art} alt="" className={`pointer-events-none absolute right-2.5 top-3 h-[50px] w-auto @min-[230px]:right-2 @min-[230px]:top-auto @min-[230px]:h-[62px] @min-[340px]:right-4 @min-[340px]:h-[88px] ${artFloating ? "@min-[230px]:bottom-2 @min-[340px]:bottom-3" : "@min-[230px]:bottom-0"}`} />
      <div className="relative flex flex-col items-start gap-2.5 p-3.5 @min-[230px]:flex-row @min-[230px]:gap-3 @min-[230px]:py-[18px] @min-[230px]:pl-4 @min-[230px]:pr-[76px] @min-[340px]:pl-5 @min-[340px]:pr-[92px]">
        <span className={`flex h-[33px] w-[33px] shrink-0 items-center justify-center ${t.icon}`} aria-hidden>{icon}</span>
        <div className="min-w-0">
          <p className="whitespace-nowrap text-[11px] uppercase leading-[18px] text-[#23265a] @min-[230px]:text-[11.5px]">{label}</p>
          <p className="mt-0.5 whitespace-nowrap text-[22.5px] font-bold leading-9 tracking-[-0.03em] tabular-nums">{value}</p>
          <p className="mt-0.5 text-[11.5px] leading-[18px] tracking-[-0.01em] text-[#3b3f6b]">{hint}</p>
        </div>
      </div>
    </div>
  );
}

export function HomeStatus({ status }: { status: DayStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.other;
  const good = status === "present";
  return (
    <span className={`inline-flex h-6 items-center gap-2 rounded-lg px-2.5 text-[12.5px] font-semibold ${good ? "bg-[#c9ecd0] text-[#0a8a4a]" : meta.badge}`}>
      <span className={`h-2 w-2 rounded-full ${good ? "bg-[#0a9f55]" : meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function ProgressRing({ value, label }: { value: number; label?: string }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <svg viewBox="0 0 54 54" className="h-[48px] w-[48px] -rotate-90" role="img" aria-label={label ?? `${pct}% attendance this month`}>
      <circle cx="27" cy="27" r="21" fill="none" stroke="#c4e6d3" strokeWidth="9" />
      <circle cx="27" cy="27" r="21" fill="none" stroke="#0ba968" strokeWidth="9" pathLength={100} strokeDasharray={`${pct} 100`} />
    </svg>
  );
}

export function HomeEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-[#ddd3e2] py-8 text-center text-[12.5px] text-[#4a4d78]">{children}</p>;
}

export function HomeSkeleton() {
  const block = "animate-pulse rounded-[18px] bg-white/70";
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><div className={`h-[214px] ${block}`} /><div className={`h-[214px] ${block}`} /></div>
      <div className="grid gap-[14px] sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className={`h-[111px] ${block}`} />)}</div>
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><div className={`h-[315px] ${block}`} /><div className={`h-[315px] ${block}`} /></div>
    </div>
  );
}
