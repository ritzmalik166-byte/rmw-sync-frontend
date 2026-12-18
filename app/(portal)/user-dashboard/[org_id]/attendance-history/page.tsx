"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  MdBeachAccess, MdCheckCircle, MdDownload, MdEditCalendar, MdPercent, MdRemoveCircleOutline, MdSchedule, MdWarningAmber,
} from "react-icons/md";
import {
  type AttendanceDay, type DayStatus, type MonthAttendance, MONTHS, STATUS_META,
  fmtDate, fmtDuration, fmtTime, useEmployeePortal,
} from "@/lib/employeePortal";
import { type RegularizationRow, fetchMyRegularization } from "@/services/regularization";
import {
  Card, EmptyState, ErrorBlock, LoadingBlock, MonthSwitcher, PageHeader, RefreshButton, StatCard, StatusBadge,
} from "@/components/portal-dashboard/employee-portal/ui";
import AttendanceMonthCalendar from "@/components/portal-dashboard/employee-portal/AttendanceMonthCalendar";
import RegularizationModal from "@/components/portal-dashboard/employee-portal/RegularizationModal";

const FILTERS: { id: "all" | DayStatus | "late"; label: string }[] = [
  { id: "all", label: "All days" },
  { id: "present", label: "Present" },
  { id: "late", label: "Late" },
  { id: "half_day", label: "Half day" },
  { id: "leave", label: "Leave" },
  { id: "absent", label: "Absent" },
  { id: "weekly_off", label: "Weekly off" },
];

