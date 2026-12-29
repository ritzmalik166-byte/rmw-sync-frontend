"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  FaArrowRight, FaArrowRightFromBracket, FaArrowRightToBracket, FaCalendarCheck, FaCalendarDays, FaChartColumn, FaFingerprint, FaMugHot,
  FaRegClock, FaRotateRight, FaTabletScreenButton, FaTriangleExclamation,
} from "react-icons/fa6";
import { type PunchesData, fmtDate, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { DAY_STYLE, type ViewedPerson, HistoryHero, HistoryStatGroup, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";

type Punch = PunchesData["punches"][number];
type View = "days" | "insights";

const PRESETS = [7, 30, 90];
const SHORT_LIST = 8; // days shown first on phones and tablets
const IN = "var(--color-hr-success)";
const OUT = "var(--color-hr-absent)";
const ICON = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";
const tick = { fontSize: 12, fill: "var(--color-hr-muted)" };

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return ymd(d);
}
const machineOf = (p: Punch) => p.device_name ?? `Device ${p.essl_device_id ?? "—"}`;
const hourOf = (p: Punch) => Number(p.punch_at.match(/(\d{2}):\d{2}/)?.[1] ?? 0);
const hourLabel = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;

/** Average clock time of day, e.g. "9:42 AM". */
function avgTime(list: Punch[]) {
  const mins = list.flatMap((p) => {
    const m = p.punch_at.match(/(\d{2}):(\d{2})/);
    return m ? [Number(m[1]) * 60 + Number(m[2])] : [];
  });
  if (!mins.length) return "—";
  const avg = Math.round(mins.reduce((a, m) => a + m, 0) / mins.length);
  return fmtTime(`${String(Math.floor(avg / 60)).padStart(2, "0")}:${String(avg % 60).padStart(2, "0")}`);
}

/** One day: date tile, then every punch in order (machines alternate in / out). */
function PunchDay({ date, list, isToday, className }: { date: string; list: Punch[]; isToday: boolean; className: string }) {
  const open = list.length % 2 === 1;
  const machines = [...new Set(list.map(machineOf))];
  return (
    <li className={`flex gap-3 rounded-xl border border-hr-line bg-white p-2 ${className}`}>
      <span className={`flex h-[46px] w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${DAY_STYLE[isToday ? "today" : open ? "late" : "present"].cell}`} aria-hidden>
        <b className="text-[14px] leading-5 tabular-nums">{date.slice(8, 10)}</b>
        <span className="text-[11px] font-semibold uppercase leading-3 text-hr-muted">{fmtDate(date, { month: "short" })}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <h3 className="text-[13px] font-semibold leading-5"><span className="sr-only">{fmtDate(date)}, </span>{fmtDate(date, { weekday: "long" })}</h3>
          {open ? (
            <span className={`rounded-md px-1.5 text-[11px] font-semibold leading-5 ${isToday ? "bg-hr-half-soft text-hr-primary" : "bg-hr-late-soft text-hr-late-ink"}`}>{isToday ? "Still in" : "No out punch"}</span>
          ) : null}
          <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-hr-muted"><FaFingerprint className="text-hr-leave-ink" aria-hidden />{list.length} punch{list.length === 1 ? "" : "es"}</span>
        </div>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {list.map((p, i) => {
            const isIn = i % 2 === 0;
            return (
              <li key={`${p.source_table}-${p.device_log_id}`}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] leading-4 ${isIn ? "bg-hr-success-soft text-hr-success-ink" : "bg-hr-absent-soft text-hr-absent-ink"}`}>
                {isIn ? <FaArrowRightToBracket aria-hidden /> : <FaArrowRightFromBracket aria-hidden />}
                <span className="sr-only">{isIn ? "In" : "Out"}</span>
                <b className="whitespace-nowrap font-semibold tabular-nums">{fmtTime(p.punch_at)}</b>
                {machines.length > 1 ? <span className="text-[11px]">{machineOf(p)}</span> : null}
              </li>
            );
          })}
        </ul>
        {machines.length === 1 ? <p className="mt-1 flex items-center gap-1.5 text-[11.5px] leading-4 text-hr-muted"><FaTabletScreenButton aria-hidden />{machines[0]}</p> : null}
      </div>
    </li>
  );
}

/** Machine punches: the signed-in employee's own, or `person`'s for HR and admins. */
export default function PunchLog({ person }: { person?: ViewedPerson }) {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const today = ymd(new Date());
  const [range, setRange] = useState(() => ({ from: daysAgo(30), to: today }));
  const [view, setView] = useState<View>("days"); // phone and tablet show one at a time
  const [all, setAll] = useState(false);
  const { data, loading, error, reload } = useEmployeePortal<PunchesData>(orgId, "punches", person ? { ...range, user_id: person.id } : range);

  const byDay = useMemo(() => {
    const map = new Map<string, Punch[]>();
    for (const p of data?.punches ?? []) map.set(p.punch_date, [p, ...(map.get(p.punch_date) ?? [])]); // API is newest first
    return [...map.entries()];
  }, [data]);

  const { hours, machines, ins, outs } = useMemo(() => {
    const byHour = new Map<number, { in: number; out: number }>();
    const byMachine = new Map<string, number>();
    let ins = 0, outs = 0;
    for (const [, list] of byDay) {
      list.forEach((p, i) => {
        const h = byHour.get(hourOf(p)) ?? { in: 0, out: 0 };
        if (i % 2 === 0) { h.in++; ins++; } else { h.out++; outs++; }
        byHour.set(hourOf(p), h);
        byMachine.set(machineOf(p), (byMachine.get(machineOf(p)) ?? 0) + 1);
      });
    }
    const keys = [...byHour.keys()];
    const first = Math.min(...keys), last = Math.max(...keys);
    return {
      ins, outs,
      hours: keys.length ? Array.from({ length: last - first + 1 }, (_, i) => ({ label: hourLabel(first + i), ...(byHour.get(first + i) ?? { in: 0, out: 0 }) })) : [],
      machines: [...byMachine.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [byDay]);

  const past = byDay.filter(([d]) => d !== today);
  const total = data?.punches.length ?? 0;
  const weekend = byDay.filter(([d]) => [0, 6].includes(new Date(`${d}T00:00:00`).getDay())).length;
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");
  const dateCls = "h-9 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 text-[12px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-hr-primary/40 md:h-8 md:w-[122px] md:flex-none";

  return (
    <div className="space-y-4 text-hr-ink">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art={person?.photo} title={person?.name ?? "Punch log"} subtitle={person ? person.about : data ? `Code ${data.device_code || "—"}` : "From biometric machine"} actions={
          <>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-hr-line bg-hr-subtle p-1 max-md:w-full" role="group" aria-label="Quick range">
              {PRESETS.map((n) => {
                const on = range.to === today && range.from === daysAgo(n);
                return (
                  <button key={n} type="button" onClick={() => setRange({ from: daysAgo(n), to: today })} aria-pressed={on} aria-label={`Last ${n} days`}
                    className={`h-9 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold transition md:h-8 ${on ? "bg-hr-primary text-white" : "hover:bg-hr-half-soft hover:text-hr-primary"}`}>
                    {n}<span className="md:hidden"> days</span><span className="max-md:hidden">d</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-hr-line bg-hr-subtle p-1 max-md:w-full">
              <input type="date" aria-label="From date" className={dateCls} value={range.from} max={range.to}
                onChange={(e) => e.target.value && setRange((r) => ({ ...r, from: e.target.value }))} />
              <FaArrowRight className="shrink-0 text-[11.5px] text-hr-primary" aria-hidden />
              <input type="date" aria-label="To date" className={dateCls} value={range.to} min={range.from} max={today}
                onChange={(e) => e.target.value && setRange((r) => ({ ...r, to: e.target.value }))} />
            </div>
          </>
        }>
          {data ? (
            <div className={`relative grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
              <HistoryStatGroup title="Punches" note={byDay.length ? `${(total / byDay.length).toFixed(1)} a day` : "No punches"} items={[
                { kind: "today", label: "Total", value: total },
                { kind: "present", label: "In", value: ins, icon: <FaArrowRightToBracket /> },
                { kind: "absent", label: "Out", value: outs, icon: <FaArrowRightFromBracket /> },
              ]} />
              <HistoryStatGroup title="Days" note={`${fmtDate(data.from, { day: "numeric", month: "short" })} – ${fmtDate(data.to, { day: "numeric", month: "short" })}`} items={[
                { kind: "leave", label: "Punched", value: byDay.length, icon: <FaCalendarCheck /> },
                { kind: "late", label: "No out", value: past.filter(([, l]) => l.length % 2 === 1).length, icon: <FaTriangleExclamation /> },
                { kind: "weekly_off", label: "Weekend", value: weekend, icon: <FaMugHot /> },
              ]} />
            </div>
          ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-6"
          icon={<FaRegClock />} iconClassName={`${ICON} bg-hr-leave-soft text-hr-leave-ink`} title="Usual times" subtitle={person ? "Average of all punch days" : "Average of your punch days"}
          action={
            <button type="button" onClick={reload} aria-label="Refresh punch log"
              className="inline-flex h-9 items-center gap-2.5 rounded-xl border border-hr-line bg-hr-subtle px-3.5 text-[13px] font-semibold transition hover:border-hr-primary hover:text-hr-primary">
              <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> <span className="xl:max-[1499px]:hidden">Refresh</span>
            </button>
          }>
          {data ? (
            <>
              <HistoryTiles items={[
                { k: "First", v: avgTime(byDay.map(([, l]) => l[0])), icon: <FaArrowRightToBracket />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
                { k: "Last", v: avgTime(past.filter(([, l]) => l.length > 1).map(([, l]) => l[l.length - 1])), icon: <FaArrowRightFromBracket />, bg: "bg-hr-absent-soft", fg: "text-hr-absent-ink" },
                { k: "Machines", v: machines.length, icon: <FaTabletScreenButton />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
              ]} />
              <p className="flex items-center gap-2 text-[12px] leading-5 text-hr-muted md:max-xl:shrink-0">
                <span className="h-2 w-2 shrink-0 rounded-full bg-hr-success" aria-hidden />
                {data.last_sync ? `Synced ${new Date(data.last_sync).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "Not synced yet"}
              </p>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true" aria-label="Loading punch log">
          {[0, 1].map((i) => <div key={i} className="h-[420px] animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : null}

      {data ? (
        <>
          <HistoryViewSwitch value={view} onChange={setView} options={[
            { id: "days", label: "Punches", icon: <FaFingerprint /> },
            { id: "insights", label: "Insights", icon: <FaChartColumn /> },
          ]} />

          {/* Row 2: two-column grid */}
          <div className={`grid gap-x-[14px] gap-y-4 transition-opacity lg:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`flex min-w-0 flex-col lg:max-[1399px]:px-3.5! ${show("days")}`} bodyClassName="relative flex-1 lg:min-h-[480px]"
              icon={<FaCalendarDays />} iconClassName={`${ICON} bg-hr-absent-soft`} title="Punches by day"
              subtitle={total >= 2000 ? "Newest 2,000 punches only, choose a shorter range" : data.available_from ? `Newest first · log starts ${fmtDate(data.available_from)}` : "Newest first"}>
              {byDay.length ? (
                <ul className="grid content-start gap-2 md:max-lg:grid-cols-2 lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-3.5 lg:overflow-y-auto lg:pr-1.5 lg:[scrollbar-color:var(--color-hr-field)_transparent] lg:[scrollbar-width:thin]">
                  {byDay.map(([date, list], i) => <PunchDay key={date} date={date} list={list} isToday={date === today} className={i >= SHORT_LIST && !all ? "max-lg:hidden" : ""} />)}
                </ul>
              ) : <HomeEmpty>No punches recorded in this date range.</HomeEmpty>}
              {byDay.length > SHORT_LIST ? (
                <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 h-10 w-full rounded-xl bg-hr-half-soft text-[13px] font-semibold text-hr-primary transition active:scale-[0.98] lg:hidden">
                  {all ? "Show fewer days" : `Show all ${byDay.length} days`}
                </button>
              ) : null}
            </HomeCard>

            <div className={`grid min-w-0 content-start gap-4 md:max-lg:grid-cols-2 md:max-lg:gap-x-[14px] ${show("insights")}`}>
              <HomeCard className="min-w-0 lg:max-[1399px]:px-3.5!" icon={<FaChartColumn />} iconClassName={`${ICON} bg-hr-leave-soft text-hr-leave-ink`} title="Punches by hour" subtitle={person ? "Usual in and out times" : "When you punch in and out"}>
                {hours.length ? (
                  <>
                    <div className="h-[210px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={hours} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={2}>
                          <CartesianGrid vertical={false} stroke="var(--color-hr-line)" />
                          <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                          <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} width={40} />
                          <Tooltip cursor={{ fill: "rgba(29,78,216,0.06)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--color-hr-line)", fontSize: 12.5, color: "var(--color-hr-ink)" }} itemStyle={{ color: "var(--color-hr-ink)" }} />
                          <Bar isAnimationActive={false} dataKey="in" name="In" fill={IN} radius={[4, 4, 0, 0]} maxBarSize={18} />
                          <Bar isAnimationActive={false} dataKey="out" name="Out" fill={OUT} radius={[4, 4, 0, 0]} maxBarSize={18} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="mt-2 flex justify-center gap-4 text-[11.5px] text-hr-ink">
                      {[["In", IN], ["Out", OUT]].map(([n, c]) => <li key={n} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: c }} aria-hidden />{n}</li>)}
                    </ul>
                  </>
                ) : <HomeEmpty>Nothing to show yet.</HomeEmpty>}
              </HomeCard>

              <HomeCard className="min-w-0 lg:max-[1399px]:px-3.5!" icon={<FaTabletScreenButton />} iconClassName={`${ICON} bg-hr-half-soft text-hr-primary`} title="Machines used" subtitle={person ? "Share of all punches" : "Share of your punches"}>
                {machines.length ? (
                  <ul className="space-y-3">
                    {machines.map(([name, n]) => (
                      <li key={name}>
                        <p className="flex justify-between gap-3 text-[12.5px] leading-5"><span className="truncate font-semibold capitalize">{name}</span><span className="shrink-0 tabular-nums text-hr-muted">{n} · {Math.round((n / total) * 100)}%</span></p>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-hr-fill" aria-hidden><span className="block h-full rounded-full bg-hr-primary" style={{ width: `${(n / total) * 100}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                ) : <HomeEmpty>No machine used in this range.</HomeEmpty>}
                <p className="mt-4 border-t border-hr-line pt-3 text-[11.5px] leading-[18px] text-hr-muted">Machines alternate: the 1st punch of a day is in, the 2nd is out, and so on.</p>
              </HomeCard>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
