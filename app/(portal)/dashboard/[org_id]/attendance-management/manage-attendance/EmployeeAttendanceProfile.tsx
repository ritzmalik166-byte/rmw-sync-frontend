"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  MdArrowBack, MdBadge, MdBeachAccess, MdCalendarMonth, MdCheckCircle, MdDownload, MdEmail, MdEventBusy, MdFingerprint,
  MdInsights, MdPercent, MdPerson, MdPhone, MdRemoveCircleOutline, MdRule, MdSchedule, MdTimeline, MdWarningAmber,
} from "react-icons/md";
import {
  type AnalyticsData, type AttendanceDay, type DashboardData, type DayStatus, type LeaveRequest, type MonthAttendance,
  type ProfileData, type PunchesData, MONTHS, STATUS_META, fmtDate, fmtDuration, fmtShiftTime, fmtTime, fmtYm, useEmployeePortal,
} from "@/lib/employeePortal";
import {
  Card, EmptyState, ErrorBlock, LoadingBlock, MonthSwitcher, RefreshButton, StatCard, StatusBadge,
} from "@/components/portal-dashboard/employee-portal/ui";
import AttendanceMonthCalendar from "@/components/portal-dashboard/employee-portal/AttendanceMonthCalendar";
import ExportAttendanceHistoryModal from "@/components/portal-dashboard/attendance/ExportAttendanceHistoryModal";
import type { EmployeeAttendanceRow } from "@/services/attendanceHistory";

type Tab = "calendar" | "analytics" | "leaves" | "punches" | "profile";

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "calendar", label: "Calendar & records", icon: <MdCalendarMonth /> },
  { id: "analytics", label: "Analytics", icon: <MdInsights /> },
  { id: "leaves", label: "Leaves", icon: <MdBeachAccess /> },
  { id: "punches", label: "Punch log", icon: <MdFingerprint /> },
  { id: "profile", label: "Profile", icon: <MdPerson /> },
];

const FILTERS: { id: "all" | DayStatus | "late"; label: string }[] = [
  { id: "all", label: "All days" },
  { id: "present", label: "Present" },
  { id: "late", label: "Late" },
  { id: "half_day", label: "Half day" },
  { id: "leave", label: "Leave" },
  { id: "absent", label: "Absent" },
  { id: "weekly_off", label: "Weekly off" },
];

const tip = { border: "1px solid #E2E8F0", fontSize: 12 };
const axis = { fontSize: 12, fill: "#64748B" };

const LEAVE_STATUS: Record<string, string> = {
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
};

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase() || "?";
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

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 bg-white px-4 py-3">
      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">{label}</dt>
      <dd className="mt-1 truncate text-[13.5px] font-medium text-slate-900">{value || "—"}</dd>
    </div>
  );
}

