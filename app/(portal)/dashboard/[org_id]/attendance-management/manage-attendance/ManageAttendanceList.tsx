"use client";

import { EmptyIcon } from "@/components/portal-dashboard/kit";
import { UsersRound } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBookOpen, FaBuildingUser, FaChevronLeft, FaChevronRight, FaClipboardList,
  FaClock, FaClockRotateLeft, FaDownload, FaHourglassHalf, FaLayerGroup, FaLinkSlash, FaRotateRight, FaSliders, FaUserXmark, FaUsers,
} from "react-icons/fa6";
import ActiveTabs from "@/components/portal-dashboard/ActiveTabs";
import ExportAllEmployeesAttendanceModal from "@/components/portal-dashboard/attendance/ExportAllEmployeesAttendanceModal";
import ExportAttendanceHistoryModal from "@/components/portal-dashboard/attendance/ExportAttendanceHistoryModal";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { DAY_STYLE, HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { HomeCard, HomeEmpty, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useBiometricAttendanceFeed } from "@/hooks/useBiometricAttendanceFeed";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { fmtDate, fmtDuration, fmtTime } from "@/lib/employeePortal";
import { fetchBiometricManageAttendance, type EmployeeAttendanceRow } from "@/services/attendanceHistory";

const POLL_MS = 60_000;
const PAGE = 24;

/** Where someone stands on the chosen day; everyone is in exactly one of these. */
type Bucket = "in" | "late" | "half" | "absent" | "leave" | "off";
/** "open" cuts across the groups: checked in, but no check-out yet. */
type Filter = "all" | "open" | Bucket;
type Sort = "name" | "first_in" | "last_in" | "hours" | "absent";
type Tab = "people" | "office";

type Person = {
  key: string; row: EmployeeAttendanceRow; name: string; code: string; role: string; image: string | null;
  active: boolean; bucket: Bucket; open: boolean; userId: string | null; minutes: number; search: string;
};

/** Same colours and icons as the employee's own attendance pages. */
const BUCKETS: Record<Bucket, { label: string; look: (typeof DAY_STYLE)[keyof typeof DAY_STYLE] }> = {
  in: { label: "On time", look: DAY_STYLE.present },
  late: { label: "Late", look: DAY_STYLE.late },
  half: { label: "Half day", look: DAY_STYLE.half_day },
  absent: { label: "Absent", look: DAY_STYLE.absent },
  leave: { label: "On leave", look: DAY_STYLE.leave },
  off: { label: "Day off", look: DAY_STYLE.weekly_off },
};
const BUCKET_IDS = Object.keys(BUCKETS) as Bucket[];
const CAME: Bucket[] = ["in", "late", "half"];
const AWAY: Bucket[] = ["absent", "leave", "off"];

function bucketOf(row: EmployeeAttendanceRow): Bucket {
  const status = String(row.employee_attendance_status || "").toLowerCase();
  if (status.includes("half")) return "half";
  if (row.is_late || status.includes("late")) return "late";
  if (row.attendance_check_in_time || status === "present") return "in";
  if (status.includes("leave")) return "leave";
  return /off|holiday/.test(status) ? "off" : "absent";
}

function toPerson(row: EmployeeAttendanceRow): Person {
  const uid = row.user_id ?? row.employee_id;
  const userId = uid != null && Number(uid) > 0 ? String(uid) : null;
  const code = row.emp_code?.trim() || row.biometric_employee_code?.trim() || "";
  const name = String(row.employee_name ?? "").trim() || "Unknown", role = String(row.employee_designation ?? "").trim();
  return {
    key: userId ? `u-${userId}` : `d-${code || row.biometric_employee_id || name}`,
    row, name, code: code || "No code", role, image: row.employee_profile_img || null, userId,
    active: row.is_active_employee !== false && row.working !== false, bucket: bucketOf(row), open: Boolean(row.attendance_check_in_time && !row.attendance_check_out_time),
    minutes: (Number(row.employee_working_hours) || 0) * 60,
    search: `${name} ${code} ${row.biometric_employee_code ?? ""} ${role} ${row.employee_email ?? ""} ${row.employee_phone ?? ""}`.toLowerCase(),
  };
}

const matches = (p: Person, f: Filter) => f === "all" || (f === "open" ? p.open : p.bucket === f);
const inTime = (p: Person) => p.row.attendance_check_in_time || "";
const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);
const SORTS: Record<Sort, { label: string; compare: (a: Person, b: Person) => number }> = {
  name: { label: "Name, A to Z", compare: byName },
  // people without a punch go last either way
  first_in: { label: "Earliest check-in", compare: (a, b) => (inTime(a) || "~").localeCompare(inTime(b) || "~") || byName(a, b) },
  last_in: { label: "Latest check-in", compare: (a, b) => inTime(b).localeCompare(inTime(a)) || byName(a, b) },
  hours: { label: "Most hours", compare: (a, b) => b.minutes - a.minutes || byName(a, b) },
  absent: { label: "Most absent this month", compare: (a, b) => (Number(b.row.total_absent_days) || 0) - (Number(a.row.total_absent_days) || 0) || byName(a, b) },
};

