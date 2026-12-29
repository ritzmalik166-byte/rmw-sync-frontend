"use client";

import { type ReactNode, useState } from "react";
import { useParams } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  FaBriefcase, FaCalendarDays, FaCalendarWeek, FaChartColumn, FaChartLine, FaFingerprint, FaHourglassHalf, FaRegClock, FaRotateRight, FaTrophy,
} from "react-icons/fa6";
import { type AnalyticsData, fmtDuration, fmtYm, useEmployeePortal } from "@/lib/employeePortal";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { type ViewedPerson, HistoryHero, HistoryStatGroup, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";

const RANGES = [3, 6, 12];
// same colours and order as the trend chart on the home page, bottom to top
const DAY_SERIES = [
  { key: "present", name: "Present", color: "var(--color-hr-success)" },
  { key: "half_day", name: "Half day", color: "var(--color-hr-half)" },
  { key: "absent", name: "Absent", color: "var(--color-hr-absent)" },
  { key: "weekly_off", name: "Weekly off", color: "var(--color-hr-idle)" },
];
const WEEKDAY_SERIES = [
  { key: "attended", name: "Attended", color: "var(--color-hr-success)" },
  { key: "late", name: "Late", color: "var(--color-hr-late)" },
];

const tick = { fontSize: 12, fill: "var(--color-hr-muted)" };
const xAxis = { tick, axisLine: false, tickLine: false } as const;
const yAxis = { tick, axisLine: false, tickLine: false, width: 40 } as const;
const margin = { top: 8, right: 8, left: -8, bottom: 0 };
const tip = { contentStyle: { borderRadius: 12, border: "1px solid var(--color-hr-line)", fontSize: 12.5, color: "var(--color-hr-ink)" }, itemStyle: { color: "var(--color-hr-ink)" } };
const barCursor = { fill: "rgba(29,78,216,0.06)" };
const grid = <CartesianGrid vertical={false} stroke="var(--color-hr-line)" />;

type View = "attendance" | "hours" | "patterns";

function Legend({ items }: { items: { key: string; name: string; color: string }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px] text-hr-ink">
      {items.map((t) => (
        <li key={t.key} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: t.color }} aria-hidden />{t.name}</li>
      ))}
    </ul>
  );
}

/** One of two small charts sharing a card. */
function MiniChart({ title, note, children, legend }: { title: string; note: string; children: ReactNode; legend?: ReactNode }) {
  return (
    <section className="min-w-0">
      <h3 className="text-[13px] font-semibold leading-5">{title}</h3>
      <p className="truncate text-[11.5px] leading-[18px] text-hr-muted" title={note}>{note}</p>
      <div className="mt-2 h-[150px]">{children}</div>
      {legend}
    </section>
  );
}