const REG_BADGE: Record<RegularizationRow["reg_status"], string> = {
  pending: "bg-amber-50 text-amber-700",
  hr_pending: "bg-sky-50 text-sky-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
};

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function downloadCsv(rows: AttendanceDay[], name: string) {
  const head = ["Date", "Day", "Status", "eSSL status", "Check-in", "Check-out", "Worked (min)", "Late by (min)", "Early by (min)", "Punches"];
  const body = rows.map((d) => [
    d.date, d.weekday, STATUS_META[d.status].label, d.essl_status ?? "", d.check_in?.slice(11, 19) ?? "",
    d.check_out?.slice(11, 19) ?? "", d.duration_min, d.late_by_min, d.early_by_min, d.punch_records ?? "",
  ]);
  const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export default function AttendanceDailyRecordsPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const now = new Date();
  const today = ymd(now);
  const current = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const [ym, setYm] = useState(current);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [regDay, setRegDay] = useState<AttendanceDay | null | undefined>(undefined); // undefined = closed
  const [notice, setNotice] = useState<string | null>(null);
  const [regs, setRegs] = useState<RegularizationRow[]>([]);
  const [regsNonce, setRegsNonce] = useState(0);
  const { data, loading, error, reload } = useEmployeePortal<MonthAttendance>(orgId, "attendance", ym);

  // last 24 months for the month filter
  const monthOptions = useMemo(
    () => Array.from({ length: 24 }, (_, i) => {
      const d = new Date(current.year, current.month - 1 - i, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    }),
    [current.year, current.month],
  );

  // existing regularization requests, to mark days that already have one
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || !orgId) return;
    let cancelled = false;
    fetchMyRegularization(token, Number(orgId))
      .then((rows) => !cancelled && setRegs(rows))
      .catch(() => !cancelled && setRegs([]));
    return () => {
      cancelled = true;
    };
  }, [orgId, regsNonce]);

  const regByDate = useMemo(() => {
    const map = new Map<string, RegularizationRow>();
    for (const r of regs) map.set(String(r.action_date).slice(0, 10), r);
    return map;
  }, [regs]);

  const rows = useMemo(() => {
    const past = (data?.days ?? []).filter((d) => d.date <= today).reverse();
    if (filter === "all") return past;
    if (filter === "late") return past.filter((d) => d.late_by_min > 0);
    return past.filter((d) => d.status === filter);
  }, [data, filter, today]);

  const s = data?.summary;
  const monthLabel = `${MONTHS[ym.month - 1]} ${ym.year}`;
  const selectCls = "h-10 border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 outline-none focus:border-[#008CD3]";

  return (
    <div>
      <PageHeader
        title="Daily records"
        description="Your day-by-day attendance from the biometric machine. Click any day to request a regularization."
        actions={
          <>
            <select aria-label="Month" className={selectCls} value={`${ym.year}-${ym.month}`}
              onChange={(e) => { const [y, m] = e.target.value.split("-").map(Number); setYm({ year: y, month: m }); }}>
              {monthOptions.map((o) => (
                <option key={`${o.year}-${o.month}`} value={`${o.year}-${o.month}`}>
                  {MONTHS[o.month - 1]} {o.year}{o.year === current.year && o.month === current.month ? " (current)" : ""}
                </option>
              ))}
            </select>
            <MonthSwitcher year={ym.year} month={ym.month} max={current} onChange={(year, month) => setYm({ year, month })} />
            <RefreshButton onClick={() => { reload(); setRegsNonce((n) => n + 1); }} loading={loading} />
            <button type="button" disabled={!rows.length}
              onClick={() => downloadCsv(rows, `attendance-${ym.year}-${String(ym.month).padStart(2, "0")}.csv`)}
              className="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40">
              <MdDownload className="text-lg" /> CSV
            </button>
            <button type="button" onClick={() => setRegDay(null)}
              className="inline-flex h-10 items-center gap-2 bg-[#008CD3] px-4 text-sm font-semibold text-white transition hover:bg-[#0077B6]">
              <MdEditCalendar className="text-lg" /> Regularize
            </button>
          </>
        }
      />

      {notice ? (
        <div className="mb-4 flex items-center justify-between border-l-4 border-emerald-500 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="font-semibold">Dismiss</button>
        </div>
      ) : null}
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingBlock rows={3} /> : null}

      {s && data ? (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
            <StatCard tone="emerald" icon={<MdCheckCircle />} label="Present" value={s.present} hint={monthLabel} />
            <StatCard tone="amber" icon={<MdWarningAmber />} label="Late" value={s.late} hint={`${Math.floor(s.late / 3)} leave(s) from lates`} />
            <StatCard tone="amber" icon={<MdSchedule />} label="Half day" value={s.half_day} />
            <StatCard tone="sky" icon={<MdBeachAccess />} label="Leave" value={s.leave} />
            <StatCard tone="rose" icon={<MdRemoveCircleOutline />} label="Absent" value={s.absent} />
            <StatCard tone="sky" icon={<MdSchedule />} label="Avg. hours" value={fmtDuration(s.avg_minutes)} hint={`${s.early_exit} early exit`} />
            <StatCard tone="violet" icon={<MdPercent />} label="Attendance" value={`${s.attendance_rate}%`} hint={`${s.weekly_off} weekly off`} />
          </div>

          <Card title={`${monthLabel} calendar`} subtitle="Lates, leaves, present and half days at a glance. Click a day to regularize it.">
            <AttendanceMonthCalendar year={data.year} month={data.month} days={data.days} onSelect={(d) => setRegDay(d)} />
          </Card>

          <Card
            title={`${monthLabel} · ${rows.length} day${rows.length === 1 ? "" : "s"}`}
            subtitle="Hover the punches column to see every in/out recorded on the machine."
            bodyClassName="p-0"
            action={
              <div className="flex flex-wrap gap-1">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" onClick={() => setFilter(f.id)}
                    className={`px-2.5 py-1 text-[12px] font-medium transition ${filter === f.id ? "bg-[#0B1220] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            }
          >
            {rows.length ? (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                      <tr>
                        {["Date", "Status", "Check-in", "Check-out", "Worked", "Late by", "Early by", "Punches", ""].map((h) => (
                          <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((d) => {
                        const reg = regByDate.get(d.date);
                        return (
                          <tr key={d.date} className="group hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-3">
                              <span className="font-medium text-slate-900">{fmtDate(d.date, { day: "2-digit", month: "short" })}</span>
                              <span className="ml-2 text-slate-400">{d.weekday}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <StatusBadge status={d.status} label={d.holiday_name || undefined} />
                                {d.late_by_min > 0 ? <span className="bg-amber-500 px-1.5 text-[10.5px] font-bold uppercase leading-5 text-white">Late</span> : null}
                              </div>
                            </td>
                            <td className="px-4 py-3 tabular-nums">{fmtTime(d.check_in)}</td>
                            <td className="px-4 py-3 tabular-nums">{fmtTime(d.check_out)}</td>
                            <td className="px-4 py-3 tabular-nums">{fmtDuration(d.duration_min)}</td>
                            <td className={`px-4 py-3 tabular-nums ${d.late_by_min ? "font-medium text-amber-600" : "text-slate-400"}`}>{d.late_by_min ? `${d.late_by_min} min` : "—"}</td>
                            <td className={`px-4 py-3 tabular-nums ${d.early_by_min && d.check_out ? "font-medium text-rose-600" : "text-slate-400"}`}>{d.early_by_min && d.check_out ? `${d.early_by_min} min` : "—"}</td>
                            <td className="max-w-[14rem] truncate px-4 py-3 text-slate-500" title={d.punch_records ?? ""}>{d.punch_records ?? "—"}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              {reg ? (
                                <span className={`px-2 py-0.5 text-[11.5px] font-semibold capitalize ${REG_BADGE[reg.reg_status]}`}>
                                  Reg. {reg.reg_status.replace("_", " ")}
                                </span>
                              ) : d.date <= today && d.status !== "weekly_off" && d.status !== "holiday" ? (
                                <button type="button" onClick={() => setRegDay(d)}
                                  className="text-[12.5px] font-semibold text-[#008CD3] opacity-60 transition hover:underline group-hover:opacity-100">
                                  Regularize
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <ul className="divide-y divide-slate-100 md:hidden">
                  {rows.map((d) => {
                    const reg = regByDate.get(d.date);
                    return (
                      <li key={d.date} className="px-4 py-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{fmtDate(d.date, { weekday: "short", day: "2-digit", month: "short" })}</span>
                          <StatusBadge status={d.status} label={d.holiday_name || undefined} />
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2 text-[12px] text-slate-500">
                          <span>In <b className="text-slate-800">{fmtTime(d.check_in)}</b></span>
                          <span>Out <b className="text-slate-800">{fmtTime(d.check_out)}</b></span>
                          <span>{fmtDuration(d.duration_min)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[12px]">
                          {d.late_by_min ? <span className="text-amber-600">Late by {d.late_by_min} min</span> : <span />}
                          {reg ? <span className={`px-2 py-0.5 font-semibold capitalize ${REG_BADGE[reg.reg_status]}`}>Reg. {reg.reg_status.replace("_", " ")}</span>
                            : <button type="button" onClick={() => setRegDay(d)} className="font-semibold text-[#008CD3]">Regularize</button>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <div className="p-5"><EmptyState>No days match this filter.</EmptyState></div>}
          </Card>
        </div>
      ) : null}

      {regDay !== undefined ? (
        <RegularizationModal
          orgId={Number(orgId)}
          day={regDay}
          maxDate={today}
          onClose={() => setRegDay(undefined)}
          onSubmitted={(message) => {
            setRegDay(undefined);
            setNotice(message);
            setRegsNonce((n) => n + 1);
          }}
        />
      ) : null}
    </div>
  );
}