function shiftDay(ymd: string, days: number) {
  const d = new Date(`${ymd}T12:00:00`);
  d.setDate(d.getDate() + days);
  return getTodayLocalYmd(d);
}

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

function Badge({ bucket }: { bucket: Bucket }) {
  const { label, look } = BUCKETS[bucket];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-[11.5px] font-semibold ${look.cell} ${look.text}`}><span className="text-[11px]" aria-hidden>{look.icon}</span>{label}</span>;
}

const monthFacts = (r: EmployeeAttendanceRow) => [
  { label: "Present", short: "Pres", value: r.total_present_days, cls: "text-hr-success-ink" }, { label: "Late", short: "Late", value: r.total_check_in_late_days, cls: "text-hr-late-ink" },
  { label: "Absent", short: "Abs", value: r.total_absent_days, cls: "text-hr-absent-ink" }, { label: "Leave", short: "Lv", value: r.total_on_leave_days, cls: "text-hr-primary" },
  ...(r.total_sandwich_days === undefined ? [] : [{ label: "Sandwich", short: "Sw", value: r.total_sandwich_days, cls: r.total_sandwich_days ? "text-hr-absent-ink" : "" }]),
];

/** One category of the day's counts in the page header. Each count lists its people. */
function StatGroup({ title, note, ids, counts, ready, active, onPick }: {
  title: string; note: string; ids: Bucket[]; counts: Record<Filter, number>; ready: boolean; active: Filter | null; onPick: (f: Filter) => void;
}) {
  return (
    <section className="@container flex min-w-0 flex-col rounded-xl border border-hr-line bg-white p-2 pt-2.5 md:pt-3">
      <header className="flex items-baseline justify-between gap-2 px-1.5 md:px-2">
        <h3 className="whitespace-nowrap text-[14px] font-semibold leading-6">{title}</h3>
        <p className="truncate text-[11.5px] leading-5 text-hr-muted">{note}</p>
      </header>
      <div className="mt-1 grid flex-1 grid-cols-3 gap-1 md:mt-2">
        {ids.map((id) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => onPick(id)}
            className={`min-w-0 rounded-xl px-1.5 py-1.5 text-left transition md:px-2 ${active === id ? "bg-hr-half-soft ring-2 ring-hr-primary" : "hover:bg-white"}`}>
            <span className="flex items-center gap-1.5 text-[17.5px] font-semibold leading-9 tabular-nums @min-[285px]:gap-2 @min-[285px]:text-[21px]">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] @min-[285px]:h-8 @min-[285px]:w-8 @min-[285px]:rounded-xl @min-[285px]:text-[13.5px] ${BUCKETS[id].look.solid}`} aria-hidden>{BUCKETS[id].look.icon}</span>
              {ready ? counts[id] : "–"}
            </span>
            <span className="block truncate text-[12px] leading-5 text-hr-ink @min-[285px]:text-[13px]">{BUCKETS[id].label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const TOP_GRID = "grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

export function AttendanceSkeleton() {
  const block = "animate-pulse rounded-xl bg-white";
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading attendance">
      <div className={TOP_GRID}><div className={`h-[290px] ${block}`} /><div className={`h-[290px] ${block}`} /></div>
      <div className={TOP_GRID}><div className={`h-[640px] ${block}`} /><div className={`h-[640px] max-lg:hidden ${block}`} /></div>
    </div>
  );
}