function hourLabel(hour: string) {
  const h = Number(hour.slice(0, 2));
  return `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;
}

/** Attendance trends: the signed-in employee's own, or `person`'s for HR and admins. */
export default function AttendanceAnalytics({ person }: { person?: ViewedPerson }) {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const [months, setMonths] = useState(6);
  const [view, setView] = useState<View>("attendance"); // phone and tablet show one at a time
  const { data, loading, error, reload } = useEmployeePortal<AnalyticsData>(orgId, "analytics", { months, ...(person ? { user_id: person.id } : {}) });

  const rateOf = (m: { present: number; half_day: number; absent: number }) => {
    const working = m.present + m.half_day + m.absent;
    return working ? Math.round(((m.present + m.half_day * 0.5) / working) * 100) : 0;
  };
  const monthly = (data?.monthly ?? []).map((m) => ({
    ...m, label: fmtYm(m.ym), avg_hours: Math.round((m.avg_minutes / 60) * 10) / 10, rate: rateOf(m),
  }));
  // Sat/Sun are weekly offs: only show them if you actually worked on them
  const weekday = (data?.weekday ?? []).filter((w) => !["Sat", "Sun"].includes(w.day) || w.attended > 0);
  const buckets = (data?.checkin_buckets ?? []).map((b) => ({ ...b, label: hourLabel(b.hour) }));

  const sum = (key: "present" | "half_day" | "absent" | "weekly_off" | "late" | "early_exit" | "total_minutes") => monthly.reduce((a, m) => a + m[key], 0);
  const t = { present: sum("present"), half_day: sum("half_day"), absent: sum("absent"), late: sum("late"), minutes: sum("total_minutes"), early: sum("early_exit") };
  const attended = t.present + t.half_day;
  const best = [...monthly].sort((a, b) => b.rate - a.rate)[0];
  const lateDay = [...weekday].sort((a, b) => b.late - a.late)[0];
  const usual = [...buckets].sort((a, b) => b.n - a.n)[0];
  const rate = rateOf(t);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  const cardCls = "min-w-0 lg:max-[1399px]:px-3.5!";
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");

  return (
    <div className="space-y-4 text-hr-ink">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art={person?.photo} title={person?.name ?? "Analytics"} subtitle={person?.about ?? "Trends from biometric machine"} actions={
          <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-hr-line bg-hr-subtle p-1 md:flex-none" role="group" aria-label="Period">
            {RANGES.map((m) => (
              <button key={m} type="button" onClick={() => setMonths(m)} aria-pressed={months === m}
                className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-[13px] font-semibold transition md:h-8 ${months === m ? "bg-hr-primary text-white" : "hover:bg-hr-half-soft hover:text-hr-primary"}`}>
                {m} months
              </button>
            ))}
          </div>
        }>
          {data ? (
            <div className={`relative grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
              <HistoryStatGroup title="Days worked" note={`${t.present + t.half_day * 0.5} day credit`} items={[
                { kind: "present", label: "Present", value: t.present },
                { kind: "half_day", label: "Half day", value: t.half_day },
                { kind: "late", label: "Late", value: t.late },
              ]} />
              <HistoryStatGroup title="Days away" note={plural(t.early, "early exit")} items={[
                { kind: "absent", label: "Absent", value: t.absent },
                { kind: "leave", label: "Leaves cut", value: Math.floor(t.late / 3) },
                { kind: "weekly_off", label: "Weekly off", value: sum("weekly_off") },
              ]} />
            </div>
          ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-6"
          icon={<FaHourglassHalf />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-leave-soft text-hr-leave-ink" title="Working hours" subtitle={`Last ${months} months`}
          action={
            <button type="button" onClick={reload} aria-label="Refresh analytics"
              className="inline-flex h-9 items-center gap-2.5 rounded-xl border border-hr-line bg-hr-subtle px-3.5 text-[13px] font-semibold transition hover:border-hr-primary hover:text-hr-primary">
              <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> <span className="xl:max-[1499px]:hidden">Refresh</span>
            </button>
          }>
          {data ? (
            <>
              <HistoryTiles items={[
                { k: "Avg. day", v: fmtDuration(attended ? t.minutes / attended : 0), icon: <FaRegClock />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
                { k: "Total", v: `${Math.round(t.minutes / 60).toLocaleString("en-IN")} h`, icon: <FaBriefcase />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
                { k: "Best month", v: best?.label ?? "—", icon: <FaTrophy />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
              ]} />
              <div className="flex items-center gap-3 md:max-xl:shrink-0">
                <span className="shrink-0 [&>svg]:h-9 [&>svg]:w-10"><ProgressRing value={rate} /></span>
                <p className="text-[13px] leading-5"><b className="text-[15px] tabular-nums">{rate}%</b> attendance</p>
                <p className="ml-auto text-right text-[12px] leading-5 text-hr-muted">{plural(attended, "work day")}</p>
              </div>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true" aria-label="Loading analytics">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-[320px] animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : null}
      {data && !monthly.length ? <HomeEmpty>No biometric attendance found for {person ? "this" : "your"} employee code.</HomeEmpty> : null}

      {monthly.length ? (
        <>
          <HistoryViewSwitch value={view} onChange={setView} options={[
            { id: "attendance", label: "Attendance", icon: <FaChartColumn /> },
            { id: "hours", label: "Hours", icon: <FaRegClock /> },
            { id: "patterns", label: "Patterns", icon: <FaCalendarWeek /> },
          ]} />

          {/* Row 2: two-column grid of charts */}
          <div className={`grid gap-x-[14px] gap-y-4 transition-opacity md:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`${cardCls} ${show("attendance")}`} icon={<FaCalendarDays />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-absent-soft" title="Monthly attendance" subtitle="Days in each month by status">
              <div className="h-[184px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={margin} barCategoryGap="22%">
                    {grid}
                    <XAxis dataKey="label" {...xAxis} />
                    <YAxis domain={[0, 32]} ticks={[0, 8, 16, 24, 32]} {...yAxis} />
                    <Tooltip cursor={barCursor} {...tip} />
                    {DAY_SERIES.map((d) => <Bar key={d.key} dataKey={d.key} name={d.name} stackId="a" isAnimationActive={false} fill={d.color} stroke="#fff" strokeWidth={1.5} maxBarSize={56} />)}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <Legend items={DAY_SERIES} />
            </HomeCard>

            <HomeCard className={`${cardCls} ${show("attendance")}`} icon={<FaChartLine />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-fill text-hr-primary" title="Attendance rate" subtitle="Present days out of working days">
              <div className="h-[184px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ ...margin, right: 20 }}>
                    <defs>
                      <linearGradient id="rateFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-hr-primary)" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="var(--color-hr-primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    {grid}
                    <XAxis dataKey="label" {...xAxis} />
                    <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" {...yAxis} width={48} />
                    <Tooltip {...tip} formatter={(v) => [`${v}%`, "Attendance"]} />
                    <Area isAnimationActive={false} type="monotone" dataKey="rate" stroke="var(--color-hr-primary)" strokeWidth={2.5} fill="url(#rateFill)" dot={{ r: 4, fill: "var(--color-hr-primary)", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-center text-[11.5px] text-hr-ink">A half day counts as ½{best ? <> · best month <b>{best.label}</b> at <b>{best.rate}%</b></> : null}</p>
            </HomeCard>

            <HomeCard className={`@container md:max-lg:col-span-2 ${cardCls} ${show("hours")}`} icon={<FaRegClock />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-half-soft text-hr-primary" title="Hours and lates" subtitle="Month by month">
              <div className="grid gap-x-5 gap-y-4 @min-[420px]:grid-cols-2">
                <MiniChart title="Average hours" note="Per worked day">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthly} margin={{ ...margin, right: 16 }}>
                      {grid}
                      <XAxis dataKey="label" {...xAxis} />
                      <YAxis domain={[0, "auto"]} unit="h" {...yAxis} />
                      <Tooltip {...tip} formatter={(_, __, item) => [fmtDuration(item.payload.avg_minutes), "Avg. hours"]} />
                      <Line isAnimationActive={false} type="monotone" dataKey="avg_hours" stroke="var(--color-hr-half)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--color-hr-half)", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </MiniChart>
                <MiniChart title="Late marks" note={`${t.late} in total`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthly} margin={margin}>
                      {grid}
                      <XAxis dataKey="label" {...xAxis} />
                      <YAxis allowDecimals={false} {...yAxis} />
                      <Tooltip cursor={barCursor} {...tip} />
                      <Bar isAnimationActive={false} dataKey="late" name="Late marks" fill="var(--color-hr-late)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </MiniChart>
              </div>
            </HomeCard>

            <HomeCard className={`@container md:max-lg:col-span-2 ${cardCls} ${show("patterns")}`} icon={<FaFingerprint />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-success-soft text-hr-success-ink" title={person ? "Patterns" : "Your patterns"} subtitle="By weekday and arrival time">
              <div className="grid gap-x-5 gap-y-4 @min-[420px]:grid-cols-2">
                <MiniChart title="Weekdays" note={lateDay?.late ? `Most lates on ${lateDay.day} (${lateDay.late})` : "No lates in this period"} legend={<Legend items={WEEKDAY_SERIES} />}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekday} margin={margin} barGap={2}>
                      {grid}
                      <XAxis dataKey="day" {...xAxis} />
                      <YAxis allowDecimals={false} {...yAxis} />
                      <Tooltip cursor={barCursor} {...tip} />
                      {WEEKDAY_SERIES.map((d) => <Bar key={d.key} dataKey={d.key} name={d.name} fill={d.color} isAnimationActive={false} radius={[4, 4, 0, 0]} maxBarSize={20} />)}
                    </BarChart>
                  </ResponsiveContainer>
                </MiniChart>
                <MiniChart title="Check-in time" note={usual ? `Usually in the ${usual.label} hour` : "No check-ins in this period"}>
                  {buckets.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={buckets} margin={margin}>
                        {grid}
                        <XAxis dataKey="label" {...xAxis} />
                        <YAxis allowDecimals={false} {...yAxis} />
                        <Tooltip cursor={barCursor} {...tip} />
                        <Bar isAnimationActive={false} dataKey="n" name="Check-ins" fill="var(--color-hr-primary)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <HomeEmpty>No check-ins in this period.</HomeEmpty>}
                </MiniChart>
              </div>
            </HomeCard>
          </div>

          {/* the same numbers for screen readers */}
          <div className="sr-only">
            <table>
              <caption>Attendance by month</caption>
              <thead><tr>{["Month", "Present", "Half day", "Absent", "Weekly off", "Late", "Average hours", "Attendance"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {monthly.map((m) => (
                  <tr key={m.ym}><th scope="row">{m.label}</th><td>{m.present}</td><td>{m.half_day}</td><td>{m.absent}</td><td>{m.weekly_off}</td><td>{m.late}</td><td>{fmtDuration(m.avg_minutes)}</td><td>{m.rate}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
