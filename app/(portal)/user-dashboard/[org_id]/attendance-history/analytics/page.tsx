"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { MdCheckCircle, MdInsights, MdSchedule, MdWarningAmber } from "react-icons/md";
import { type AnalyticsData, fmtDuration, fmtYm, useEmployeePortal } from "@/lib/employeePortal";
import {
  Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader, RefreshButton, StatCard,
} from "@/components/portal-dashboard/employee-portal/ui";

const tip = { borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 };
const axis = { fontSize: 12, fill: "#64748B" };

export default function AttendanceAnalyticsPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const [months, setMonths] = useState(6);
  const { data, loading, error, reload } = useEmployeePortal<AnalyticsData>(orgId, "analytics", { months });

  const monthly = (data?.monthly ?? []).map((m) => ({
    ...m, label: fmtYm(m.ym),
    avg_hours: Math.round((m.avg_minutes / 60) * 10) / 10,
    rate: m.present + m.half_day + m.absent ? Math.round(((m.present + m.half_day * 0.5) / (m.present + m.half_day + m.absent)) * 100) : 0,
  }));
  // Sat/Sun are weekly offs: only show them if you actually worked on them
  const weekday = (data?.weekday ?? []).filter((w) => !["Sat", "Sun"].includes(w.day) || w.attended > 0).map((w) => ({ ...w, avg_hours: Math.round((w.avg_minutes / 60) * 10) / 10 }));
  const totals = monthly.reduce(
    (a, m) => ({ present: a.present + m.present + m.half_day * 0.5, late: a.late + m.late, minutes: a.minutes + m.total_minutes, absent: a.absent + m.absent }),
    { present: 0, late: 0, minutes: 0, absent: 0 },
  );
  const attended = monthly.reduce((a, m) => a + m.present + m.half_day, 0);

  return (
    <div>
      <PageHeader
        title="Attendance analytics"
        description="Trends calculated from your biometric attendance history (eSSL)."
        actions={
          <>
            <div className="inline-flex border border-slate-200 bg-white p-1 shadow-sm">
              {[3, 6, 12].map((m) => (
                <button key={m} type="button" onClick={() => setMonths(m)}
                  className={`px-3 py-1.5 text-[13px] font-medium transition ${months === m ? "bg-[#008CD3] text-white" : "text-slate-600 hover:bg-slate-100"}`}>
                  {m} months
                </button>
              ))}
            </div>
            <RefreshButton onClick={reload} loading={loading} />
          </>
        }
      />

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingBlock rows={4} /> : null}

      {data && !monthly.length ? <EmptyState>No biometric attendance found for your employee code.</EmptyState> : null}

      {monthly.length ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard tone="emerald" icon={<MdCheckCircle />} label="Days present" value={totals.present} hint={`${totals.absent} absent in ${months} months`} />
            <StatCard tone="amber" icon={<MdWarningAmber />} label="Late marks" value={totals.late} hint={`${Math.floor(totals.late / 3)} leave(s) under 3-lates rule`} />
            <StatCard tone="sky" icon={<MdSchedule />} label="Avg. per day" value={fmtDuration(attended ? totals.minutes / attended : 0)} hint={`${Math.round(totals.minutes / 60)} h total`} />
            <StatCard tone="violet" icon={<MdInsights />} label="Best month" value={[...monthly].sort((a, b) => b.rate - a.rate)[0]?.label ?? "—"} hint={`${[...monthly].sort((a, b) => b.rate - a.rate)[0]?.rate ?? 0}% attendance`} />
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
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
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
                      <linearGradient id="rateFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#008CD3" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#008CD3" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tip} formatter={(v) => [`${v}%`, "Attendance"]} />
                    <Area type="monotone" dataKey="rate" stroke="#008CD3" strokeWidth={2.5} fill="url(#rateFill)" />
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
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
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
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="attended" name="Attended" fill="#10B981" />
                    <Bar dataKey="late" name="Late" fill="#F59E0B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Check-in time distribution" subtitle="How often you arrive in each hour" className="xl:col-span-2">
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
        </div>
      ) : null}
    </div>
  );
}
