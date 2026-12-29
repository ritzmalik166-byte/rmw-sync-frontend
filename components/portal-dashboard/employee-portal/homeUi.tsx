"use client";

import type { ReactNode } from "react";
import { STATUS_META, type DayStatus } from "@/lib/employeePortal";

/** Cards and small parts used across the dashboards, on the colours of the kit. */

export function HomeCard({ icon, iconClassName, title, subtitle, action, children, className = "", bodyClassName = "" }: {
  icon: ReactNode; iconClassName?: string; title: ReactNode; subtitle?: ReactNode; action?: ReactNode;
  children: ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={`hrms-card min-w-0 px-4 py-4 text-hr-ink sm:px-5 ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[15px] ${iconClassName ?? ""} !bg-hr-fill !text-hr-text`} aria-hidden>{icon}</span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-5">{title}</h2>
            {subtitle ? <p className="text-[12px] leading-4 text-hr-muted">{subtitle}</p> : null}
          </div>
        </div>
        {action ? <div className="min-w-0 max-w-full shrink-0">{action}</div> : null}
      </header>
      <div className={`pt-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

const STAT_TONES = {
  green: "bg-hr-success-soft text-hr-success-ink", orange: "bg-hr-late-soft text-hr-late-ink", blue: "bg-hr-half-soft text-hr-half-ink", red: "bg-hr-absent-soft text-hr-absent-ink", purple: "bg-hr-leave-soft text-hr-leave-ink",
} as const;

/** One number with an icon. The kit's StatCard is the same card with a share bar. */
export function HomeStat({ tone, icon, label, value, hint }: { tone: keyof typeof STAT_TONES; icon: ReactNode; label: ReactNode; value: ReactNode; hint: ReactNode }) {
  return (
    <div className="hrms-card flex min-w-0 items-start justify-between gap-2 px-3.5 py-4 text-hr-ink sm:px-[18px]">
      <div className="min-w-0">
        <p className="text-[13px] leading-4 text-hr-muted">{label}</p>
        <p className="mt-1 text-[24px] font-semibold leading-8">{value}</p>
        <p className="mt-0.5 text-[12px] leading-4 text-hr-muted">{hint}</p>
      </div>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[16px] sm:h-11 sm:w-11 sm:text-[18px] ${STAT_TONES[tone]}`} aria-hidden>{icon}</span>
    </div>
  );
}

export function HomeStatus({ status }: { status: DayStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.other;
  const good = status === "present";
  return (
    <span className={`inline-flex h-6 items-center rounded-xl px-2.5 text-[12px] font-semibold ${good ? "bg-hr-success-soft text-hr-success-ink" : meta.badge}`}>
            {meta.label}
    </span>
  );
}

export function ProgressRing({ value, label }: { value: number; label?: string }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <svg viewBox="0 0 54 54" className="h-[48px] w-[48px] -rotate-90" role="img" aria-label={label ?? `${pct}% attendance this month`}>
      <circle cx="27" cy="27" r="21" fill="none" stroke="var(--color-hr-track)" strokeWidth="9" />
      <circle cx="27" cy="27" r="21" fill="none" stroke="var(--color-hr-success)" strokeWidth="9" pathLength={100} strokeDasharray={`${pct} 100`} />
    </svg>
  );
}

export function HomeEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-hr-field py-8 text-center text-[12.5px] text-hr-muted">{children}</p>;
}

export function HomeSkeleton() {
  const block = "animate-pulse rounded-xl bg-white";
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><div className={`h-[214px] ${block}`} /><div className={`h-[214px] ${block}`} /></div>
      <div className="grid gap-[14px] sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className={`h-[111px] ${block}`} />)}</div>
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><div className={`h-[315px] ${block}`} /><div className={`h-[315px] ${block}`} /></div>
    </div>
  );
}
