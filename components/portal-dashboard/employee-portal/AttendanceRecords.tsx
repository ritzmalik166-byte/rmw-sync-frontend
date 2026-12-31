"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowRightToBracket, FaBriefcase, FaCalendarDays, FaChartColumn, FaCheck, FaChevronLeft, FaChevronRight, FaCircleHalfStroke, FaClipboardList,
  FaDownload, FaFingerprint, FaHourglassHalf, FaLayerGroup, FaMugHot, FaPenToSquare, FaPlane, FaRegClock, FaRotateRight, FaTrophy, FaXmark,
} from "react-icons/fa6";
import {
  type AttendanceDay, type DayStatus, type MonthAttendance, MONTHS, STATUS_META,
  fmtDate, fmtDuration, fmtTime, isLateDay, useEmployeePortal,
} from "@/lib/employeePortal";
import { type RegularizationRow, fetchMyRegularization } from "@/services/regularization";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryCalendar, HistoryDayRow, HistoryHero, HistoryStatGroup, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import DayDetailsModal from "@/components/portal-dashboard/employee-portal/DayDetailsModal";
import SandwichCard from "@/components/portal-dashboard/employee-portal/SandwichCard";
import LateSettlementCard from "@/components/portal-dashboard/employee-portal/LateSettlementCard";
import RegularizationModal from "@/components/portal-dashboard/employee-portal/RegularizationModal";

const FILTERS: { id: "all" | DayStatus | "late"; label: string; icon: React.ReactNode }[] = [
  { id: "all", label: "All", icon: <FaLayerGroup /> },
  { id: "present", label: "Present", icon: <FaCheck /> },
  { id: "late", label: "Late", icon: <FaRegClock /> },
  { id: "half_day", label: "Half day", icon: <FaCircleHalfStroke /> },
  { id: "leave", label: "Leave", icon: <FaPlane /> },
  { id: "absent", label: "Absent", icon: <FaXmark /> },
  { id: "weekly_off", label: "Weekly off", icon: <FaMugHot /> },
];

const REG_BADGE: Record<RegularizationRow["reg_status"], { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-hr-late-soft text-hr-late-ink" },
  hr_pending: { label: "With HR", cls: "bg-hr-half-soft text-hr-primary" },
  approved: { label: "Approved", cls: "bg-hr-success-soft text-hr-success-ink" },
  rejected: { label: "Rejected", cls: "bg-hr-absent-soft text-hr-absent-ink" },
};

/** Average clock time of day, e.g. "9:42 AM". */
function avgTime(values: (string | null)[]) {
  const mins = values.flatMap((v) => {
    const m = v?.match(/(\d{2}):(\d{2})/);
    return m ? [Number(m[1]) * 60 + Number(m[2])] : [];
  });
  if (!mins.length) return "—";
  const avg = Math.round(mins.reduce((a, m) => a + m, 0) / mins.length);
  return fmtTime(`${String(Math.floor(avg / 60)).padStart(2, "0")}:${String(avg % 60).padStart(2, "0")}`);
}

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

