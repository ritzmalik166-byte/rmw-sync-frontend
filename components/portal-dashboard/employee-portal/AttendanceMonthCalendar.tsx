"use client";

import { type AttendanceDay, type DayStatus, fmtDuration, fmtTime } from "@/lib/employeePortal";

type Kind = "present" | "late" | "half_day" | "leave" | "absent" | "weekly_off" | "holiday" | "today" | "none" | "upcoming";

const KIND: Record<Kind, { label: string; cell: string; chip: string; swatch: string }> = {
  present: { label: "Present", cell: "bg-emerald-50 border-emerald-200", chip: "text-emerald-700", swatch: "bg-emerald-500" },
  late: { label: "Late", cell: "bg-amber-50 border-amber-300", chip: "text-amber-700", swatch: "bg-amber-500" },
  half_day: { label: "Half day", cell: "bg-orange-50 border-orange-200", chip: "text-orange-700", swatch: "bg-orange-400" },
  leave: { label: "Leave", cell: "bg-sky-50 border-sky-200", chip: "text-sky-700", swatch: "bg-sky-500" },
  absent: { label: "Absent", cell: "bg-rose-50 border-rose-200", chip: "text-rose-700", swatch: "bg-rose-500" },
  weekly_off: { label: "Weekly off", cell: "bg-slate-50 border-slate-200", chip: "text-slate-500", swatch: "bg-slate-300" },
  holiday: { label: "Holiday", cell: "bg-violet-50 border-violet-200", chip: "text-violet-700", swatch: "bg-violet-500" },
  today: { label: "Today", cell: "bg-white border-[#008CD3] ring-1 ring-[#008CD3]", chip: "text-[#0077B6]", swatch: "bg-[#008CD3]" },
  none: { label: "No record", cell: "bg-white border-slate-200", chip: "text-slate-400", swatch: "bg-slate-200" },
  upcoming: { label: "", cell: "bg-white border-dashed border-slate-200", chip: "text-slate-300", swatch: "bg-white" },
};

/** Late is shown as its own kind when the day was otherwise present. */
export function dayKind(d: AttendanceDay): Kind {
  const map: Partial<Record<DayStatus, Kind>> = {
    present: "present", half_day: "half_day", leave: "leave", absent: "absent", weekly_off: "weekly_off",
    holiday: "holiday", pending: "today", upcoming: "upcoming", no_record: "none", other: "none",
  };
  const k = map[d.status] ?? "none";
  if (k === "today" && d.check_in) return d.late_by_min > 0 ? "late" : "present";
  return k === "present" && d.late_by_min > 0 ? "late" : k;
}

const LEGEND: Kind[] = ["present", "late", "half_day", "leave", "absent", "weekly_off", "holiday"];

export default function AttendanceMonthCalendar({ year, month, days, onSelect, compact = false }: {
  year: number; month: number; days: AttendanceDay[]; onSelect?: (day: AttendanceDay) => void; compact?: boolean;
}) {
  const cellH = compact ? "min-h-[50px]" : "min-h-[74px]";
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
    <div>
      <div className="mb-4 grid grid-cols-4 gap-px border border-slate-200 bg-slate-200 sm:grid-cols-7">
        {LEGEND.map((k) => (
          <div key={k} className="flex items-center gap-2 bg-white px-3 py-2">
            <span className={`h-2.5 w-2.5 ${KIND[k].swatch}`} />
            <span className="text-[11.5px] text-slate-500">{KIND[k].label}</span>
            <span className="ml-auto text-[13px] font-semibold tabular-nums text-slate-900">{counts[k] ?? 0}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 border-l border-t border-slate-200 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="border-b border-r border-slate-200 bg-slate-50 py-2">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 border-l border-slate-200">
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} className={`${cellH} border-b border-r border-slate-200 bg-slate-50/50`} />;
          const k = dayKind(d);
          const meta = KIND[k];
          const future = d.date > todayStr;
          const clickable = Boolean(onSelect) && !future && k !== "upcoming";
          return (
            <button key={d.date} type="button" disabled={!clickable} onClick={() => clickable && onSelect?.(d)}
              title={clickable ? "Click to request regularization for this day" : undefined}
              className={`group relative flex ${cellH} flex-col items-start gap-0.5 border-b border-r border-slate-200 p-1.5 text-left transition sm:p-2 ${clickable ? "hover:z-10 hover:shadow-[inset_0_0_0_1px_#008CD3]" : "cursor-default"} ${future && k !== "upcoming" ? "opacity-60" : ""}`}>
              <span className={`absolute inset-[3px] -z-0 border ${meta.cell}`} />
              <span className="relative flex w-full items-center justify-between">
                <span className={`text-[12.5px] font-semibold tabular-nums ${k === "upcoming" ? "text-slate-300" : "text-slate-800"}`}>{Number(d.date.slice(8))}</span>
                {d.late_by_min > 0 ? <span className="bg-amber-500 px-1 text-[9.5px] font-bold uppercase leading-4 text-white">+{d.late_by_min}m</span> : null}
              </span>
              <span className={`relative hidden text-[10.5px] font-semibold sm:block ${meta.chip}`}>{d.holiday_name || meta.label}</span>
              {d.check_in && !compact ? (
                <span className="relative hidden text-[10.5px] tabular-nums text-slate-500 md:block">
                  {fmtTime(d.check_in)}{d.check_out ? ` – ${fmtTime(d.check_out)}` : ""}
                </span>
              ) : null}
              {d.duration_min && !compact ? <span className="relative hidden text-[10px] text-slate-400 lg:block">{fmtDuration(d.duration_min)}</span> : null}
              <span className={`relative mt-auto h-1 w-full sm:hidden ${meta.swatch}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