/** Management view of one employee's attendance (HR / admin). Data: /api/employee-portal/*?user_id= */
export default function EmployeeAttendanceProfile({ employeeId }: { employeeId: string }) {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const now = new Date();
  const today = ymd(now);
  const current = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const [tab, setTab] = useState<Tab>("calendar");
  const [ym, setYm] = useState(current);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [selected, setSelected] = useState<AttendanceDay | null>(null);
  const [months, setMonths] = useState(6);
  const [exportOpen, setExportOpen] = useState(false);
  const punchRange = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - 30);
    return { from: ymd(from), to: today };
  }, [today]);

  const who = { user_id: employeeId };
  const dash = useEmployeePortal<DashboardData>(orgId, "dashboard", who);
  const month = useEmployeePortal<MonthAttendance>(orgId, "attendance", { ...who, ...ym });
  const analytics = useEmployeePortal<AnalyticsData>(orgId, "analytics", { ...who, months });
  const leaveReqs = useEmployeePortal<LeaveRequest[]>(orgId, "leave-requests", who);
  const punches = useEmployeePortal<PunchesData>(orgId, "punches", { ...who, ...punchRange });
  const profile = useEmployeePortal<ProfileData>(orgId, "profile", who);

  const p = dash.data?.profile;
  const name = p?.user_name || "Employee";
  const shift = dash.data?.shift.portal
    ? { name: dash.data.shift.portal.shift_name, from: dash.data.shift.portal.start_time, to: dash.data.shift.portal.end_time }
    : dash.data?.shift.essl
      ? { name: dash.data.shift.essl.shift_name, from: dash.data.shift.essl.begin_time, to: dash.data.shift.essl.end_time }
      : null;
  const todayRow = dash.data?.today ?? null;
  const s = month.data?.summary;
  const monthLabel = `${MONTHS[ym.month - 1]} ${ym.year}`;

  const rows = useMemo(() => {
    const past = (month.data?.days ?? []).filter((d) => d.date <= today).reverse();
    if (filter === "all") return past;
    if (filter === "late") return past.filter((d) => d.late_by_min > 0);
    return past.filter((d) => d.status === filter);
  }, [month.data, filter, today]);

  const selectedDay = selected && month.data?.days.find((d) => d.date === selected.date) ? selected : null;

  const exportRow: EmployeeAttendanceRow | null = p
    ? {
        employee_id: p.user_id, user_id: p.user_id, emp_code: p.emp_code ?? "", employee_name: p.user_name,
        employee_email: p.user_email, org_id: orgId, employee_designation: p.designation || p.role_name || "",
        employee_profile_img: "", employee_phone: p.user_phone, attendance_check_in_time: "", attendance_check_out_time: "",
        employee_working_hours: 0, employee_attendance_status: "", attendance_date: today, is_active_employee: true,
        total_attendance_days: 0, total_present_days: 0, total_absent_days: 0, total_on_leave_days: 0,
        total_check_in_on_time_days: 0, total_check_in_late_days: 0,
      }
    : null;

  const reloadAll = () => {
    dash.reload();
    month.reload();
    analytics.reload();
    leaveReqs.reload();
    punches.reload();
    profile.reload();
  };
  const anyLoading = dash.loading || month.loading;

  const btn = "inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50";

  return (
    <div className="min-h-full space-y-6 pb-6">
      <Link
        href={`/dashboard/${orgId}/attendance-management/manage-attendance`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 transition hover:text-[#0077B6]"
      >
        <MdArrowBack /> Manage attendance
      </Link>

      {dash.error && !dash.data ? <ErrorBlock message={dash.error} onRetry={dash.reload} /> : null}
      {dash.loading && !dash.data ? <LoadingBlock rows={3} /> : null}

      {p ? (
        <>
          {/* ---------- Employee header ---------- */}
          <section className="border border-slate-200 bg-white">
            <div className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[1fr_auto]">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
                <span className="relative flex h-16 w-16 shrink-0 items-center justify-center bg-[#008CD3] text-xl font-semibold text-white">
                  {initials(name)}
                  {todayRow?.check_in && !todayRow.check_out ? (
                    <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" title="Checked in now" />
                  ) : null}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Employee attendance</p>
                  <h1 className="truncate text-[22px] font-semibold tracking-tight text-slate-900">{name}</h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-slate-500">
                    <span className="bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">{p.emp_code || p.device_code || "—"}</span>
                    <span className="bg-sky-50 px-2 py-0.5 text-[11.5px] font-semibold capitalize text-sky-700">{p.role_name || "employee"}</span>
                    {p.designation ? <span>{p.designation}</span> : null}
                    {p.department_name ? <span>· {p.department_name}</span> : null}
                    {p.essl_status ? (
                      <span className={`px-2 py-0.5 text-[11.5px] font-semibold ${p.essl_status.toLowerCase() === "working" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {p.essl_status}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate-600">
                    {p.user_email ? <a href={`mailto:${p.user_email}`} className="inline-flex items-center gap-1 hover:text-[#0077B6]"><MdEmail className="text-slate-400" />{p.user_email}</a> : null}
                    {p.user_phone ? <a href={`tel:${p.user_phone}`} className="inline-flex items-center gap-1 hover:text-[#0077B6]"><MdPhone className="text-slate-400" />{p.user_phone}</a> : null}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2 xl:justify-end">
                <RefreshButton onClick={reloadAll} loading={anyLoading} />
                <Link href={`/dashboard/${orgId}/attendance-management/manage-attendance/rules`} className={btn}>
                  <MdRule className="text-lg" /> Rules
                </Link>
                <button type="button" onClick={() => setExportOpen(true)} disabled={!exportRow}
                  className="inline-flex h-10 items-center gap-2 bg-[#008CD3] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-50">
                  <MdDownload className="text-lg" /> Export
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-3 xl:grid-cols-6">
              <Fact label="Today" value={todayRow ? <StatusBadge status={todayRow.status} label={todayRow.holiday_name || undefined} /> : "—"} />
              <Fact label="Check in" value={fmtTime(todayRow?.check_in)} />
              <Fact label="Check out" value={fmtTime(todayRow?.check_out)} />
              <Fact label="Shift" value={shift ? `${shift.name} · ${fmtShiftTime(shift.from)}–${fmtShiftTime(shift.to)}` : "Not assigned"} />
              <Fact label="Joined" value={fmtDate(p.date_of_joining)} />
              <Fact label="Last sync" value={dash.data?.last_sync ? new Date(dash.data.last_sync).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" }) : "—"} />
            </dl>

            <nav className="flex overflow-x-auto border-t border-slate-200 px-2 [scrollbar-width:none] sm:px-4" role="tablist" aria-label="Employee attendance views">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => setTab(t.id)}
                    className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3.5 text-[13.5px] font-semibold transition ${active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>
                    <span className={`text-base ${active ? "text-[#008CD3]" : "text-slate-400"}`}>{t.icon}</span>
                    {t.label}
                    {active ? <span className="absolute inset-x-3 -bottom-px h-[2px] bg-[#008CD3]" aria-hidden /> : null}
                  </button>
                );
              })}
            </nav>
          </section>

          {/* ---------- Calendar & records ---------- */}
          {tab === "calendar" ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-slate-500">Showing <b className="text-slate-900">{monthLabel}</b> · from the biometric machine</p>
                <div className="flex flex-wrap items-center gap-2">
                  <MonthSwitcher year={ym.year} month={ym.month} max={current} onChange={(year, m) => { setYm({ year, month: m }); setSelected(null); }} />
                  <button type="button" disabled={!rows.length} className={btn}
                    onClick={() => downloadCsv(rows, `${(p.emp_code || name).replace(/\s+/g, "-")}-${ym.year}-${String(ym.month).padStart(2, "0")}.csv`)}>
                    <MdDownload className="text-lg" /> CSV
                  </button>
                </div>
              </div>

              {month.error ? <ErrorBlock message={month.error} onRetry={month.reload} /> : null}
              {month.loading && !month.data ? <LoadingBlock rows={3} /> : null}

              {s && month.data ? (
                <div className={`space-y-6 transition-opacity ${month.loading ? "opacity-60" : ""}`}>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
                    <StatCard tone="emerald" icon={<MdCheckCircle />} label="Present" value={s.present} hint={monthLabel} />
                    <StatCard tone="amber" icon={<MdWarningAmber />} label="Late" value={s.late} hint={`${Math.floor(s.late / 3)} leave(s) from lates`} />
                    <StatCard tone="amber" icon={<MdSchedule />} label="Half day" value={s.half_day} />
                    <StatCard tone="sky" icon={<MdBeachAccess />} label="Leave" value={s.leave} />
                    <StatCard tone="rose" icon={<MdRemoveCircleOutline />} label="Absent" value={s.absent} />
                    <StatCard tone="sky" icon={<MdSchedule />} label="Avg. hours" value={fmtDuration(s.avg_minutes)} hint={`${s.early_exit} early exit`} />
                    <StatCard tone="violet" icon={<MdPercent />} label="Attendance" value={`${s.attendance_rate}%`} hint={`${s.weekly_off} weekly off`} />
                  </div>

                  <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
                    <Card title={`${monthLabel} calendar`} subtitle="Click a day to see its check-in, check-out and every punch.">
                      <AttendanceMonthCalendar year={month.data.year} month={month.data.month} days={month.data.days} onSelect={(d) => setSelected(d)} />
                    </Card>
                    <Card title="Day details" subtitle={selectedDay ? fmtDate(selectedDay.date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" }) : "Select a day on the calendar"}>
                      {selectedDay ? (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={selectedDay.status} label={selectedDay.holiday_name || undefined} />
                            {selectedDay.late_by_min > 0 ? <span className="bg-amber-500 px-1.5 text-[10.5px] font-bold uppercase leading-5 text-white">Late</span> : null}
                            {selectedDay.essl_status ? <span className="text-[12px] text-slate-500">eSSL: {selectedDay.essl_status}</span> : null}
                          </div>
                          <dl className="grid grid-cols-2 gap-px border border-slate-200 bg-slate-200">
                            <Fact label="Check in" value={fmtTime(selectedDay.check_in)} />
                            <Fact label="Check out" value={fmtTime(selectedDay.check_out)} />
                            <Fact label="Worked" value={fmtDuration(selectedDay.duration_min)} />
                            <Fact label="Punches" value={selectedDay.punch_count || "—"} />
                            <Fact label="Late by" value={selectedDay.late_by_min ? `${selectedDay.late_by_min} min` : "—"} />
                            <Fact label="Early exit" value={selectedDay.early_by_min && selectedDay.check_out ? `${selectedDay.early_by_min} min` : "—"} />
                          </dl>
                          <div>
                            <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Machine punches</p>
                            {selectedDay.punch_records ? (
                              <div className="flex flex-wrap gap-1.5">
                                {selectedDay.punch_records.split(",").map((x) => x.trim()).filter(Boolean).map((x, i) => (
                                  <span key={`${x}-${i}`} className={`px-2 py-1 text-[12px] font-medium tabular-nums ${i % 2 === 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{x}</span>
                                ))}
                              </div>
                            ) : <p className="text-[13px] text-slate-500">No punches recorded.</p>}
                          </div>
                          <p className="text-[11.5px] text-slate-400">Source: {selectedDay.source === "essl" ? "eSSL daily attendance" : selectedDay.source === "portal" ? "Portal attendance" : "—"}</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 py-8 text-center text-slate-400">
                          <MdCalendarMonth className="text-4xl" />
                          <p className="text-[13px]">Pick any date to inspect it.</p>
                        </div>
                      )}
                    </Card>
                  </div>

                  <Card
                    title={`Daily records · ${rows.length} day${rows.length === 1 ? "" : "s"}`}
                    subtitle="Newest first. Hover the punches column for every in/out recorded."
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
                              <tr>{["Date", "Status", "Check-in", "Check-out", "Worked", "Late by", "Early by", "Punches"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {rows.map((d) => (
                                <tr key={d.date} onClick={() => setSelected(d)} className={`cursor-pointer transition hover:bg-sky-50/40 ${selectedDay?.date === d.date ? "bg-sky-50/60" : ""}`}>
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
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <ul className="divide-y divide-slate-100 md:hidden">
                          {rows.map((d) => (
                            <li key={d.date}>
                              <button type="button" onClick={() => setSelected(d)} className="block w-full px-4 py-3 text-left">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-slate-900">{fmtDate(d.date, { weekday: "short", day: "2-digit", month: "short" })}</span>
                                  <StatusBadge status={d.status} label={d.holiday_name || undefined} />
                                </div>
                                <div className="mt-2 grid grid-cols-3 gap-2 text-[12px] text-slate-500">
                                  <span>In <b className="text-slate-800">{fmtTime(d.check_in)}</b></span>
                                  <span>Out <b className="text-slate-800">{fmtTime(d.check_out)}</b></span>
                                  <span>{fmtDuration(d.duration_min)}</span>
                                </div>
                                {d.late_by_min ? <p className="mt-1 text-[12px] text-amber-600">Late by {d.late_by_min} min</p> : null}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : <div className="p-5"><EmptyState>No days match this filter.</EmptyState></div>}
                  </Card>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* ---------- Analytics ---------- */}
          {tab === "analytics" ? (
            <AnalyticsSection data={analytics.data} loading={analytics.loading} error={analytics.error} reload={analytics.reload} months={months} setMonths={setMonths} />
          ) : null}

          {/* ---------- Leaves ---------- */}
          {tab === "leaves" ? (
            <div className="space-y-6">
              <Card title="Leave balances" subtitle="Allotted, used and remaining for the current leave year">
                {dash.data?.leaves.length ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {dash.data.leaves.map((l) => {
                      const pct = l.total_leaves ? Math.min(100, Math.round((l.used_leaves / l.total_leaves) * 100)) : 0;
                      return (
                        <div key={l.leave_type_id} className="border border-slate-200 p-4">
                          <div className="flex items-center justify-between">
                            <p className="text-[14px] font-semibold text-slate-900">{l.leave_type_name}</p>
                            {l.short_name ? <span className="bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">{l.short_name}</span> : null}
                          </div>
                          <p className="mt-3 text-[28px] font-semibold leading-none tabular-nums text-slate-900">
                            {l.remaining_leaves}<span className="ml-1 text-[13px] font-medium text-slate-400">/ {l.total_leaves} left</span>
                          </p>
                          <div className="mt-3 h-1.5 overflow-hidden bg-slate-100"><div className="h-full bg-[#008CD3]" style={{ width: `${pct}%` }} /></div>
                          <p className="mt-2 text-[12px] text-slate-500">
                            {l.used_leaves} used{l.carry_forward_limit != null ? ` · carry forward up to ${Number(l.carry_forward_limit)}` : ""}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : <EmptyState>No leave balance assigned to this employee yet.</EmptyState>}
              </Card>

              <div className="grid gap-6 xl:grid-cols-3">
                <Card title="Leave applications" subtitle="Requests submitted through the portal" className="xl:col-span-2" bodyClassName="p-0">
                  {leaveReqs.error ? <div className="p-5"><ErrorBlock message={leaveReqs.error} onRetry={leaveReqs.reload} /></div> : null}
                  {leaveReqs.loading && !leaveReqs.data ? <div className="p-5"><LoadingBlock rows={2} /></div> : null}
                  {leaveReqs.data ? (
                    leaveReqs.data.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                            <tr>{["Type", "From", "To", "Days", "Reason", "Status", "Applied"].map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>)}</tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {leaveReqs.data.map((l) => (
                              <tr key={l.id}>
                                <td className="px-4 py-3 font-medium text-slate-900">{l.leave_type}</td>
                                <td className="whitespace-nowrap px-4 py-3">{fmtDate(l.start_date)}</td>
                                <td className="whitespace-nowrap px-4 py-3">{fmtDate(l.end_date)}</td>
                                <td className="px-4 py-3 tabular-nums">{l.leave_days ?? "—"}</td>
                                <td className="max-w-[16rem] truncate px-4 py-3 text-slate-500" title={l.reason ?? ""}>{l.reason || "—"}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-0.5 text-[11.5px] font-semibold capitalize ring-1 ring-inset ${LEAVE_STATUS[l.status ?? ""] ?? LEAVE_STATUS.pending}`}>{l.status || "pending"}</span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{fmtDate(l.applied_at)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <div className="p-5"><EmptyState>No leave applications from this employee.</EmptyState></div>
                  ) : null}
                </Card>

                <Card title={`Leave & absence · ${monthLabel}`} subtitle="Days on leave or absent in the month shown on the calendar">
                  {month.data ? (() => {
                    const list = month.data.days.filter((d) => d.date <= today && (d.status === "leave" || d.status === "absent" || d.status === "half_day"));
                    return list.length ? (
                      <ul className="divide-y divide-slate-100 text-[13px]">
                        {list.map((d) => (
                          <li key={d.date} className="flex items-center justify-between py-2">
                            <span className="font-medium text-slate-800">{fmtDate(d.date, { weekday: "short", day: "2-digit", month: "short" })}</span>
                            <StatusBadge status={d.status} label={d.essl_status || undefined} />
                          </li>
                        ))}
                      </ul>
                    ) : <EmptyState>No leave or absence this month.</EmptyState>;
                  })() : <LoadingBlock rows={2} />}
                </Card>
              </div>

              {dash.data?.holidays.length ? (
                <Card title="Upcoming holidays">
                  <ul className="grid gap-2 text-[13px] sm:grid-cols-2 xl:grid-cols-3">
                    {dash.data.holidays.map((h) => (
                      <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center justify-between border border-slate-200 px-3 py-2">
                        <span className="font-medium text-slate-800">{h.holiday_name}</span>
                        <span className="text-slate-500">{fmtDate(h.holiday_date)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : null}
            </div>
          ) : null}

          {/* ---------- Punch log ---------- */}
          {tab === "punches" ? (
            <Card title="Punch log · last 30 days" subtitle="Machines run in alternate in/out mode: green = in, red = out.">
              {punches.error ? <ErrorBlock message={punches.error} onRetry={punches.reload} /> : null}
              {punches.loading && !punches.data ? <LoadingBlock rows={3} /> : null}
              {punches.data ? (() => {
                const byDay = Object.entries(
                  punches.data.punches.reduce<Record<string, PunchesData["punches"]>>((acc, x) => {
                    (acc[x.punch_date] ||= []).push(x);
                    return acc;
                  }, {}),
                ).sort((a, b) => b[0].localeCompare(a[0]));
                return byDay.length ? (
                  <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                    {byDay.map(([date, list]) => (
                      <li key={date}>
                        <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#008CD3] shadow" />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-[14px] font-semibold text-slate-900">{fmtDate(date, { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}</h3>
                          <span className="text-[12px] text-slate-500">{list.length} punch{list.length === 1 ? "" : "es"} · first {fmtTime(list[0].punch_at)} · last {fmtTime(list[list.length - 1].punch_at)}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {list.map((x, i) => (
                            <span key={`${x.source_table}-${x.device_log_id}`}
                              className={`inline-flex items-center gap-2 border px-3 py-1.5 text-[12.5px] ${i % 2 === 0 ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
                              <b className="tabular-nums">{fmtTime(x.punch_at)}</b>
                              <span className="text-[11.5px] opacity-75">{x.device_name ?? `Device ${x.essl_device_id ?? "—"}`}</span>
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : <EmptyState>No punches recorded in the last 30 days.</EmptyState>;
              })() : null}
            </Card>
          ) : null}

          {/* ---------- Profile ---------- */}
          {tab === "profile" ? (
            <div className="space-y-6">
              {profile.error ? <ErrorBlock message={profile.error} onRetry={profile.reload} /> : null}
              {profile.loading && !profile.data ? <LoadingBlock rows={3} /> : null}
              {profile.data ? (() => {
                const pr = profile.data.profile;
                const lt = profile.data.lifetime;
                return (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <StatCard tone="emerald" icon={<MdCheckCircle />} label="Lifetime present" value={lt.present} hint={`${lt.half_day} half days`} />
                      <StatCard tone="amber" icon={<MdWarningAmber />} label="Lifetime lates" value={lt.late} />
                      <StatCard tone="rose" icon={<MdEventBusy />} label="Lifetime absent" value={lt.absent} />
                      <StatCard tone="sky" icon={<MdTimeline />} label="Punches" value={lt.punches} hint={lt.first_day ? `since ${fmtDate(lt.first_day)}` : undefined} />
                    </div>
                    <div className="grid gap-6 xl:grid-cols-3">
                      <Card title={<span className="flex items-center gap-2"><MdBadge className="text-[#008CD3]" />Employment details</span>} className="xl:col-span-2" bodyClassName="p-0">
                        <dl className="grid grid-cols-1 gap-px bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
                          <Fact label="Employee code" value={pr.employee_code || pr.emp_code} />
                          <Fact label="Device code" value={pr.device_code} />
                          <Fact label="Designation" value={pr.designation} />
                          <Fact label="Department" value={pr.department_name} />
                          <Fact label="Company" value={pr.company_name} />
                          <Fact label="Employment type" value={pr.employment_type} />
                          <Fact label="Date of joining" value={fmtDate(pr.date_of_joining)} />
                          <Fact label="Gender" value={pr.gender} />
                          <Fact label="Blood group" value={pr.blood_group} />
                          <Fact label="Location" value={pr.location} />
                          <Fact label="Portal member since" value={fmtDate(pr.member_since || pr.account_created)} />
                          <Fact label="Biometric linked" value={pr.biometric_linked ? "Yes" : "No"} />
                          <Fact label="Enrolled on" value={pr.enrolled_device_name ? `${pr.enrolled_device_name} · ${fmtDate(pr.enrolled_date)}` : fmtDate(pr.enrolled_date)} />
                          <Fact label="Weekly off" value={profile.data.weekly_off_days.join(" & ")} />
                          <Fact label="Last punch" value={lt.last_punch ? new Date(lt.last_punch.replace(" ", "T")).toLocaleString("en-IN") : "—"} />
                        </dl>
                      </Card>
                      <div className="space-y-6">
                        <Card title="Teams">
                          {profile.data.teams.length ? (
                            <ul className="divide-y divide-slate-100 text-[13px]">
                              {profile.data.teams.map((t) => (
                                <li key={t.team_name} className="flex justify-between py-2"><span className="font-medium text-slate-800">{t.team_name}</span><span className="text-slate-500">since {fmtDate(t.joined_date)}</span></li>
                              ))}
                            </ul>
                          ) : <EmptyState>Not in any team.</EmptyState>}
                        </Card>
                        <Card title="Biometric enrolment">
                          {profile.data.biometric.enrolled.length ? (
                            <ul className="space-y-2 text-[13px]">
                              {profile.data.biometric.enrolled.map((b) => (
                                <li key={b.type} className="flex items-center gap-3">
                                  <span className="flex h-8 w-8 items-center justify-center bg-emerald-50 text-emerald-600"><MdFingerprint /></span>
                                  <span className="flex-1 font-medium capitalize text-slate-800">{b.type}</span>
                                  <span className="text-slate-500">{b.templates} template{b.templates === 1 ? "" : "s"}</span>
                                </li>
                              ))}
                            </ul>
                          ) : <EmptyState>No biometric templates enrolled.</EmptyState>}
                        </Card>
                      </div>
                    </div>
                  </>
                );
              })() : null}
            </div>
          ) : null}
        </>
      ) : null}

      <ExportAttendanceHistoryModal open={exportOpen} onClose={() => setExportOpen(false)} orgId={orgId} employee={exportRow} />
    </div>
  );
}

function AnalyticsSection({ data, loading, error, reload, months, setMonths }: {
  data: AnalyticsData | null; loading: boolean; error: string | null; reload: () => void; months: number; setMonths: (m: number) => void;
}) {
  const monthly = (data?.monthly ?? []).map((m) => ({
    ...m, label: fmtYm(m.ym),
    avg_hours: Math.round((m.avg_minutes / 60) * 10) / 10,
    rate: m.present + m.half_day + m.absent ? Math.round(((m.present + m.half_day * 0.5) / (m.present + m.half_day + m.absent)) * 100) : 0,
  }));
  const weekday = (data?.weekday ?? []).filter((w) => !["Sat", "Sun"].includes(w.day) || w.attended > 0).map((w) => ({ ...w, avg_hours: Math.round((w.avg_minutes / 60) * 10) / 10 }));
  const totals = monthly.reduce(
    (a, m) => ({ present: a.present + m.present + m.half_day * 0.5, late: a.late + m.late, minutes: a.minutes + m.total_minutes, absent: a.absent + m.absent }),
    { present: 0, late: 0, minutes: 0, absent: 0 },
  );
  const attended = monthly.reduce((a, m) => a + m.present + m.half_day, 0);
  const best = [...monthly].sort((a, b) => b.rate - a.rate)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-slate-500">Trends from the biometric attendance history (eSSL).</p>
        <div className="inline-flex border border-slate-200 bg-white p-1">
          {[3, 6, 12].map((m) => (
            <button key={m} type="button" onClick={() => setMonths(m)}
              className={`px-3 py-1.5 text-[13px] font-medium transition ${months === m ? "bg-[#008CD3] text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {m} months
            </button>
          ))}
        </div>
      </div>
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingBlock rows={4} /> : null}
      {data && !monthly.length ? <EmptyState>No biometric attendance found for this employee code.</EmptyState> : null}

      {monthly.length ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard tone="emerald" icon={<MdCheckCircle />} label="Days present" value={totals.present} hint={`${totals.absent} absent in ${months} months`} />
            <StatCard tone="amber" icon={<MdWarningAmber />} label="Late marks" value={totals.late} hint={`${Math.floor(totals.late / 3)} leave(s) under 3-lates rule`} />
            <StatCard tone="sky" icon={<MdSchedule />} label="Avg. per day" value={fmtDuration(attended ? totals.minutes / attended : 0)} hint={`${Math.round(totals.minutes / 60)} h total`} />
            <StatCard tone="violet" icon={<MdInsights />} label="Best month" value={best?.label ?? "—"} hint={`${best?.rate ?? 0}% attendance`} />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Monthly attendance" subtitle="Present, half day, absent and weekly offs per month">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={tip} />
                    <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="present" name="Present" stackId="a" fill="#10B981" />
                    <Bar dataKey="half_day" name="Half day" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="absent" name="Absent" stackId="a" fill="#F43F5E" />
                    <Bar dataKey="weekly_off" name="Weekly off" stackId="a" fill="#CBD5E1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Attendance rate" subtitle="(Present + ½ × half day) ÷ working days">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="empRateFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#008CD3" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#008CD3" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tip} formatter={(v) => [`${v}%`, "Attendance"]} />
                    <Area type="monotone" dataKey="rate" stroke="#008CD3" strokeWidth={2.5} fill="url(#empRateFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Average working hours & lates" subtitle="Hours per worked day vs. late marks">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthly} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="h" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="l" orientation="right" allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tip} />
                    <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                    <Line yAxisId="h" type="monotone" dataKey="avg_hours" name="Avg. hours" stroke="#008CD3" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line yAxisId="l" type="monotone" dataKey="late" name="Late marks" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Weekday pattern" subtitle="Days attended and late marks by weekday">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekday} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={tip} />
                    <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="attended" name="Attended" fill="#10B981" />
                    <Bar dataKey="late" name="Late" fill="#F59E0B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Check-in time distribution" subtitle="How often the employee arrives in each hour" className="xl:col-span-2">
              {data?.checkin_buckets.length ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.checkin_buckets} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="hour" tick={axis} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={tip} formatter={(v) => [v, "Check-ins"]} />
                      <Bar dataKey="n" name="Check-ins" fill="#6366F1" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState>No check-ins in this period.</EmptyState>}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
