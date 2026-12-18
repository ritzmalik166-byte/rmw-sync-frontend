"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  MdAccessTime, MdBeachAccess, MdCelebration, MdCheckCircle, MdEventAvailable, MdFingerprint,
  MdInsights, MdLogin, MdPerson, MdRule, MdSchedule, MdTimer, MdWarningAmber,
} from "react-icons/md";
import {
  type DashboardData, MONTHS, fmtDate, fmtDuration, fmtShiftTime, fmtTime, fmtYm, useEmployeePortal,
} from "@/lib/employeePortal";
import { Card, EmptyState, ErrorBlock, LoadingBlock, RefreshButton, StatCard, StatusBadge } from "./ui";
import AttendanceMonthCalendar from "./AttendanceMonthCalendar";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function EmployeeHomeDashboard() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const base = `/user-dashboard/${orgId}`;
  const { data, loading, error, reload } = useEmployeePortal<DashboardData>(orgId, "dashboard");

  if (loading && !data) return <LoadingBlock rows={4} />;
  if (error && !data) return <ErrorBlock message={error} onRetry={reload} />;
  if (!data) return null;

  const { profile, today, month, trend, leaves, shift, biometric, holidays, recent_punches } = data;
  const s = month.summary;
  const shiftName = shift.portal?.shift_name ?? shift.essl?.shift_name;
  const shiftFrom = shift.portal?.start_time ?? shift.essl?.begin_time;
  const shiftTo = shift.portal?.end_time ?? shift.essl?.end_time;
  const totalLeft = leaves.reduce((a, l) => a + (Number(l.remaining_leaves) || 0), 0);
  const trendData = trend.map((t) => ({ ...t, label: fmtYm(t.ym), avg_hours: Math.round((t.avg_minutes / 60) * 10) / 10 }));
  const nowLocal = new Date();
  const todayIso = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      {/* Welcome + today */}
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="border border-slate-200 bg-white xl:col-span-2">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative shrink-0">
                <div className="flex h-16 w-16 items-center justify-center bg-slate-900 text-2xl font-semibold text-white">
                  {profile.user_name?.[0]?.toUpperCase() ?? "?"}
                </div>
                <span className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 border-2 border-white ${today?.check_in && !today?.check_out ? "bg-emerald-500" : "bg-slate-300"}`}
                  title={today?.check_in && !today?.check_out ? "Checked in" : "Not checked in"} />
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] text-slate-500">{greeting()}</p>
                <h1 className="truncate text-[22px] font-semibold tracking-tight text-slate-900">{profile.user_name}</h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-slate-500">
                  <span className="font-mono text-[12.5px] text-slate-700">{profile.emp_code ?? profile.device_code ?? "—"}</span>
                  <span className="text-slate-300">|</span>
                  <span className="capitalize">{profile.role_name ?? "Employee"}</span>
                  {profile.department_name && profile.department_name !== "Default" ? <><span className="text-slate-300">|</span><span>{profile.department_name}</span></> : null}
                  <span className="text-slate-300">|</span>
                  <span className="text-emerald-600">{profile.essl_status ?? "Active"}</span>
                </p>
              </div>
            </div>
            <Link href={`${base}/my-info`}
              className="inline-flex h-9 shrink-0 items-center gap-2 border border-slate-300 px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900">
              <MdPerson className="text-base" /> View my info
            </Link>
          </div>
          <dl className="grid grid-cols-2 border-t border-slate-200 sm:grid-cols-4">
            {[
              { k: "Shift", v: shiftName ? `${fmtShiftTime(shiftFrom)} – ${fmtShiftTime(shiftTo)}` : "Not assigned" },
              { k: "Today", v: fmtDate(todayIso, { weekday: "short", day: "2-digit", month: "short" }) },
              { k: "Checked in", v: today?.check_in ? fmtTime(today.check_in) : "Not yet" },
              { k: "Attendance this month", v: `${s.attendance_rate}%` },
            ].map((x, idx) => (
              <div key={x.k} className={`px-6 py-4 ${idx % 2 ? "border-l border-slate-200" : ""} ${idx === 2 ? "border-t border-slate-200 sm:border-l sm:border-t-0" : ""} ${idx === 3 ? "border-t border-slate-200 sm:border-t-0" : ""}`}>
                <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">{x.k}</dt>
                <dd className="mt-1 text-[15px] font-semibold tabular-nums text-slate-900">{x.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Card title="Today's attendance" subtitle={today?.check_in ? "Recorded by biometric machine" : "No punch recorded yet today"}
          action={<RefreshButton onClick={reload} loading={loading} />}>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-emerald-50 p-3"><MdLogin className="mx-auto text-xl text-emerald-600" /><p className="mt-1 text-[11px] uppercase text-slate-500">Check-in</p><p className="text-[15px] font-semibold text-slate-900">{fmtTime(today?.check_in)}</p></div>
            <div className="bg-rose-50 p-3"><MdAccessTime className="mx-auto text-xl text-rose-600" /><p className="mt-1 text-[11px] uppercase text-slate-500">Check-out</p><p className="text-[15px] font-semibold text-slate-900">{fmtTime(today?.check_out)}</p></div>
            <div className="bg-sky-50 p-3"><MdTimer className="mx-auto text-xl text-sky-600" /><p className="mt-1 text-[11px] uppercase text-slate-500">Worked</p><p className="text-[15px] font-semibold text-slate-900">{fmtDuration(today?.duration_min)}</p></div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[13px]">
            {today ? <StatusBadge status={today.check_in ? (today.status === "pending" ? "present" : today.status) : today.status} /> : <span />}
            <span className="text-slate-500">{today?.punches?.length ?? 0} punch{(today?.punches?.length ?? 0) === 1 ? "" : "es"} today</span>
          </div>
        </Card>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="emerald" icon={<MdCheckCircle />} label={`Present · ${MONTHS[month.month - 1]}`} value={s.present + s.half_day * 0.5} hint={`${s.half_day} half day${s.half_day === 1 ? "" : "s"} · ${s.absent} absent`} />
        <StatCard tone="amber" icon={<MdWarningAmber />} label="Late marks" value={s.late} hint={`${Math.floor(s.late / 3)} leave(s) from lates · ${s.early_exit} early exit`} />
        <StatCard tone="sky" icon={<MdSchedule />} label="Avg. working hours" value={fmtDuration(s.avg_minutes)} hint={`${fmtDuration(s.total_minutes)} this month`} />
        <StatCard tone="violet" icon={<MdBeachAccess />} label="Leave balance" value={totalLeft} hint={leaves.map((l) => `${l.short_name ?? l.leave_type_name} ${l.remaining_leaves}`).join(" · ") || "No leave types"} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        {/* stays pinned below the header while the right column scrolls, then releases at its end */}
        <div className="space-y-6 xl:sticky xl:top-[4.5rem] xl:col-span-2">
          <Card title="Attendance trend" subtitle="Last 6 months · from biometric attendance (eSSL)"
            action={<Link href={`${base}/attendance-history/analytics`} className="text-[13px] font-semibold text-[#008CD3] hover:underline">Full analytics →</Link>}>
            {trendData.length ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="present" name="Present" stackId="a" fill="#10B981" />
                    <Bar dataKey="half_day" name="Half day" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="absent" name="Absent" stackId="a" fill="#F43F5E" />
                    <Bar dataKey="weekly_off" name="Weekly off" stackId="a" fill="#CBD5E1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState>No biometric attendance found for your employee code yet.</EmptyState>}
          </Card>

          <Card title={`${MONTHS[month.month - 1]} ${month.year} calendar`} subtitle={`Attendance rate ${s.attendance_rate}% · ${s.present_credit} present-day credit`}
            action={<Link href={`${base}/attendance-history`} className="text-[13px] font-semibold text-[#008CD3] hover:underline">Daily records →</Link>}>
            <AttendanceMonthCalendar compact year={month.year} month={month.month} days={month.days} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Leave balance" subtitle="Company leave types from biometric (eSSL)"
            action={<Link href={`${base}/my-leaves?apply=1`} className="bg-[#008CD3] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#0077B6]">Apply leave</Link>}>
            {leaves.length ? (
              <ul className="space-y-4">
                {leaves.map((l) => {
                  const pct = l.total_leaves ? Math.round((l.remaining_leaves / l.total_leaves) * 100) : 0;
                  return (
                    <li key={l.leave_type_id}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-slate-800">{l.leave_type_name} {l.short_name ? <span className="text-slate-400">({l.short_name})</span> : null}</span>
                        <span className="tabular-nums text-slate-600"><b className="text-slate-900">{l.remaining_leaves}</b> / {l.total_leaves}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden bg-slate-100">
                        <div className="h-full bg-[#008CD3]" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-[11.5px] text-slate-500">{l.used_leaves} used{Number(l.carry_forward_limit) ? ` · carry forward up to ${Number(l.carry_forward_limit)}` : ""}</p>
                    </li>
                  );
                })}
              </ul>
            ) : <EmptyState>No leave balance assigned.</EmptyState>}
          </Card>

          <Card title="Recent punches" subtitle="Biometric machine log"
            action={<Link href={`${base}/attendance-history/punches`} className="text-[13px] font-semibold text-[#008CD3] hover:underline">All →</Link>}>
            {recent_punches.length ? (
              <ul className="divide-y divide-slate-100">
                {recent_punches.map((p) => (
                  <li key={p.punch_at} className="flex items-center justify-between py-2.5 text-[13px]">
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center bg-sky-50 text-sky-600"><MdFingerprint /></span>
                      <span><span className="font-medium text-slate-900">{fmtTime(p.punch_at)}</span><span className="block text-[11.5px] text-slate-500">{fmtDate(p.punch_at, { weekday: "short", day: "2-digit", month: "short" })}</span></span>
                    </span>
                    <span className="text-right text-[12px] text-slate-500">{p.device_name ?? `Device ${p.essl_device_id ?? "—"}`}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>No punches found.</EmptyState>}
          </Card>

          <Card title="Biometric enrollment">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center bg-emerald-50 text-2xl text-emerald-600"><MdFingerprint /></span>
              <div className="text-[13px] text-slate-600">
                <p>Machine code <b className="text-slate-900">{biometric.device_code ?? "—"}</b></p>
                <p className="mt-0.5">{biometric.enrolled.length ? biometric.enrolled.map((b) => `${b.templates} ${b.type.toLowerCase()} template${b.templates === 1 ? "" : "s"}`).join(" · ") : "Not enrolled on any device"}</p>
              </div>
            </div>
          </Card>

          <Card title="Upcoming holidays">
            {holidays.length ? (
              <ul className="space-y-3">
                {holidays.map((h) => (
                  <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center gap-3 text-[13px]">
                    <span className="flex h-10 w-10 flex-col items-center justify-center bg-violet-50 text-violet-700">
                      <span className="text-[10px] font-semibold uppercase leading-none">{fmtDate(h.holiday_date, { month: "short" })}</span>
                      <span className="text-sm font-bold leading-tight">{h.holiday_date.slice(8)}</span>
                    </span>
                    <span className="font-medium text-slate-800">{h.holiday_name}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="flex items-center gap-2 text-[13px] text-slate-500"><MdCelebration className="text-lg text-violet-400" /> No upcoming holidays published.</p>}
          </Card>

          <Card title="Quick links" bodyClassName="grid grid-cols-2 gap-2">
            {[
              { href: `${base}/attendance-history`, label: "Daily records", icon: <MdEventAvailable /> },
              { href: `${base}/attendance-history/analytics`, label: "Analytics", icon: <MdInsights /> },
              { href: `${base}/attendance-history`, label: "Regularize", icon: <MdAccessTime /> },
              { href: `${base}/attendance-history/rules`, label: "Rules & policy", icon: <MdRule /> },
            ].map((q) => (
              <Link key={q.href} href={q.href} className="flex items-center gap-2 border border-slate-200 px-3 py-2.5 text-[13px] font-medium text-slate-700 transition hover:border-[#008CD3]/40 hover:bg-sky-50/60 hover:text-[#0077B6]">
                <span className="text-lg text-[#008CD3]">{q.icon}</span>{q.label}
              </Link>
            ))}
          </Card>
        </div>
      </div>
      {data.last_sync ? <p className="text-right text-[11.5px] text-slate-400">Biometric data last synced {new Date(data.last_sync).toLocaleString("en-IN")}</p> : null}
    </div>
  );
}
