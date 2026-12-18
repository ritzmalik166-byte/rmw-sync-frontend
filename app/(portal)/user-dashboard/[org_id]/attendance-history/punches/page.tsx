"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { MdDevices, MdEventAvailable, MdFingerprint } from "react-icons/md";
import { type PunchesData, fmtDate, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import {
  Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader, RefreshButton, StatCard,
} from "@/components/portal-dashboard/employee-portal/ui";

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PunchLogPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const today = ymd(new Date());
  const [range, setRange] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return { from: ymd(d), to: today };
  });
  const { data, loading, error, reload } = useEmployeePortal<PunchesData>(orgId, "punches", range);

  const byDay = useMemo(() => {
    const map = new Map<string, PunchesData["punches"]>();
    for (const p of data?.punches ?? []) {
      const list = map.get(p.punch_date) ?? [];
      list.push(p);
      map.set(p.punch_date, list);
    }
    return [...map.entries()].map(([date, list]) => [date, [...list].reverse()] as const);
  }, [data]);
  const devices = new Set((data?.punches ?? []).map((p) => p.device_name ?? p.essl_device_id)).size;
  const input = "h-10 border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15";

  return (
    <div>
      <PageHeader
        title="Punch log"
        description="Every raw punch your fingerprint / face made on the biometric machines."
        actions={
          <>
            <label className="text-[12px] text-slate-500">From <input type="date" className={input} value={range.from} max={range.to}
              onChange={(e) => e.target.value && setRange((r) => ({ ...r, from: e.target.value }))} /></label>
            <label className="text-[12px] text-slate-500">To <input type="date" className={input} value={range.to} min={range.from} max={today}
              onChange={(e) => e.target.value && setRange((r) => ({ ...r, to: e.target.value }))} /></label>
            <RefreshButton onClick={reload} loading={loading} />
          </>
        }
      />

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingBlock rows={3} /> : null}

      {data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard tone="sky" icon={<MdFingerprint />} label="Punches" value={data.punches.length} hint={`Machine code ${data.device_code || "—"}`} />
            <StatCard tone="emerald" icon={<MdEventAvailable />} label="Days with punches" value={byDay.length} hint={`${fmtDate(data.from)} – ${fmtDate(data.to)}`} />
            <StatCard tone="violet" icon={<MdDevices />} label="Machines used" value={devices} hint={data.last_sync ? `Synced ${new Date(data.last_sync).toLocaleString("en-IN")}` : undefined} />
          </div>

          <Card title="Punches by day"
            subtitle={`Machines run in alternate in/out mode: green = in, red = out.${data.available_from ? ` Punch log is available from ${fmtDate(data.available_from)}.` : ""}`}>
            {byDay.length ? (
              <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                {byDay.map(([date, list]) => (
                  <li key={date}>
                    <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#008CD3] shadow" />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[14px] font-semibold text-slate-900">{fmtDate(date, { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}</h3>
                      <span className="text-[12px] text-slate-500">{list.length} punch{list.length === 1 ? "" : "es"} · first {fmtTime(list[0].punch_at)} · last {fmtTime(list[list.length - 1].punch_at)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {list.map((p, i) => (
                        <span key={`${p.source_table}-${p.device_log_id}`}
                          className={`inline-flex items-center gap-2 border px-3 py-1.5 text-[12.5px] ${i % 2 === 0 ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
                          <b className="tabular-nums">{fmtTime(p.punch_at)}</b>
                          <span className="text-[11.5px] opacity-75">{p.device_name ?? `Device ${p.essl_device_id ?? "—"}`}</span>
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            ) : <EmptyState>No punches recorded in this date range.</EmptyState>}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
