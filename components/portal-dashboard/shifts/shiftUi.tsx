"use client";

import type { ReactNode } from "react";
import { FaChevronLeft, FaChevronRight, FaFlask, FaTriangleExclamation } from "react-icons/fa6";
import { MONTHS, fmtDate } from "@/lib/employeePortal";
import { DAY_NAME, WEEK, type ShiftBrief, type UsedShift, type Weekday, clock, hours, offLabel, thisMonth } from "@/lib/shiftAttendance";

export const chip = "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11.5px] font-semibold";
export const SELECT = "h-10 min-w-0 rounded-xl border border-[#ddd3e8] bg-white px-3 text-[13px] text-[#0b0b4f] outline-none focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20";

/** The seven days: working days filled, weekly offs striped out. */
export function WeekStrip({ days }: { days: Weekday[] }) {
  return (
    <ul className="grid grid-cols-7 gap-1" aria-label={`Weekly off: ${offLabel(days)}`}>
      {WEEK.map((d) => {
        const on = days.includes(d);
        return (
          <li key={d} title={`${DAY_NAME[d]}: ${on ? "working day" : "weekly off"}`}
            className={`flex h-9 min-w-0 flex-col items-center justify-center rounded-lg text-[11px] font-semibold leading-4 ${on ? "bg-[#ece5ff] text-[#4a29b0]" : "border border-dashed border-[#f0b98a] bg-[#fff3e6] text-[#a84a00]"}`}>
            {d[0] + d.slice(1).toLowerCase()}{on ? null : <span className="text-[10px] font-medium leading-3">Off</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** The limits of a shift, in words. */
export function ShiftLimits({ shift }: { shift: ShiftBrief }) {
  const items = [["Late after", shift.rules.on_time_until], ["Half day after", shift.rules.late_until], ["Full day from", shift.rules.full_day_out]];
  return (
    <dl className="grid grid-cols-3 divide-x divide-[#e9e0ee] rounded-xl border border-[#e9e0ee] bg-white/70 py-2 text-center">
      {items.map(([k, v]) => <div key={k} className="flex min-w-0 flex-col-reverse px-1"><dt className="text-[11px] leading-4 text-[#4a4d78]">{k}</dt><dd className="text-[12.5px] font-bold leading-5 tabular-nums">{clock(v)}</dd></div>)}
    </dl>
  );
}

const SOURCE = { employee: "Own shift", department: "Department shift", default: "No shift set" } as const;

/** The shift (or shifts, when it changed) a month was judged by. */
export function UsedShifts({ shifts }: { shifts: UsedShift[] }) {
  return (
    <div className="space-y-4">
      {shifts.map((s) => (
        <div key={s.id ?? 0} className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0"><p className="text-[13.5px] font-bold leading-5 [overflow-wrap:anywhere]">{s.shift_name}</p><p className="text-[12.5px] leading-5 text-[#4a4d78] tabular-nums">{hours(s)}</p></div>
            <span className={`${chip} ${s.source === "default" ? "bg-[#ffe6c4] text-[#94480a]" : "bg-[#ece5ff] text-[#4a29b0]"}`}>{SOURCE[s.source]}</span>
          </div>
          <WeekStrip days={s.working_days} />
          <ShiftLimits shift={s} />
          {shifts.length > 1 ? <p className="text-[11.5px] text-[#4a4d78]">From {fmtDate(s.from)}</p> : null}
          {s.source === "default" ? <p className="text-[11.5px] leading-[18px] text-[#7a3a00]">HR has not set a shift for these days, so the company&apos;s standard hours are used.</p> : null}
        </div>
      ))}
    </div>
  );
}

/** One month back or forward, never past the current one. */
export function MonthStepper({ year, month, onChange }: { year: number; month: number; onChange: (p: { year: number; month: number }) => void }) {
  const now = thisMonth();
  const step = (by: number) => { const d = new Date(year, month - 1 + by, 1); onChange({ year: d.getFullYear(), month: d.getMonth() + 1 }); };
  const btn = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11.5px] text-[#5a34cb] transition hover:bg-[#ece5ff] disabled:opacity-35";
  return (
    <div role="group" aria-label="Choose month" className="flex h-10 items-center rounded-xl bg-white p-1 text-[#0b0b4f] max-sm:flex-1">
      <button type="button" className={btn} onClick={() => step(-1)} aria-label="Previous month"><FaChevronLeft aria-hidden /></button>
      <span className="min-w-[84px] flex-1 whitespace-nowrap text-center text-[13px] font-bold tabular-nums" aria-live="polite">{MONTHS[month - 1]} {year}</span>
      <button type="button" className={btn} onClick={() => step(1)} disabled={year * 12 + month >= now.year * 12 + now.month} aria-label="Next month"><FaChevronRight aria-hidden /></button>
    </div>
  );
}

export const TestTag = () => <><FaFlask className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Testing, not used for pay yet</>;

export const HeroArt = ({ src }: { src: string }) => <img src={src} alt="" className="h-auto max-h-[96px] w-auto max-w-[96px] sm:max-h-[150px] sm:max-w-[220px]" />;

export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#f8d3ab] bg-[#fff3e2] px-4 py-3 text-[12.5px] leading-5 text-[#7a3a00]">
      <FaTriangleExclamation className="shrink-0 text-[#d95f00]" aria-hidden /><div className="min-w-0 flex-1 basis-[220px]">{children}</div>{action}
    </div>
  );
}

/** Small coloured numbers in a row that wraps on phones. */
export function Tiles({ items }: { items: { k: string; v: ReactNode; tone: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4 xl:grid-cols-8">
      {items.map((x) => (
        <div key={x.k} className={`flex min-w-0 flex-col-reverse justify-end rounded-2xl px-3 py-2.5 ${x.tone}`}>
          <dt className="text-[11.5px] leading-4 text-[#23265a]">{x.k}</dt><dd className="truncate text-[17px] font-bold leading-7 tracking-[-0.02em] tabular-nums">{x.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Loading = () => <div className="space-y-4" aria-busy="true" aria-label="Loading"><div className="h-[200px] animate-pulse rounded-[26px] bg-white/70" /><div className="h-24 animate-pulse rounded-[18px] bg-white/70" /><div className="h-80 animate-pulse rounded-[18px] bg-white/70" /></div>;
