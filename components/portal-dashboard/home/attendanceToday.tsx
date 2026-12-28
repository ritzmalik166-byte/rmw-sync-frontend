"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Building2, CalendarDays, ChartColumn, RotateCw, SearchX, TriangleAlert } from "lucide-react";
import { Button, DataTable, EmptyState, FilterTabs, Input, SectionCard, Skeleton, SkeletonRows, StatusChip, linkCls, type Tone } from "@/components/portal-dashboard/kit";
import { useLoad } from "@/components/portal-dashboard/home/useLoad";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { ymdToMonthYear } from "@/lib/attendanceKpiFilters";
import { fmtDate, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { useStructureUpdates } from "@/lib/orgStructure";
import { fetchBiometricManageAttendance, type EmployeeAttendanceRow } from "@/services/attendanceHistory";

export type Bucket = "in" | "late" | "half" | "absent" | "leave" | "off";
export type Person = { row: EmployeeAttendanceRow; bucket: Bucket };

/** Where a person stands on a day; everyone is in exactly one group. The server marks people without a punch as absent. */
function bucketOf(row: EmployeeAttendanceRow): Bucket {
  const status = String(row.employee_attendance_status || "").toLowerCase();
  if (row.attendance_check_in_time) return row.is_late || status.includes("late") ? "late" : status.includes("half") ? "half" : "in";
  if (status.includes("leave")) return "leave";
  return /off|holiday/.test(status) ? "off" : "absent";
}

export const toPeople = (rows: EmployeeAttendanceRow[] | undefined): Person[] =>
  (rows ?? []).filter((r) => r.is_active_employee !== false && r.working !== false).map((row) => ({ row, bucket: bucketOf(row) }));

const BUCKETS: Record<Bucket, { label: string; tone: Tone }> = {
  in: { label: "On time", tone: "green" },
  late: { label: "Late", tone: "amber" },
  half: { label: "Half day", tone: "blue" },
  absent: { label: "Not in", tone: "red" },
  leave: { label: "On leave", tone: "violet" },
  off: { label: "Day off", tone: "gray" },
};
type Counts = Record<Bucket, number>;
export function countBuckets(people: Person[]): Counts {
  const counts: Counts = { in: 0, late: 0, half: 0, absent: 0, leave: 0, off: 0 };
  for (const p of people) counts[p.bucket]++;
  return counts;
}
export const cameIn = (c: Counts) => c.in + c.late + c.half;

export const Problem = ({ children }: { children: React.ReactNode }) => <EmptyState icon={TriangleAlert} tone="red" title="Could not load this">{children}</EmptyState>;

// ---------------------------------------------------------------- trend

const DAYS = 6;
/** How far back to look for working days, so that a long holiday cannot cause endless requests. */
const LOOK_BACK = 10;
const SERIES = [
  { id: "present", label: "Present", bar: "bg-hr-success", count: (c: Counts) => c.in + c.half },
  { id: "late", label: "Late", bar: "bg-hr-late", count: (c: Counts) => c.late },
  { id: "out", label: "Not in", bar: "bg-hr-idle", count: (c: Counts) => c.absent + c.leave },
];

function daysBefore(today: string, n: number) {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The API answers for one date, so each earlier day is one request. Those days do not change and are loaded once; today is live. */
export function TrendCard({ orgId, today, people }: { orgId: string; today: string; people: Person[] | null }) {
  const { data, error } = useLoad(useCallback(async (token: string) => {
    const days: { date: string; counts: Counts }[] = [];
    // one after the other, so the home page does not ask the server for all lists at once
    for (let back = 1; back <= LOOK_BACK && days.length < DAYS - 1; back++) {
      const date = daysBefore(today, back);
      const answer = await fetchBiometricManageAttendance(token, orgId, { date, ...ymdToMonthYear(date) });
      const counts = countBuckets(toPeople(answer.employees_attendance_data));
      // nobody came in: a weekly off or a holiday
      if (cameIn(counts)) days.unshift({ date, counts });
    }
    return days;
  }, [orgId, today]));
  const days = data && people ? [...data, { date: today, counts: countBuckets(people) }].map(({ date, counts }) => ({ date, parts: SERIES.map((x) => ({ ...x, n: x.count(counts) })) })) : null;
  const max = Math.max(1, ...(days ?? []).map((d) => d.parts.reduce((sum, p) => sum + p.n, 0)));

  return (
    <SectionCard title="Attendance trend" subtitle="Last six working days" className="flex flex-col">
      {error && !data ? <div className="mt-3.5"><Problem>{error}</Problem></div> : days && !days.some((d) => d.parts.some((p) => p.n)) ? <div className="mt-3.5"><EmptyState icon={ChartColumn} title="No attendance yet">The last working days will show here.</EmptyState></div> : (
        <>
          <ul className="mt-3 flex flex-1 items-end justify-around gap-1" aria-busy={!days || undefined}>
            {days ? days.map(({ date, parts }) => (
              <li key={date} tabIndex={0} aria-label={`${fmtDate(date, { weekday: "long", day: "numeric", month: "short" })}: ${parts.map((p) => `${p.label} ${p.n}`).join(", ")}`}
                className="group relative flex min-w-0 flex-1 flex-col items-center rounded-lg pt-1 hover:bg-hr-subtle focus-visible:outline-offset-0">
                <span className="flex h-[146px] w-[34px] max-w-full flex-col-reverse gap-0.5" aria-hidden>
                  {parts.filter((p) => p.n).map((p) => <span key={p.id} className={`w-full shrink-0 last:rounded-t-[5px] ${p.bar}`} style={{ height: `calc(${(p.n / max) * 100}% - 2px)` }} />)}
                </span>
                <span className={`mt-2 whitespace-nowrap pb-1 text-[12px] leading-4 ${date === today ? "font-semibold" : "text-hr-muted"}`} aria-hidden>{fmtDate(date, { weekday: "short" })} <span className="max-sm:block max-sm:text-center">{Number(date.slice(8))}</span></span>
                <span className="hrms-popup pointer-events-none absolute bottom-[calc(100%-24px)] left-1/2 z-10 hidden w-36 -translate-x-1/2 px-3 py-2 text-[12px] leading-5 group-hover:block group-focus-visible:block" aria-hidden>
                  <b className="block font-semibold">{fmtDate(date, { weekday: "short", day: "2-digit", month: "short" })}</b>
                  {parts.map((p) => <span key={p.id} className="flex items-center gap-1.5 text-hr-muted"><span className={`h-2 w-2 rounded-[2px] ${p.bar}`} />{p.label}<b className="ml-auto font-semibold text-hr-ink">{p.n}</b></span>)}
                </span>
              </li>
            )) : Array.from({ length: DAYS }, (_, i) => <li key={i} className="pb-7 pt-1"><Skeleton className="h-[146px] w-[34px]" /></li>)}
          </ul>
          <ul className="mt-2 flex gap-4 text-[12px]" aria-hidden>{SERIES.map((x) => <li key={x.id} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-[2px] ${x.bar}`} />{x.label}</li>)}</ul>
        </>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------- departments

type Structure = { departments: { id: number; department_name: string }[]; department_members: { user_id: number; department_id: number }[] };
const SHOWN_DEPARTMENTS = 7;

export function DepartmentsCard({ orgId, people }: { orgId: string; people: Person[] | null }) {
  const { data, error, reload } = useEmployeePortal<Structure>(orgId, "/org-structure");
  useStructureUpdates(reload);
  const rows = (() => {
    if (!data || !people) return null;
    const departmentOf = new Map(data.department_members.map((m) => [m.user_id, m.department_id]));
    const names = new Map(data.departments.map((d) => [d.id, d.department_name]));
    const totals = new Map<string, { present: number; total: number }>();
    for (const p of people) {
      const name = names.get(departmentOf.get(Number(p.row.user_id)) ?? 0) ?? "No department";
      const t = totals.get(name) ?? { present: 0, total: 0 };
      totals.set(name, { present: t.present + Number(["in", "late", "half"].includes(p.bucket)), total: t.total + 1 });
    }
    return [...totals].map(([name, t]) => ({ name, ...t })).sort((a, b) => Number(a.name === "No department") - Number(b.name === "No department") || b.total - a.total);
  })();
  return (
    <SectionCard title="Present by department" subtitle="People who came in today">
      <div className="mt-3.5">
        {error && !data ? <Problem>{error}</Problem> : !rows ? <SkeletonRows count={4} /> : data?.departments.length ? (
          <ul className="space-y-3">
            {rows.slice(0, SHOWN_DEPARTMENTS).map((r) => (
              <li key={r.name}>
                <div className="flex justify-between gap-3 text-[13px] leading-4"><span className="truncate font-semibold">{r.name}</span><span className="shrink-0 text-hr-muted">{r.present} of {r.total}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-[3px] bg-hr-track" aria-hidden><div className="h-full rounded-[3px] bg-hr-primary" style={{ width: `${(r.present / r.total) * 100}%` }} /></div>
              </li>
            ))}
            {rows.length > SHOWN_DEPARTMENTS ? <li className="text-[12px] text-hr-muted">and {rows.length - SHOWN_DEPARTMENTS} more</li> : null}
          </ul>
        ) : <EmptyState icon={Building2} title="No departments yet">Add them in Teams &amp; departments.</EmptyState>}
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------- who is in

const TABS: { id: "all" | Bucket; label: string }[] = [{ id: "all", label: "Everyone" }, ...(Object.keys(BUCKETS) as Bucket[]).map((id) => ({ id, label: BUCKETS[id].label }))];
const SHOWN = 8;

export function PeopleToday({ people, error, loading, refreshing, onRefresh, attendanceHref }: {
  people: Person[]; error: string | null; loading: boolean; refreshing: boolean; onRefresh: () => void; attendanceHref?: string;
}) {
  const [tab, setTab] = useState<"all" | Bucket>("all");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const counts = countBuckets(people);
  const list = people.filter((p) => (tab === "all" || p.bucket === tab) && (!q || p.row.employee_name.toLowerCase().includes(q) || (p.row.emp_code ?? "").toLowerCase().includes(q)));
  const tabs = TABS.map((t) => ({ ...t, count: t.id === "all" ? people.length : counts[t.id] })).filter((t) => t.count || t.id === tab || (t.id !== "half" && t.id !== "off"));
  const time = (v: string | null | undefined) => (v ? fmtTime(v) : <span className="text-hr-muted">–</span>);
  return (
    <SectionCard flush title="Who's in today" subtitle="Live from the biometric machine"
      action={
        <div className="flex gap-2 max-sm:w-full">
          <label className="relative block min-w-0 flex-1 sm:w-[190px]">
            <span className="sr-only">Search by name or code</span>
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or code" />
          </label>
          <Button onClick={onRefresh} disabled={refreshing} aria-label="Refresh today's attendance"><RotateCw size={16} className={refreshing ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden /><span className="max-sm:hidden">Refresh</span></Button>
        </div>
      }>
      <div className="px-4 pb-2"><FilterTabs label="Filter people" value={tab} onChange={setTab} options={tabs} /></div>
      {error ? <div className="px-5 pb-4"><Problem>{error}</Problem></div> : null}
      {loading ? <div className="px-5 pb-5"><SkeletonRows count={6} /></div> : list.length ? (
        <DataTable label="Attendance today" rows={list.slice(0, SHOWN)} keyOf={({ row }) => `${row.employee_id}-${row.employee_name}`}
          hrefOf={({ row }) => {
            const id = row.user_id ?? row.employee_id;
            return attendanceHref && Number(id) > 0 ? `${attendanceHref}/0?employee_id=${encodeURIComponent(String(id))}` : undefined;
          }}
          columns={[
            { id: "name", head: "Employee", className: "w-1/2 sm:w-auto", cell: ({ row }) => (
              <span className="flex min-w-0 items-center gap-2.5">
                <UserAvatar view={false} initials={2} name={row.employee_name} image={row.employee_profile_img} className="h-7 w-7 rounded-full text-[11px]" />
                <span className="min-w-0"><span className="block truncate">{row.employee_name}</span>{row.attendance_check_in_time ? <span className="block text-[12px] font-normal text-hr-muted sm:hidden">In {fmtTime(row.attendance_check_in_time)}</span> : null}</span>
              </span>
            ) },
            { id: "code", head: "Code", className: "max-md:hidden", cell: ({ row }) => <span className="text-hr-muted">{row.emp_code || "–"}</span> },
            { id: "in", head: "First punch", className: "whitespace-nowrap max-sm:hidden", cell: ({ row }) => time(row.attendance_check_in_time) },
            { id: "out", head: "Last punch", className: "whitespace-nowrap max-md:hidden", cell: ({ row }) => time(row.attendance_check_out_time) },
            { id: "status", head: "Status", cell: ({ bucket }) => <StatusChip tone={BUCKETS[bucket].tone}>{BUCKETS[bucket].label}</StatusChip> },
          ]} />
      ) : error ? null : (
        <div className="px-5 pb-5 pt-1">{q ? <EmptyState icon={SearchX} title="No one matches your search">Try a different name or code.</EmptyState> : <EmptyState icon={CalendarDays} title="No one in this list">Choose another tab to see more people.</EmptyState>}</div>
      )}
      {list.length ? (
        <p className="flex items-center justify-between gap-3 border-t border-hr-hairline px-5 py-3 text-[12px] text-hr-muted">
          <span>Showing {Math.min(SHOWN, list.length)} of {list.length}</span>
          {attendanceHref ? <Link href={attendanceHref} className={linkCls}>See everyone</Link> : null}
        </p>
      ) : null}
    </SectionCard>
  );
}
