"use client";

import { type AttendanceDay, type DayStatus, fmtDuration, fmtTime, isLateDay } from "@/lib/employeePortal";

type Kind = "present" | "late" | "half_day" | "leave" | "absent" | "weekly_off" | "holiday" | "today" | "none" | "upcoming";

const KIND: Record<Kind, { label: string; cell: string; chip: string; swatch: string }> = {
  present: { label: "Present", cell: "bg-hr-success-soft", chip: "text-hr-success-ink", swatch: "bg-hr-success" },
  late: { label: "Late", cell: "bg-hr-late-soft", chip: "text-hr-late-ink", swatch: "bg-hr-late" },
  half_day: { label: "Half day", cell: "bg-hr-half-soft", chip: "text-hr-half-ink", swatch: "bg-hr-half" },
  leave: { label: "Leave", cell: "bg-hr-leave-soft", chip: "text-hr-leave-ink", swatch: "bg-hr-leave" },
  absent: { label: "Absent", cell: "bg-hr-absent-soft", chip: "text-hr-absent-ink", swatch: "bg-hr-absent" },
  weekly_off: { label: "Weekly off", cell: "bg-hr-fill", chip: "text-hr-muted", swatch: "bg-hr-idle" },
  holiday: { label: "Holiday", cell: "bg-hr-fill", chip: "text-hr-ink", swatch: "bg-hr-navy" },
  today: { label: "Today", cell: "bg-white", chip: "text-hr-primary", swatch: "bg-hr-primary" },
  none: { label: "No record", cell: "bg-white", chip: "text-hr-muted", swatch: "bg-hr-idle" },
  upcoming: { label: "", cell: "bg-white", chip: "text-hr-muted", swatch: "bg-white" },
};

/** Late is shown as its own kind when the day was otherwise present. */
export function dayKind(d: AttendanceDay): Kind {
  const map: Partial<Record<DayStatus, Kind>> = {
    present: "present", half_day: "half_day", leave: "leave", absent: "absent", weekly_off: "weekly_off",
    holiday: "holiday", pending: "today", upcoming: "upcoming", no_record: "none", other: "none",
  };
  const k = map[d.status] ?? "none";
  if (k === "today" && d.check_in) return isLateDay(d) ? "late" : "present";
  return k === "present" && isLateDay(d) ? "late" : k;
}

const LEGEND: Kind[] = ["present", "late", "half_day", "leave", "absent", "weekly_off", "holiday"];

export default function AttendanceMonthCalendar({ year, month, days, onSelect, compact = false, allowFuture = false }: {
  year: number; month: number; days: AttendanceDay[]; onSelect?: (day: AttendanceDay) => void; compact?: boolean; allowFuture?: boolean;
}) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday first
  const cells: (AttendanceDay | null)[] = [...Array(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const counts = days.filter((d) => d.date <= todayStr).reduce<Record<string, number>>((acc, d) => {
    const k = dayKind(d);
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="text-hr-ink">
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] leading-4 text-hr-muted">
        {LEGEND.map((k) => <li key={k} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-[2px] ${KIND[k].swatch}`} aria-hidden />{KIND[k].label}<b className="font-semibold text-hr-ink">{counts[k] ?? 0}</b></li>)}
      </ul>
      <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-medium text-hr-muted sm:gap-1.5" aria-hidden>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pb-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const k = dayKind(d), meta = KIND[k], future = d.date > todayStr, clickable = Boolean(onSelect) && (allowFuture || (!future && k !== "upcoming"));
          return (
            <button key={d.date} type="button" disabled={!clickable} onClick={() => onSelect?.(d)} aria-label={`${Number(d.date.slice(8))}, ${d.holiday_name || meta.label || "Upcoming"}`}
              className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg p-1 text-center transition-shadow sm:items-start sm:justify-start sm:px-2 sm:py-1.5 sm:text-left ${compact ? "sm:min-h-[54px]" : "sm:min-h-[78px]"} ${meta.cell} ${clickable ? "hover:shadow-[inset_0_0_0_2px_var(--color-hr-primary)]" : ""} ${d.date === todayStr ? "shadow-[inset_0_0_0_2px_var(--color-hr-primary)]" : ""}`}>
              <span className="flex w-full items-center justify-center gap-1 sm:justify-between">
                <span className={`text-[13px] font-semibold leading-4 ${k === "upcoming" ? "font-normal text-hr-muted" : ""}`}>{Number(d.date.slice(8))}</span>
                {isLateDay(d) && d.late_by_min ? <span className="text-[11px] font-semibold leading-4 text-hr-late-ink max-sm:hidden">+{d.late_by_min}m</span> : null}
              </span>
              <span className={`w-full truncate text-[11px] font-medium leading-4 max-sm:hidden ${meta.chip}`}>{d.holiday_name || meta.label}</span>
              <span className={`h-1 w-4 rounded-full sm:hidden ${k === "upcoming" ? "" : meta.swatch}`} aria-hidden />
              {d.check_in && !compact ? <span className="w-full truncate text-[11px] leading-4 text-hr-text max-md:hidden">{fmtTime(d.check_in)}{d.check_out ? ` – ${fmtTime(d.check_out)}` : ""}</span> : null}
              {d.duration_min && !compact ? <span className="text-[11px] leading-4 text-hr-muted max-lg:hidden">{fmtDuration(d.duration_min)}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