export default function ManageAttendanceList() {
  const orgId = String(useParams()?.org_id ?? "");
  const base = `/dashboard/${orgId}/attendance-management/manage-attendance`;

  const [date, setDate] = useState(() => getTodayLocalYmd());
  const [rows, setRows] = useState<EmployeeAttendanceRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("people");
  const [filter, setFilter] = useState<Filter>("all");
  /** The tab with inactive people. */
  const [left, setLeft] = useState(false);
  const [role, setRole] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [query, setQuery] = useState("");
  const [more, setMore] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [exportOne, setExportOne] = useState<EmployeeAttendanceRow | null>(null);
  const [exportAll, setExportAll] = useState(false);

  const today = getTodayLocalYmd();
  const isToday = date === today;

  // Only the newest request may fill the page, so flicking through days never shows the wrong one.
  const request = useRef(0);
  const load = useCallback(async (day: string, silent = false) => {
    const mine = ++request.current;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("You are not signed in.");
      const [year, month] = day.split("-").map(Number);
      const data = await fetchBiometricManageAttendance(token, orgId, { date: day, month, year });
      if (mine !== request.current) return;
      setRows(Array.isArray(data.employees_attendance_data) ? data.employees_attendance_data : []);
      setError(null);
    } catch (e) {
      if (mine !== request.current) return;
      if (!silent) setRows(null);
      setError(e instanceof Error ? e.message : "Could not load attendance.");
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(date), 0);
    return () => window.clearTimeout(t);
  }, [load, date]);

  const { lastEvent } = useBiometricAttendanceFeed(orgId || undefined);
  const handled = useRef(lastEvent);
  useEffect(() => {
    if (!lastEvent || handled.current === lastEvent) return;
    handled.current = lastEvent;
    if (lastEvent.attendance_date !== date || lastEvent.event_type === "duplicate_check_in" || lastEvent.event_type === "duplicate_check_out") return;
    // not cancelled on re-render: the event is already marked as handled
    window.setTimeout(() => void load(date, true), 0);
  }, [lastEvent, date, load]);

  useEffect(() => {
    if (!isToday) return;
    const t = window.setInterval(() => void load(date, true), POLL_MS);
    return () => window.clearInterval(t);
  }, [isToday, date, load]);

  const all = useMemo(() => (rows ?? []).map(toPerson), [rows]);
  const active = useMemo(() => all.filter((p) => p.active), [all]);
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: active.length, open: 0, in: 0, late: 0, half: 0, absent: 0, leave: 0, off: 0 };
    for (const p of active) { c[p.bucket] += 1; if (p.open) c.open += 1; }
    return c;
  }, [active]);
  const cameIn = counts.in + counts.late + counts.half;
  const rate = active.length ? Math.round((cameIn / active.length) * 100) : 0;
  const punchedOut = active.filter((p) => p.row.attendance_check_in_time && p.row.attendance_check_out_time).length;
  const worked = active.filter((p) => p.minutes > 0);
  const average = worked.length ? worked.reduce((n, p) => n + p.minutes, 0) / worked.length : 0;
  const stillIn = useMemo(() => active.filter((p) => p.open).sort(SORTS.last_in.compare), [active]);
  const missing = useMemo(() => active.filter((p) => p.bucket === "absent").sort(SORTS.absent.compare), [active]);

  const member = useMemo(() => (left ? all.filter((p) => !p.active) : active), [all, active, left]);
  const roles = useMemo(() => [...new Set(member.map((p) => p.role).filter(Boolean))].sort(), [member]);
  const q = useDeferredValue(query).trim().toLowerCase();
  const found = useMemo(
    () => member.filter((p) => matches(p, filter) && (!role || p.role === role) && (!q || p.search.includes(q))).sort(SORTS[sort].compare),
    [member, filter, role, q, sort],
  );
  const shown = found.slice(0, limit);
  const foundRows = useMemo(() => found.map((p) => p.row), [found]);
  const first = loading && !rows;
  const failed = Boolean(error && !rows);
  const num = (n: ReactNode) => (rows ? n : "–");
  const openPerson = openKey ? all.find((p) => p.key === openKey) : undefined;

  const filterName = filter === "all" ? (left ? "Inactive employees" : "Active employees") : filter === "open" ? (isToday ? "In the office now" : "No check-out") : BUCKETS[filter].label;
  const extra = [role, sort !== "name"].filter(Boolean).length;
  const filtered = Boolean(filter !== "all" || extra || query.trim());

  const goTo = (day: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day === date) return;
    if (day > today) { setNotice("You can't choose a future date. Pick today or an earlier day."); return; }
    setNotice(null); setLimit(PAGE); setOpenKey(null); setRows(null); setError(null); setLoading(true); setDate(day);
  };
  const choose = (f: Filter) => { setFilter(f); setLeft(false); setLimit(PAGE); setTab("people"); };
  const clear = () => { setFilter("all"); setRole(""); setSort("name"); setQuery(""); setLimit(PAGE); };
  const historyHref = (p: Person) => (p.userId ? `${base}/0?employee_id=${encodeURIComponent(p.userId)}` : null);

  const [year, month] = date.split("-").map(Number);
  const longDate = fmtDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const exportNote = [
    `Daily view: ${longDate}`, left ? "Inactive employees" : "Active employees", filter !== "all" ? `Showing: ${filterName}` : "", role ? `Role: ${role}` : "",
    q ? `Search: "${q}"` : "", `${people(found.filter((p) => p.userId).length)} linked to the portal, ${found.length} listed`,
  ].filter(Boolean).join(" · ");

  const btn = "inline-flex h-9 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl border border-hr-line bg-hr-subtle px-3.5 text-[13px] font-semibold transition hover:border-hr-primary hover:text-hr-primary disabled:pointer-events-none disabled:opacity-40 max-md:h-10";
  const arrow = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] transition hover:bg-hr-half-soft hover:text-hr-primary disabled:pointer-events-none disabled:opacity-30";
  const chips: { id: Filter; label: string; icon: ReactNode }[] = [
    { id: "all", label: "All", icon: <FaLayerGroup /> },
    ...BUCKET_IDS.map((b) => ({ id: b, label: BUCKETS[b].label, icon: BUCKETS[b].look.icon })),
    { id: "open", label: isToday ? "In office" : "No check-out", icon: <FaBuildingUser /> },
  ];

  const table = (
    <div className="hidden min-h-0 flex-1 overflow-y-auto rounded-xl border border-hr-line bg-white [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin] lg:block">
      <table className="w-full table-fixed text-left text-[12.5px]">
        <colgroup><col /><col className="w-[84px]" /><col className="w-[84px]" /><col className="w-[78px] xl:max-[1399px]:hidden" /><col className="w-[104px]" /><col className="hidden w-[158px] min-[1600px]:table-column" /><col className="w-[88px]" /></colgroup>
        <thead className="sticky top-0 z-[1] bg-hr-fill text-[11.5px] text-hr-muted">
          <tr className="border-b border-hr-line *:px-2.5 *:py-3 *:font-semibold *:first:pl-4 *:last:pr-4">
            <th>Employee</th><th>Check in</th><th>Check out</th><th className="xl:max-[1399px]:hidden">Hours</th><th>Status</th><th className="hidden min-[1600px]:table-cell">This month</th><th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hr-line">
          {shown.map((p) => {
            const href = historyHref(p);
            return (
              <tr key={p.key} className="transition hover:bg-hr-fill *:px-2.5 *:py-2.5 *:first:pl-4 *:last:pr-4">
                <td>
                  <span className="flex min-w-0 items-center gap-3">
                    <UserAvatar name={p.name} image={p.image} className="h-9 w-9 rounded-xl text-[14px]" />
                    <span className="min-w-0">
                      {href ? <Link href={href} title={p.name} className="block truncate text-[13px] font-semibold leading-5 hover:text-hr-primary">{p.name}</Link> : <span title={p.name} className="block truncate text-[13px] font-semibold leading-5">{p.name}</span>}
                      <span className="block truncate text-[11.5px] leading-[18px] text-hr-muted">{[p.code, p.role].filter(Boolean).join(" · ")}</span>
                    </span>
                  </span>
                </td>
                <td className="whitespace-nowrap tabular-nums">{fmtTime(p.row.attendance_check_in_time)}</td>
                <td className="whitespace-nowrap tabular-nums">{fmtTime(p.row.attendance_check_out_time)}{p.minutes ? <span className="hidden text-[11.5px] font-semibold leading-4 xl:max-[1399px]:block">{fmtDuration(p.minutes)}</span> : null}</td>
                <td className="whitespace-nowrap font-semibold tabular-nums xl:max-[1399px]:hidden">{fmtDuration(p.minutes)}</td>
                <td><Badge bucket={p.bucket} /></td>
                <td className="hidden min-[1600px]:table-cell">
                  <span className="grid auto-cols-fr grid-flow-col text-center">
                    {monthFacts(p.row).map((m) => <span key={m.label} title={`${m.label} this month`}><b className={`block text-[13px] leading-[18px] tabular-nums ${m.cls}`}>{m.value ?? 0}</b><span className="block text-[11px] leading-[14px] text-hr-muted">{m.short}</span></span>)}
                  </span>
                </td>
                <td>
                  {href ? (
                    <span className="flex justify-end gap-0.5 text-[13.5px] text-hr-muted *:flex *:h-9 *:w-9 *:items-center *:justify-center *:rounded-full *:transition *:hover:bg-hr-half-soft *:hover:text-hr-primary">
                      <button type="button" onClick={() => setExportOne(p.row)} title="Export" aria-label={`Export attendance of ${p.name}`}><FaDownload aria-hidden /></button>
                      <Link href={href} title="History" aria-label={`Attendance history of ${p.name}`}><FaClockRotateLeft aria-hidden /></Link>
                    </span>
                  ) : <span title="This person is on the biometric machine but not linked to a portal user" className="flex items-center justify-end gap-1.5 text-[11.5px] font-semibold text-hr-late-ink"><FaLinkSlash aria-hidden /> Not linked</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const cards = (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
      {shown.map((p) => (
        <li key={p.key} className="min-w-0">
          <button type="button" aria-haspopup="dialog" onClick={() => setOpenKey(p.key)} className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-hr-line bg-white p-3 text-left transition active:scale-[0.99] active:bg-hr-fill">
            <UserAvatar name={p.name} image={p.image} className="h-[40px] w-[40px] rounded-[14px] text-[16.5px]" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold leading-5">{p.name}</span><Badge bucket={p.bucket} /></span>
              <span className="mt-1 flex items-center gap-2 text-[12px] leading-[18px] text-hr-muted">
                {p.row.attendance_check_in_time ? (
                  <>
                    <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums"><FaArrowRightToBracket className="text-[11px] text-hr-success-ink" aria-label="In" />{fmtTime(p.row.attendance_check_in_time)}</span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums"><FaArrowRightFromBracket className="text-[11px] text-hr-absent-ink" aria-label="Out" />{fmtTime(p.row.attendance_check_out_time)}</span>
                    <span className="ml-auto whitespace-nowrap font-semibold tabular-nums text-hr-ink">{p.minutes ? fmtDuration(p.minutes) : ""}</span>
                  </>
                ) : <span className="truncate">{[p.code, p.role].filter(Boolean).join(" · ")}</span>}
              </span>
            </span>
            <FaChevronRight className="shrink-0 text-[11px] text-hr-primary" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );

  const shortList = (list: Person[], meta: (p: Person) => ReactNode) => (
    <ul className="-mx-1.5 divide-y divide-hr-line">
      {list.slice(0, 6).map((p) => {
        const href = historyHref(p), cls = "flex min-w-0 items-center gap-3 rounded-xl px-1.5 py-2";
        const body = (
          <>
            <UserAvatar name={p.name} image={p.image} className="h-8 w-8 rounded-xl text-[13.5px]" />
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-5">{p.name}</span><span className="block truncate text-[11.5px] leading-[17px] text-hr-muted">{p.role || p.code}</span></span>
            <span className="shrink-0 text-right text-[12px] font-medium tabular-nums text-hr-ink">{meta(p)}</span>
          </>
        );
        return <li key={p.key}>{href ? <Link href={href} className={`${cls} transition hover:bg-hr-fill`}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
      })}
    </ul>
  );
  const seeAll = (f: Filter) => (counts[f] ? <button type="button" onClick={() => choose(f)} className="text-[12.5px] font-semibold text-hr-primary hover:underline">See all {counts[f]}</button> : null);

  const sideCard = "flex min-w-0 flex-col lg:max-[1399px]:px-3.5!";
  const icon = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";
  // side by side on tablets and small laptops, stacked beside the list on wide screens
  const side = (
    <div className={`grid gap-x-[14px] gap-y-4 md:grid-cols-2 xl:min-h-[640px] xl:grid-cols-1 xl:grid-rows-2 ${tab === "office" ? "" : "max-lg:hidden"}`}>
      <HomeCard className={sideCard} icon={<FaBuildingUser />} iconClassName={`${icon} bg-hr-success-soft text-[15px] text-hr-success-ink`} title={isToday ? "In the office" : "No check-out"} subtitle={isToday ? "Latest arrivals first" : "Checked in, never out"} action={seeAll("open")}>
        {stillIn.length ? shortList(stillIn, (p) => fmtTime(p.row.attendance_check_in_time)) : <HomeEmpty>{isToday ? "Nobody is checked in right now" : "Everyone checked out"}</HomeEmpty>}
      </HomeCard>
      <HomeCard className={sideCard} icon={<FaUserXmark />} iconClassName={`${icon} bg-hr-absent-soft text-[15px] text-hr-absent-ink`} title={isToday ? "Not in yet" : "Absent"} subtitle="Days absent this month" action={seeAll("absent")}>
        {missing.length ? shortList(missing, (p) => `${p.row.total_absent_days ?? 0} ${Number(p.row.total_absent_days) === 1 ? "day" : "days"}`) : <HomeEmpty>Nobody is absent</HomeEmpty>}
      </HomeCard>
    </div>
  );

  return (
    <div className="space-y-4 text-hr-ink">
      {/* Row 1: the day on the left, its summary on the right, as on the employee's attendance page */}
      <div className={TOP_GRID}>
        <HistoryHero title="Daily view" subtitle={fmtDate(date, { weekday: "long", day: "numeric", month: "short", year: "numeric" })} actions={
          <>
            <div role="group" aria-label="Attendance date" className="flex h-10 items-center justify-between rounded-xl border border-hr-line bg-hr-subtle px-1 max-md:w-full md:h-9">
              <button type="button" className={arrow} onClick={() => goTo(shiftDay(date, -1))} aria-label="Previous day"><FaChevronLeft aria-hidden /></button>
              <input type="date" aria-label="Date" value={date} max={today} onChange={(e) => goTo(e.target.value)} className="h-8 w-[132px] cursor-pointer rounded-lg bg-transparent px-1 text-[13px] font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-hr-primary/40" />
              <button type="button" className={arrow} disabled={isToday} onClick={() => goTo(shiftDay(date, 1))} aria-label="Next day"><FaChevronRight aria-hidden /></button>
            </div>
            {!isToday ? <button type="button" onClick={() => goTo(today)} className={`${btn} max-md:flex-1`}>Today</button> : null}
            <Link href={`${base}/rules`} aria-label="Rules & policy" title="Rules & policy" className={`${btn} max-md:flex-1`}><FaBookOpen aria-hidden /> <span className="md:max-[1499px]:hidden">Rules</span></Link>
            <button type="button" disabled={!found.some((p) => p.userId)} onClick={() => setExportAll(true)} title="Export the listed people"
              className="inline-flex h-10 items-center justify-center gap-2.5 rounded-xl bg-hr-primary px-4 text-[13px] font-semibold text-white transition disabled:opacity-50 max-md:flex-1 md:h-9">
              <FaDownload aria-hidden /> Export
            </button>
          </>
        }>
          <div className={`relative grid flex-1 gap-3 transition-opacity sm:grid-cols-2 ${loading && rows ? "opacity-60" : ""}`}>
            <StatGroup title="Came in" note={rows ? people(cameIn) : ""} ids={CAME} counts={counts} ready={Boolean(rows)} active={left ? null : filter} onPick={(f) => choose(!left && filter === f ? "all" : f)} />
            <StatGroup title="Away" note={rows ? people(active.length - cameIn) : ""} ids={AWAY} counts={counts} ready={Boolean(rows)} active={left ? null : filter} onPick={(f) => choose(!left && filter === f ? "all" : f)} />
          </div>
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-6"
          icon={<FaHourglassHalf />} iconClassName={`${icon} bg-hr-leave-soft text-hr-leave-ink`} title="Day summary"
          subtitle={isToday ? <span className="inline-flex items-center gap-1.5"><span className="badge-pulse-dot h-1.5 w-1.5 rounded-full bg-hr-success" aria-hidden />Live, updates by itself</span> : "This day is over"}
          action={<button type="button" className={btn} disabled={loading} onClick={() => void load(date, true)} aria-label="Refresh attendance"><FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> <span className="xl:max-[1499px]:hidden">Refresh</span></button>}>
          <HistoryTiles items={[
            { k: isToday ? "In office" : "No out", v: num(counts.open), icon: <FaBuildingUser />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
            { k: "Left", v: num(punchedOut), icon: <FaArrowRightFromBracket />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
            { k: "Avg. hours", v: num(fmtDuration(average)), icon: <FaClock />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
          ]} />
          <div className="flex items-center gap-3 md:max-xl:shrink-0">
            <span className="shrink-0 [&>svg]:h-9 [&>svg]:w-10"><ProgressRing value={rows ? rate : 0} label={`${rate}% came in`} /></span>
            <p className="text-[13px] leading-5"><b className="text-[15px] tabular-nums">{num(`${rate}%`)}</b> came in</p>
            <p className="ml-auto text-right text-[12px] leading-5 text-hr-muted">{rows ? `${cameIn} of ${active.length} people` : failed ? "Not available" : "Loading…"}</p>
          </div>
        </HomeCard>
      </div>

      {notice ? <p role="alert" className="success-banner-enter flex items-center gap-3 rounded-xl border border-hr-late/25 bg-hr-late-soft px-4 py-2.5 text-[13px] font-medium text-hr-late-ink"><span className="flex-1">{notice}</span><button type="button" onClick={() => setNotice(null)} className="h-8 rounded-lg px-2 font-semibold hover:bg-white">OK</button></p> : null}
      {error ? <div className="flex flex-wrap items-center gap-2.5 *:first:flex-1"><ErrorNote>{error}</ErrorNote><button type="button" className={BTN.plain} disabled={loading} onClick={() => void load(date, Boolean(rows))}>Try again</button></div> : null}

      <HistoryViewSwitch value={tab} onChange={setTab} options={[
        { id: "people", label: "People", icon: <FaUsers /> },
        { id: "office", label: isToday ? "In and not in" : "Out and absent", icon: <FaBuildingUser /> },
      ]} />

      {/* Row 2: the side cards set the height on wide screens, the people list scrolls inside it */}
      <div className={rows ? TOP_GRID : ""}>
        <div className={`relative min-w-0 ${tab === "people" ? "" : "max-lg:hidden"}`}>
        <HomeCard className={`flex min-w-0 flex-col lg:max-[1399px]:px-3.5! ${rows ? "lg:max-xl:max-h-[720px] xl:absolute xl:inset-0" : ""}`} bodyClassName="flex min-h-0 flex-1 flex-col"
          icon={<FaClipboardList />} iconClassName={`${icon} bg-hr-fill`} title={filterName}
          subtitle={first ? "Loading…" : failed ? "Could not load" : people(found.length)}
          action={filtered ? <button type="button" className={`${BTN.plain} h-9! px-3!`} onClick={clear}>Clear filters</button> : null}>
          <div className="mb-2.5 shrink-0"><ActiveTabs value={left ? "inactive" : "active"} active={active.length} inactive={all.length - active.length} onChange={(w) => { setLeft(w === "inactive"); setFilter("all"); setRole(""); setLimit(PAGE); }} /></div>
          <div className="mb-2.5 grid shrink-0 grid-cols-[minmax(0,1fr)_44px] gap-2.5 lg:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,1fr))]">
            <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search people" />
            <button type="button" aria-expanded={more} aria-label="More filters" onClick={() => setMore((v) => !v)} className={`relative flex h-10 items-center justify-center rounded-xl border transition lg:hidden ${more ? "border-hr-primary bg-hr-primary text-white" : "border-hr-field bg-white text-hr-primary"}`}>
              <FaSliders aria-hidden />{extra ? <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-hr-absent px-1 text-[11px] font-semibold text-white">{extra}</span> : null}
            </button>
            <div className={`col-span-2 grid-cols-2 gap-2.5 lg:contents ${more ? "grid" : "hidden"}`}>
              <select aria-label="Role" className={FIELD} value={role} onChange={(e) => { setRole(e.target.value); setLimit(PAGE); }}><option value="">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</select>
              <select aria-label="Sort by" className={FIELD} value={sort} onChange={(e) => { setSort(e.target.value as Sort); setLimit(PAGE); }}>{(Object.keys(SORTS) as Sort[]).map((s) => <option key={s} value={s}>{SORTS[s].label}</option>)}</select>
            </div>
          </div>
          <div className="-mx-4 flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:-mx-[21px] sm:px-[21px] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="group" aria-label="Filter people">
            {chips.map((c) => {
              const on = filter === c.id;
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => { setFilter(c.id); setLimit(PAGE); }}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12px] font-semibold transition lg:h-7 lg:rounded-lg lg:px-2 lg:text-[11.5px] ${on ? "bg-hr-primary text-white" : "bg-hr-fill text-hr-muted hover:bg-hr-leave-soft hover:text-hr-primary"}`}>
                  <span className="text-[11px]" aria-hidden>{c.icon}</span>{c.label}
                </button>
              );
            })}
          </div>
          {first ? (
            <div className="grid gap-2.5 sm:max-lg:grid-cols-2" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-[62px] animate-pulse rounded-xl bg-hr-fill" />)}</div>
          ) : failed ? null : found.length ? (
            <>
              {table}{cards}
              {found.length > shown.length ? <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-3 text-[12.5px] text-hr-muted"><span>Showing {shown.length} of {found.length}</span><button type="button" className={BTN.plain} onClick={() => setLimit((n) => n + PAGE * 2)}>Show more</button></div> : null}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-hr-field bg-white/40 px-4 py-10 text-center">
              <EmptyIcon icon={UsersRound} />
              <p className="mt-2 text-[13.5px] font-semibold">{filtered ? "No one matches" : "No attendance for this day"}</p>
              {filtered ? <button type="button" className={`${BTN.plain} mt-3`} onClick={clear}>Clear filters</button> : null}
            </div>
          )}
        </HomeCard>
        </div>
        {rows ? side : null}
      </div>

      {openPerson ? <PersonSheet person={openPerson} date={date} href={historyHref(openPerson)} onClose={() => setOpenKey(null)} onExport={() => { setOpenKey(null); setExportOne(openPerson.row); }} /> : null}
      <ExportAttendanceHistoryModal open={exportOne != null} onClose={() => setExportOne(null)} orgId={orgId} employee={exportOne} />
      <ExportAllEmployeesAttendanceModal open={exportAll} onClose={() => setExportAll(false)} orgId={orgId} employees={foundRows} defaultMonth={month} defaultYear={year} filterDescription={exportNote} />
    </div>
  );
}

/** Phones and tablets: one person's day, month and actions in a bottom sheet. */
function PersonSheet({ person: p, date, href, onClose, onExport }: { person: Person; date: string; href: string | null; onClose: () => void; onExport: () => void }) {
  return (
    <LeaveSheet icon={<FaClock />} title={p.name} subtitle={[p.code, p.role].filter(Boolean).join(" · ")} onClose={onClose}
      footer={href ? <><button type="button" className={BTN.plain} onClick={onExport}><FaDownload aria-hidden /> Export</button><Link href={href} className={BTN.primary}><FaClockRotateLeft aria-hidden /> Full history</Link></> : undefined}>
      <div className="flex items-center justify-between gap-3"><h3 className="text-[13px] font-semibold">{fmtDate(date, { weekday: "short", day: "numeric", month: "long" })}</h3><Badge bucket={p.bucket} /></div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[["Check in", fmtTime(p.row.attendance_check_in_time)], ["Check out", fmtTime(p.row.attendance_check_out_time)], ["Hours", fmtDuration(p.minutes)]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-hr-fill px-1 py-3"><dt className="text-[11.5px] leading-4 text-hr-muted">{k}</dt><dd className="mt-1 whitespace-nowrap text-[14px] font-semibold leading-6 tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <h3 className="mt-5 text-[13px] font-semibold">This month</h3>
      <dl className="mt-2 grid auto-cols-fr grid-flow-col divide-x divide-hr-line rounded-xl border border-hr-line bg-white py-3 text-center">
        {monthFacts(p.row).map((m) => <div key={m.label} className="flex flex-col-reverse"><dt className="text-[11.5px] leading-4 text-hr-muted">{m.label}</dt><dd className={`text-[17px] font-semibold leading-7 tabular-nums ${m.cls}`}>{m.value ?? 0}</dd></div>)}
      </dl>
      {!href ? <p className="mt-4 flex items-center gap-2.5 rounded-xl bg-hr-late-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-late-ink"><FaLinkSlash className="shrink-0" aria-hidden /> Not linked to a portal user, so there is no history to open.</p> : null}
    </LeaveSheet>
  );
}
