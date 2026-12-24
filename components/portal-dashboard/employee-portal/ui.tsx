"use client";

import type { ReactNode } from "react";
import { MdChevronLeft, MdChevronRight, MdRefresh, MdWarningAmber } from "react-icons/md";
import { MONTHS, STATUS_META, type AttendanceDay, type DayStatus, fmtDuration, fmtTime } from "@/lib/employeePortal";

export function Card({ title, subtitle, action, children, className = "", bodyClassName = "" }: {
  title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={`border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      {title || action ? (
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            {title ? <h2 className="text-[13.5px] font-semibold text-slate-900">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-[11.5px] text-slate-500">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

const TONES = {
  sky: "bg-sky-50 text-sky-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  violet: "bg-violet-50 text-violet-600",
  slate: "bg-slate-100 text-slate-600",
} as const;

export function StatCard({ label, value, hint, icon, tone = "sky" }: {
  label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: keyof typeof TONES;
}) {
  return (
    <div className="flex items-start gap-3 border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {icon ? <span className={`flex h-9 w-9 shrink-0 items-center justify-center text-xl ${TONES[tone]}`}>{icon}</span> : null}
      <div className="min-w-0">
        <p className="text-[11.5px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
        {hint ? <p className="mt-0.5 truncate text-[11.5px] text-slate-500">{hint}</p> : null}
      </div>
    </div>
  );
}

export function StatusBadge({ status, label }: { status: DayStatus; label?: string | null }) {
  const meta = STATUS_META[status] ?? STATUS_META.other;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {label || meta.label}
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function MonthSwitcher({ year, month, onChange, max }: {
  year: number; month: number; onChange: (year: number, month: number) => void; max?: { year: number; month: number };
}) {
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    onChange(d.getFullYear(), d.getMonth() + 1);
  };
  const atMax = max ? year * 12 + month >= max.year * 12 + max.month : false;
  const btn = "flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-30";
  return (
    <div className="inline-flex items-center gap-1 border border-slate-200 bg-white p-1 shadow-sm">
      <button type="button" className={btn} onClick={() => shift(-1)} aria-label="Previous month"><MdChevronLeft className="text-xl" /></button>
      <span className="min-w-[7.5rem] text-center text-sm font-semibold text-slate-800">{MONTHS[month - 1]} {year}</span>
      <button type="button" className={btn} onClick={() => shift(1)} disabled={atMax} aria-label="Next month"><MdChevronRight className="text-xl" /></button>
    </div>
  );
}

export function RefreshButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex h-9 items-center gap-2 border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
      <MdRefresh className={`text-lg ${loading ? "animate-spin" : ""}`} /> Refresh
    </button>
  );
}

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-28 animate-pulse bg-slate-200/60" />
      ))}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
      <MdWarningAmber className="mt-0.5 shrink-0 text-lg" />
      <div className="flex-1">{message}</div>
      {onRetry ? <button type="button" onClick={onRetry} className="font-semibold underline">Retry</button> : null}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">{children}</p>;
}

/** Month grid coloured by day status. */
export function MonthCalendar({ year, month, days, compact = false }: { year: number; month: number; days: AttendanceDay[]; compact?: boolean }) {
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday first
  const cells: (AttendanceDay | null)[] = [...Array(lead).fill(null), ...days];
  const size = compact ? "h-8 text-[11px]" : "h-10 text-[12px]";
  return (
    <div>
      <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase text-slate-400">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{compact ? d[0] : d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d, i) =>
          d ? (
            <div key={d.date}
              title={`${d.date} · ${STATUS_META[d.status].label}${d.check_in ? ` · In ${fmtTime(d.check_in)}` : ""}${d.check_out ? ` · Out ${fmtTime(d.check_out)}` : ""}${d.duration_min ? ` · ${fmtDuration(d.duration_min)}` : ""}${d.holiday_name ? ` · ${d.holiday_name}` : ""}`}
              className={`relative flex ${size} items-center justify-center font-semibold ${STATUS_META[d.status].cell}`}>
              {Number(d.date.slice(8))}
              {d.late_by_min > 0 ? <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-300 ring-1 ring-white" /> : null}
            </div>
          ) : <div key={`e${i}`} />,
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
        {(["present", "half_day", "absent", "weekly_off", "holiday"] as DayStatus[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 ${STATUS_META[s].dot}`} />{STATUS_META[s].label}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-300" />Late</span>
      </div>
    </div>
  );
}