/** A person's own attendance, on both dashboards. `path` is where the page lives, so its links stay on the same dashboard. */
export default function AttendanceRecords({ path }: { path: string }) {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const now = new Date();
  const today = ymd(now);
  const current = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const [ym, setYm] = useState(current);
  const [view, setView] = useState<"calendar" | "records">("calendar"); // phone and tablet show one at a time
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [regDay, setRegDay] = useState<AttendanceDay | null | undefined>(undefined); // undefined = closed
  const [detailDay, setDetailDay] = useState<AttendanceDay | null>(null);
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
    if (filter === "late") return past.filter(isLateDay);
    return past.filter((d) => d.status === filter);
  }, [data, filter, today]);

  const s = data?.summary;
  const days = data?.days ?? [];
  const shownMonth = data ? `${MONTHS[data.month - 1]} ${data.year}` : "";
  const longest = days.reduce<AttendanceDay | null>((a, d) => (d.duration_min > (a?.duration_min ?? 0) ? d : a), null);
  const atCurrent = ym.year === current.year && ym.month === current.month;
  const atOldest = ym.year === monthOptions[23].year && ym.month === monthOptions[23].month;
  const shiftMonth = (delta: number) => {
    const d = new Date(ym.year, ym.month - 1 + delta, 1);
    setYm({ year: d.getFullYear(), month: d.getMonth() + 1 });
  };
  const btnCls = "inline-flex h-9 items-center gap-2.5 rounded-xl border border-hr-line bg-hr-subtle px-3.5 text-[13px] font-semibold transition hover:border-hr-primary hover:text-hr-primary disabled:pointer-events-none disabled:opacity-40";
  const arrowCls = "flex h-8 w-8 items-center justify-center rounded-lg text-[12px] transition hover:bg-hr-half-soft hover:text-hr-primary disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="space-y-4 text-hr-ink">
      <LateSettlementCard orgId={orgId} />
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title="Daily records" subtitle="From biometric machine" actions={
              <>
                <div className="flex h-10 flex-1 items-center justify-between rounded-xl border border-hr-line bg-hr-subtle px-1 md:h-9 md:flex-none">
                  <button type="button" className={arrowCls} onClick={() => shiftMonth(-1)} disabled={atOldest} aria-label="Previous month"><FaChevronLeft aria-hidden /></button>
                  <select aria-label="Month" value={`${ym.year}-${ym.month}`}
                    className="h-8 cursor-pointer rounded-lg bg-transparent px-1 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-hr-primary/40"
                    onChange={(e) => { const [y, m] = e.target.value.split("-").map(Number); setYm({ year: y, month: m }); }}>
                    {monthOptions.map((o) => <option key={`${o.year}-${o.month}`} value={`${o.year}-${o.month}`}>{MONTHS[o.month - 1]} {o.year}</option>)}
                  </select>
                  <button type="button" className={arrowCls} onClick={() => shiftMonth(1)} disabled={atCurrent} aria-label="Next month"><FaChevronRight aria-hidden /></button>
                </div>
                <button type="button" className={`${btnCls} max-md:h-10`} disabled={!rows.length || loading} title="Download the listed days"
                  onClick={() => downloadCsv(rows, `attendance-${ym.year}-${String(ym.month).padStart(2, "0")}.csv`)}>
                  <FaDownload aria-hidden /> CSV
                </button>
                <button type="button" onClick={() => setRegDay(null)}
                  className="inline-flex h-10 items-center justify-center gap-2.5 rounded-xl max-sm:w-full md:h-9 bg-hr-primary px-4 text-[13px] font-semibold text-white transition">
                  <FaPenToSquare aria-hidden /> Regularize
                </button>
              </>
            }>
            {s ? (
              <div className={`relative grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
                <HistoryStatGroup title="Days worked" note={`${s.present_credit} day credit`} items={[
                  { kind: "present", label: "Present", value: s.present },
                  { kind: "half_day", label: "Half day", value: s.half_day },
                  { kind: "late", label: "Late", value: s.late },
                ]} />
                <HistoryStatGroup title="Days away" note={`${s.holiday} holiday${s.holiday === 1 ? "" : "s"}`} items={[
                  { kind: "absent", label: "Absent", value: s.absent },
                  { kind: "leave", label: "Leave", value: s.leave },
                  { kind: "weekly_off", label: "Weekly off", value: s.weekly_off },
                ]} />
              </div>
            ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-6"
          icon={<FaHourglassHalf />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-leave-soft text-hr-leave-ink" title="Working hours" subtitle={shownMonth || "Loading…"}
          action={
            <button type="button" className={btnCls} onClick={() => { reload(); setRegsNonce((n) => n + 1); }} aria-label="Refresh attendance">
              <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> <span className="xl:max-[1499px]:hidden">Refresh</span>
            </button>
          }>
          {s ? (
            <>
              <HistoryTiles items={[
                  { k: "Avg. in", v: avgTime(days.map((d) => d.check_in)), icon: <FaArrowRightToBracket />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
                  { k: "Avg. day", v: fmtDuration(s.avg_minutes), icon: <FaRegClock />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
                  { k: "Total", v: fmtDuration(s.total_minutes), icon: <FaBriefcase />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
                ]} />
              <div className="flex items-center gap-3 md:max-xl:shrink-0">
                <span className="shrink-0 [&>svg]:h-9 [&>svg]:w-10"><ProgressRing value={s.attendance_rate} /></span>
                <p className="text-[13px] leading-5"><b className="text-[15px] tabular-nums">{s.attendance_rate}%</b> attendance</p>
                <p className="ml-auto text-right text-[12px] leading-5 text-hr-muted">{s.worked_days} work days</p>
              </div>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      <SandwichCard data={data?.sandwich} month={shownMonth} />

      {notice ? (
        <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-4 py-2.5 text-[12.5px] font-medium text-hr-success-ink">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="font-semibold underline">Dismiss</button>
        </p>
      ) : null}
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true" aria-label="Loading attendance">
          {[0, 1].map((i) => <div key={i} className="h-[520px] animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : null}

      {/* Phone and tablet: switch between the two panels instead of a long scroll */}
      {s && data ? (
        <HistoryViewSwitch value={view} onChange={setView} options={[
          { id: "calendar", label: "Calendar", icon: <FaCalendarDays /> },
          { id: "records", label: "Records", icon: <FaClipboardList /> },
        ]} />
      ) : null}

      {/* Row 2: calendar sets the height, the records list scrolls inside it */}
      {s && data ? (
        <div className={`grid gap-x-[14px] gap-y-4 transition-opacity lg:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
          <HomeCard className={`@container min-w-0 lg:max-[1399px]:px-3.5! ${view === "calendar" ? "" : "max-lg:hidden"}`} icon={<FaCalendarDays />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-absent-soft" title={`${shownMonth} calendar`} subtitle="Select a day for punches and hours">
            <HistoryCalendar year={data.year} month={data.month} days={days} today={today} onSelect={setDetailDay} />
            <dl className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-hr-line pt-3.5 @min-[430px]:grid-cols-4">
              {[
                { k: "Late time", t: "Total minutes late this month", v: fmtDuration(days.reduce((a, d) => a + (Number(d.late_by_min) || 0), 0)), icon: <FaRegClock />, cls: "bg-hr-late-soft text-hr-late-ink" },
                { k: "Leaves cut", t: "One leave for every 3 late days", v: Math.floor(s.late / 3), icon: <FaPlane />, cls: "bg-hr-half-soft text-hr-primary" },
                { k: longest ? `Best · ${fmtDate(longest.date, { day: "numeric", month: "short" })}` : "Best day", v: fmtDuration(longest?.duration_min), t: "Your longest working day this month", icon: <FaTrophy />, cls: "bg-hr-success-soft text-hr-success-ink" },
                { k: "Punches", t: "Machine punches this month", v: days.reduce((a, d) => a + (Number(d.punch_count) || 0), 0), icon: <FaFingerprint />, cls: "bg-hr-leave-soft text-hr-leave-ink" },
              ].map((x) => (
                <div key={x.k} title={x.t} className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11.5px] sm:h-8 sm:w-8 sm:rounded-xl sm:text-[13.5px] ${x.cls}`} aria-hidden>{x.icon}</span>
                  <div className="min-w-0">
                    <dt className="truncate text-[11px] leading-4 text-hr-muted">{x.k}</dt>
                    <dd className="whitespace-nowrap text-[13px] font-semibold leading-5 tabular-nums">{x.v}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </HomeCard>

          <div className={`relative min-w-0 ${view === "records" ? "" : "max-lg:hidden"}`}>
            <HomeCard className="flex flex-col lg:absolute lg:inset-0 lg:max-[1399px]:px-3.5!" bodyClassName="flex min-h-0 flex-1 flex-col"
              icon={<FaClipboardList />} iconClassName="max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px] bg-hr-fill" title="Day records"
              subtitle={`${rows.length} day${rows.length === 1 ? "" : "s"} listed · newest first`}
              action={<Link href={`${path}/analytics`} className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-hr-primary hover:underline"><FaChartColumn aria-hidden /> Analytics</Link>}>
              <div className="-mx-4 flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:-mx-[21px] sm:px-[21px] lg:mx-0 lg:flex-wrap lg:gap-1 lg:overflow-visible lg:px-0" role="group" aria-label="Filter days">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12px] lg:h-7 lg:gap-1 lg:rounded-lg lg:px-1.5 lg:text-[11.5px] font-semibold transition ${filter === f.id ? "bg-hr-primary text-white" : "bg-hr-fill text-hr-muted hover:bg-hr-leave-soft hover:text-hr-primary"}`}>
                    <span className="text-[11px]" aria-hidden>{f.icon}</span>{f.label}
                  </button>
                ))}
              </div>
              {rows.length ? (
                <ul className="grid min-h-0 flex-1 content-start gap-2 [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin] md:grid-cols-2 lg:-mr-2.5 lg:grid-cols-1 lg:gap-1.5 lg:overflow-y-auto lg:pr-2">
                  {rows.map((d) => {
                    const reg = regByDate.get(d.date);
                    const badge = reg ? { ...REG_BADGE[reg.reg_status], ...(reg.reg_status === "hr_pending" && reg.forwarded_to_role === "admin" ? { label: "With admin" } : {}) } : null;
                    return (
                      <HistoryDayRow key={d.date} day={d} longest={longest?.duration_min ?? 0} onOpen={() => setDetailDay(d)}
                        regularization={badge ? <span title={`Regularization: ${badge.label.toLowerCase()}`} className={`shrink-0 rounded-lg px-2 text-[11px] font-semibold leading-6 ${badge.cls}`}>{badge.label}</span> : undefined}
                        onRegularize={d.status !== "weekly_off" && d.status !== "holiday" ? () => setRegDay(d) : undefined} />
                    );
                  })}
                </ul>
              ) : <HomeEmpty>No days match this filter.</HomeEmpty>}
            </HomeCard>
          </div>
        </div>
      ) : null}

      {detailDay ? (
        <DayDetailsModal orgId={orgId} day={detailDay} onClose={() => setDetailDay(null)}
          onRegularize={regByDate.has(detailDay.date) ? undefined : (day) => { setDetailDay(null); setRegDay(day); }} />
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
