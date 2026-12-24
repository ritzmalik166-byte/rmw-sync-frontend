"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBookOpen, FaBriefcase, FaCalendarDays, FaChartColumn, FaChevronLeft, FaChevronRight,
  FaClipboardList, FaDownload, FaEnvelope, FaFingerprint, FaGift, FaHourglassHalf, FaIdCard, FaLayerGroup, FaPersonWalkingArrowRight, FaPhone, FaPlane,
  FaRegClock, FaRotateRight, FaTrophy, FaUmbrellaBeach, FaUser, FaUserXmark, FaUsers,
} from "react-icons/fa6";
import {
  type AttendanceDay, type DashboardData, type LeaveRequest, type MonthAttendance, type ProfileData,
  MONTHS, STATUS_META, fmtDate, fmtDuration, fmtShiftTime, fmtTime, isLateDay, useEmployeePortal,
} from "@/lib/employeePortal";
import type { EmployeeAttendanceRow } from "@/services/attendanceHistory";
import ExportAttendanceHistoryModal from "@/components/portal-dashboard/attendance/ExportAttendanceHistoryModal";
import AttendanceAnalytics from "@/components/portal-dashboard/employee-portal/AttendanceAnalytics";
import DayDetailsModal from "@/components/portal-dashboard/employee-portal/DayDetailsModal";
import LateSettlementCard from "@/components/portal-dashboard/employee-portal/LateSettlementCard";
import PunchLog from "@/components/portal-dashboard/employee-portal/PunchLog";
import { DAY_STYLE, type ViewedPerson, HistoryCalendar, HistoryDayRow, HistoryHero, HistoryStatGroup, HistoryTiles } from "@/components/portal-dashboard/employee-portal/historyUi";
import { HomeCard, HomeEmpty, HomeStatus, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { DateTile, StatusPill, dateRange, fromLegacy, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";

type Tab = "days" | "analytics" | "leaves" | "punches" | "profile";
type Ym = { year: number; month: number };

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "days", label: "Calendar", icon: <FaCalendarDays /> },
  { id: "analytics", label: "Analytics", icon: <FaChartColumn /> },
  { id: "leaves", label: "Leaves", icon: <FaPlane /> },
  { id: "punches", label: "Punches", icon: <FaFingerprint /> },
  { id: "profile", label: "Profile", icon: <FaUser /> },
];

/** Each filter works on the calendar and on the list of days. */
const FILTERS: { id: string; label: string; icon: ReactNode; match: (d: AttendanceDay) => boolean }[] = [
  { id: "all", label: "All", icon: <FaLayerGroup />, match: () => true },
  { id: "present", label: "Present", icon: DAY_STYLE.present.icon, match: (d) => d.status === "present" },
  { id: "late", label: "Late", icon: DAY_STYLE.late.icon, match: isLateDay },
  { id: "half_day", label: "Half day", icon: DAY_STYLE.half_day.icon, match: (d) => d.status === "half_day" },
  { id: "early", label: "Left early", icon: <FaPersonWalkingArrowRight />, match: (d) => d.early_by_min > 0 && Boolean(d.check_out) },
  { id: "leave", label: "Leave", icon: DAY_STYLE.leave.icon, match: (d) => d.status === "leave" },
  { id: "absent", label: "Absent", icon: DAY_STYLE.absent.icon, match: (d) => d.status === "absent" },
  { id: "weekly_off", label: "Week off", icon: DAY_STYLE.weekly_off.icon, match: (d) => d.status === "weekly_off" },
  { id: "holiday", label: "Holiday", icon: DAY_STYLE.holiday.icon, match: (d) => d.status === "holiday" },
];

const SHORT_LIST = 8; // days listed on phones and tablets before "Show all"
const TOP_GRID = "grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";
const ICON = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";
const CARD = "min-w-0 lg:max-[1399px]:px-3.5!";
const SIDE = "flex h-full min-w-0 flex-col";
const BTN = "inline-flex h-10 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-3.5 text-[13px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] disabled:pointer-events-none disabled:opacity-40";
const SCROLL = "[scrollbar-color:#cdbff5_transparent] [scrollbar-width:thin]";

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

const dateTime = (v: string | null | undefined) =>
  v ? new Date(v.replace(" ", "T")).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

export function ProfileSkeleton() {
  const block = "animate-pulse rounded-[18px] bg-white/70";
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading attendance">
      <div className={`h-[56px] ${block}`} />
      <div className={TOP_GRID}><div className={`h-[290px] ${block}`} /><div className={`h-[290px] ${block}`} /></div>
      <div className="grid gap-[14px] lg:grid-cols-2"><div className={`h-[520px] ${block}`} /><div className={`h-[520px] max-lg:hidden ${block}`} /></div>
    </div>
  );
}

function MonthStepper({ value, onChange, className = "" }: { value: Ym; onChange: (v: Ym) => void; className?: string }) {
  const now = new Date();
  const options = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const at = options.findIndex((o) => o.year === value.year && o.month === value.month);
  const arrow = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] transition hover:bg-[#ece5ff] hover:text-[#5a34cb] disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className={`flex h-10 items-center justify-between rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-1 shadow-[0_2px_5px_rgba(88,70,140,0.1)] md:h-9 ${className}`}>
      <button type="button" className={arrow} onClick={() => onChange(options[at + 1])} disabled={at === options.length - 1} aria-label="Previous month"><FaChevronLeft aria-hidden /></button>
      <select aria-label="Month" value={at} onChange={(e) => onChange(options[Number(e.target.value)])}
        className="h-8 cursor-pointer rounded-lg bg-transparent px-1 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#6b42e0]/40">
        {options.map((o, i) => <option key={i} value={i}>{MONTHS[o.month - 1]} {o.year}</option>)}
      </select>
      <button type="button" className={arrow} onClick={() => onChange(options[at - 1])} disabled={at === 0} aria-label="Next month"><FaChevronRight aria-hidden /></button>
    </div>
  );
}

/** Icon, label and value on one line, used in the side cards. */
function Line({ icon, tone, label, value, stacked = false }: { icon: ReactNode; tone: string; label: string; value: ReactNode; stacked?: boolean }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${tone}`} aria-hidden>{icon}</span>
      <div className={`min-w-0 flex-1 ${stacked ? "" : "flex items-center justify-between gap-3"}`}>
        <dt className={stacked ? "text-[11.5px] leading-[18px] text-[#4a4d78]" : "text-[13px] font-semibold leading-5"}>{label}</dt>
        <dd className={`min-w-0 leading-5 [overflow-wrap:anywhere] ${stacked ? "text-[13px] font-semibold" : "text-right text-[12.5px] text-[#3b3f6b]"}`}>{value}</dd>
      </div>
    </div>
  );
}

/** HR / admin view of one employee's attendance. Data: /api/employee-portal/*?user_id= */
export default function EmployeeAttendanceProfile({ employeeId }: { employeeId: string }) {
  const orgId = String(useParams()?.org_id ?? "");
  const base = `/dashboard/${orgId}/attendance-management/manage-attendance`;
  const now = new Date();
  const [tab, setTab] = useState<Tab>("days");
  const [ym, setYm] = useState<Ym>({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [exportOpen, setExportOpen] = useState(false);

  const who = { user_id: employeeId };
  const dash = useEmployeePortal<DashboardData>(orgId, "dashboard", who);
  const month = useEmployeePortal<MonthAttendance>(orgId, "attendance", { ...who, ...ym });
  const profile = useEmployeePortal<ProfileData>(orgId, "profile", who);

  const p = dash.data?.profile;
  if (!p || !dash.data) {
    return dash.error ? (
      <div className="space-y-4 text-[#0b0b4f]">
        <Link href={base} className={BTN}><FaChevronLeft aria-hidden /> Everyone</Link>
        <ErrorBlock message={dash.error} onRetry={dash.reload} />
      </div>
    ) : <ProfileSkeleton />;
  }

  const name = p.user_name || "Employee";
  const inNow = Boolean(dash.data.today?.check_in && !dash.data.today.check_out);
  const person: ViewedPerson = {
    id: employeeId, name,
    about: [p.emp_code || p.device_code, p.designation || p.role_name, p.department_name].filter(Boolean).join(" · "),
    photo: (
      <span className="relative shrink-0">
        <UserAvatar name={name} image={profile.data?.profile.user_image} className="h-[49px] w-[49px] rounded-2xl text-[20px] sm:h-[60px] sm:w-[60px] sm:text-[24.5px]" />
        {inNow ? <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-[#0a9f55]" role="img" aria-label="Checked in now" title="Checked in now" /> : null}
      </span>
    ),
  };
  const exportRow: EmployeeAttendanceRow = {
    employee_id: p.user_id, user_id: p.user_id, emp_code: p.emp_code ?? "", employee_name: p.user_name,
    employee_email: p.user_email, org_id: orgId, employee_designation: p.designation || p.role_name || "",
    employee_profile_img: "", employee_phone: p.user_phone, attendance_check_in_time: "", attendance_check_out_time: "",
    employee_working_hours: 0, employee_attendance_status: "", attendance_date: ymd(now), is_active_employee: true,
    total_attendance_days: 0, total_present_days: 0, total_absent_days: 0, total_on_leave_days: 0,
    total_check_in_on_time_days: 0, total_check_in_late_days: 0,
  };
  const square = `${BTN} w-11 px-0!`;

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      {/* Back, sections and actions: one line on wide screens, two on smaller ones */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Link href={base} aria-label="Back to everyone" title="Back to everyone" className={`${BTN} xl:w-11 xl:px-0!`}><FaChevronLeft aria-hidden /><span className="xl:hidden">Everyone</span></Link>
        <div className="flex gap-2 max-xl:ml-auto xl:order-3">
          {p.user_email ? <a href={`mailto:${p.user_email}`} aria-label={`Email ${name}`} title={p.user_email} className={`${square} max-sm:hidden`}><FaEnvelope aria-hidden /></a> : null}
          {p.user_phone ? <a href={`tel:${p.user_phone}`} aria-label={`Call ${name}`} title={p.user_phone} className={`${square} max-sm:hidden`}><FaPhone aria-hidden /></a> : null}
          <Link href={`${base}/rules`} aria-label="Rules & policy" title="Rules & policy" className={square}><FaBookOpen aria-hidden /></Link>
          <button type="button" onClick={() => setExportOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-4 text-[13px] font-semibold text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)] transition hover:brightness-110"><FaDownload aria-hidden /> Export</button>
        </div>
        <div role="group" aria-label="Sections" className="grid min-w-0 grid-cols-5 gap-1 rounded-2xl border border-[#e0d6ea] bg-white/80 p-1.5 shadow-[0_4px_12px_rgba(88,70,140,0.1)] max-xl:w-full xl:order-2 xl:flex-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}
              className={`flex h-9 min-w-0 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold transition active:scale-[0.98] max-sm:h-[52px] max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px] ${tab === t.id ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "text-[#4a4d78] hover:bg-[#ece5ff] hover:text-[#5a34cb]"}`}>
              <span aria-hidden>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "days" ? <DaysTab orgId={orgId} person={person} dash={dash.data} month={month} ym={ym} setYm={setYm} onReload={() => { dash.reload(); month.reload(); }} fileName={(p.emp_code || name).replace(/\s+/g, "-")} /> : null}
      {tab === "analytics" ? <AttendanceAnalytics person={person} /> : null}
      {tab === "leaves" ? <LeavesTab orgId={orgId} person={person} dash={dash.data} month={month} ym={ym} setYm={setYm} /> : null}
      {tab === "punches" ? <PunchLog person={person} /> : null}
      {tab === "profile" ? <ProfileTab person={person} profile={profile} /> : null}

      <ExportAttendanceHistoryModal open={exportOpen} onClose={() => setExportOpen(false)} orgId={orgId} employee={exportRow} />
    </div>
  );
}

type Loaded<T> = { data: T | null; loading: boolean; error: string | null; reload: () => void };
type MonthProps = { orgId: string; person: ViewedPerson; dash: DashboardData; month: Loaded<MonthAttendance>; ym: Ym; setYm: (v: Ym) => void };

function DaysTab({ orgId, person, dash, month, ym, setYm, onReload, fileName }: MonthProps & { onReload: () => void; fileName: string }) {
  const [filterId, setFilterId] = useState("all");
  const [openDay, setOpenDay] = useState<AttendanceDay | null>(null);
  const [all, setAll] = useState(false);
  const { data, loading, error } = month;
  const today = ymd(new Date());
  const filter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const past = useMemo(() => (data?.days ?? []).filter((d) => d.date <= today).reverse(), [data, today]);
  const rows = past.filter(filter.match);
  const s = data?.summary;
  const days = data?.days ?? [];
  const longest = days.reduce<AttendanceDay | null>((a, d) => (d.duration_min > (a?.duration_min ?? 0) ? d : a), null);
  const label = data ? `${MONTHS[data.month - 1]} ${data.year}` : "";
  const now = dash.today;
  const shift = dash.shift.portal
    ? { name: dash.shift.portal.shift_name, from: dash.shift.portal.start_time, to: dash.shift.portal.end_time }
    : dash.shift.essl ? { name: dash.shift.essl.shift_name, from: dash.shift.essl.begin_time, to: dash.shift.essl.end_time } : null;

  return (
    <>
      <LateSettlementCard orgId={orgId} userId={person.id} />
      <div className={TOP_GRID}>
        <HistoryHero art={person.photo} title={person.name} subtitle={person.about} actions={<MonthStepper value={ym} onChange={setYm} className="max-md:w-full" />}>
          {s ? (
            <div className={`relative grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
              <HistoryStatGroup title="Days worked" note={`${s.present_credit} day credit`} items={[
                { kind: "present", label: "Present", value: s.present }, { kind: "half_day", label: "Half day", value: s.half_day }, { kind: "late", label: "Late", value: s.late },
              ]} />
              <HistoryStatGroup title="Days away" note={plural(s.holiday, "holiday")} items={[
                { kind: "absent", label: "Absent", value: s.absent }, { kind: "leave", label: "Leave", value: s.leave }, { kind: "weekly_off", label: "Weekly off", value: s.weekly_off },
              ]} />
            </div>
          ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className={SIDE} bodyClassName="flex flex-1 flex-col justify-between gap-2.5" icon={<FaRegClock />} iconClassName={`${ICON} bg-[#eee1fd] text-[#6b2fd0]`} title="Today"
          subtitle={now ? <span className="mt-0.5 block [&>span]:h-5 [&>span]:text-[11.5px]"><HomeStatus status={now.status === "pending" && now.check_in ? "present" : now.status} /></span> : "No record yet"}
          action={<button type="button" onClick={onReload} aria-label="Refresh attendance" className={`${BTN} h-9!`}><FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /><span className="xl:max-[1499px]:hidden">Refresh</span></button>}>
          <HistoryTiles items={[
            { k: "In", v: fmtTime(now?.check_in), icon: <FaArrowRightToBracket />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
            { k: "Out", v: fmtTime(now?.check_out), icon: <FaArrowRightFromBracket />, bg: "bg-[#fde2e6]", fg: "text-[#d3123f]" },
            { k: "Worked", v: fmtDuration(now?.duration_min), icon: <FaBriefcase />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
          ]} />
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12px] leading-5"><b className="font-semibold">{shift?.name ?? "No shift assigned"}</b>{shift ? <span className="text-[#4a4d78]">{fmtShiftTime(shift.from)} – {fmtShiftTime(shift.to)}</span> : null}</p>
          <div className="flex items-center gap-3">
            <span className="shrink-0 [&>svg]:h-9 [&>svg]:w-10"><ProgressRing value={s?.attendance_rate ?? 0} /></span>
            <p className="text-[13px] leading-5"><b className="text-[15px] tracking-[-0.02em] tabular-nums">{s ? `${s.attendance_rate}%` : "–"}</b> this month</p>
            <p className="ml-auto text-right text-[11.5px] leading-[18px] text-[#4a4d78]">Synced<br />{dateTime(dash.last_sync)}</p>
          </div>
        </HomeCard>
      </div>

      {error ? <ErrorBlock message={error} onRetry={month.reload} /> : null}

      {data && s ? (
        <>
          <div role="group" aria-label="Filter days" className="hrms-card flex gap-1.5 overflow-x-auto p-2.5 [scrollbar-width:none] lg:flex-wrap">
            {FILTERS.map((f) => {
              const on = f.id === filter.id, n = past.filter(f.match).length;
              return (
                <button key={f.id} type="button" aria-pressed={on} onClick={() => setFilterId(on ? "all" : f.id)}
                  className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[12px] font-semibold transition lg:flex-auto xl:max-[1399px]:px-1.5 ${on ? "bg-[#5a34cb] text-white" : "bg-[#ece5f5] text-[#4a4d78] hover:bg-[#ded2f7] hover:text-[#5a34cb]"} ${n || on ? "" : "opacity-55"}`}>
                  <span className="text-[11px]" aria-hidden>{f.icon}</span>{f.label}<span className={`rounded-md px-1.5 text-[11px] leading-[18px] tabular-nums ${on ? "bg-white/20" : "bg-white/80"}`}>{n}</span>
                </button>
              );
            })}
          </div>

          {/* the calendar sets the height on wide screens, the list scrolls beside it */}
          <div className={`grid gap-x-[14px] gap-y-4 transition-opacity lg:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`@container ${CARD}`} icon={<FaCalendarDays />} iconClassName={`${ICON} bg-[#ffc9cd]`} title={`${label} calendar`} subtitle="Select a day for punches and hours">
              <HistoryCalendar year={data.year} month={data.month} days={days} today={today} onSelect={setOpenDay} matches={filter.id === "all" ? undefined : filter.match} />
              <dl className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-[#e9e0e6] pt-3.5 @min-[480px]:grid-cols-4">
                {[
                  { k: "Avg. day", v: fmtDuration(s.avg_minutes), icon: <FaHourglassHalf />, cls: "bg-[#deecfd] text-[#0b70e0]" },
                  { k: "Late time", v: fmtDuration(days.reduce((a, d) => a + (Number(d.late_by_min) || 0), 0)), icon: <FaRegClock />, cls: "bg-[#ffdcb5] text-[#d95f00]" },
                  { k: longest ? `Best · ${fmtDate(longest.date, { day: "numeric", month: "short" })}` : "Best day", v: fmtDuration(longest?.duration_min), icon: <FaTrophy />, cls: "bg-[#dcf1de] text-[#0a9f55]" },
                  { k: "Total", v: fmtDuration(s.total_minutes), icon: <FaBriefcase />, cls: "bg-[#eee1fd] text-[#6b2fd0]" },
                ].map((x) => (
                  <div key={x.k} className="flex min-w-0 items-center gap-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${x.cls}`} aria-hidden>{x.icon}</span>
                    <div className="min-w-0"><dt className="truncate text-[11px] leading-4 text-[#4a4d78]">{x.k}</dt><dd className="whitespace-nowrap text-[13px] font-bold leading-5 tracking-[-0.02em] tabular-nums">{x.v}</dd></div>
                  </div>
                ))}
              </dl>
            </HomeCard>

            <div className="relative min-w-0">
              <HomeCard className={`${CARD} flex flex-col lg:absolute lg:inset-0`} bodyClassName="flex min-h-0 flex-1 flex-col" icon={<FaClipboardList />} iconClassName={`${ICON} bg-[#e9e5f1]`}
                title={filter.id === "all" ? "Day records" : filter.label} subtitle={`${plural(rows.length)} · newest first`}
                action={<button type="button" disabled={!rows.length} title="Download the listed days" onClick={() => downloadCsv(rows, `${fileName}-${ym.year}-${String(ym.month).padStart(2, "0")}.csv`)} className={`${BTN} h-9!`}><FaDownload aria-hidden /> CSV</button>}>
                {rows.length ? (
                  <ul className={`grid min-h-0 flex-1 content-start gap-2 md:grid-cols-2 lg:-mr-2.5 lg:grid-cols-1 lg:gap-1.5 lg:overflow-y-auto lg:pr-2 ${SCROLL} ${all ? "" : "max-lg:[&>li:nth-child(n+9)]:hidden"}`}>
                    {rows.map((d) => <HistoryDayRow key={d.date} day={d} longest={longest?.duration_min ?? 0} onOpen={() => setOpenDay(d)} regularization={<FaChevronRight className="pointer-events-none shrink-0 text-[11px] text-[#8d87a8]" aria-hidden />} />)}
                  </ul>
                ) : <HomeEmpty>No days match this filter.</HomeEmpty>}
                {rows.length > SHORT_LIST ? <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 h-10 w-full rounded-xl bg-[#ece5ff] text-[13px] font-semibold text-[#5a34cb] transition active:scale-[0.98] lg:hidden">{all ? "Show fewer days" : `Show all ${rows.length} days`}</button> : null}
              </HomeCard>
            </div>
          </div>
        </>
      ) : loading ? <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true">{[0, 1].map((i) => <div key={i} className="h-[520px] animate-pulse rounded-[18px] bg-white/70" />)}</div> : null}

      {openDay ? <DayDetailsModal orgId={orgId} userId={person.id} day={openDay} onClose={() => setOpenDay(null)} /> : null}
    </>
  );
}

const REQUEST_FILTERS = ["all", "pending", "approved", "rejected"] as const;

function LeavesTab({ orgId, person, dash, month, ym, setYm }: MonthProps) {
  const requests = useEmployeePortal<LeaveRequest[]>(orgId, "leave-requests", { user_id: person.id });
  const [status, setStatus] = useState<(typeof REQUEST_FILTERS)[number]>("all");
  const today = ymd(new Date());
  // a cancelled request is not waiting for anybody, so it is only listed under "all"
  const items = (requests.data ?? []).map((l) => ({ ...fromLegacy(l), cancelled: l.status === "cancelled" }));
  const count = (s: (typeof REQUEST_FILTERS)[number]) => (s === "all" ? items : items.filter((l) => l.status === s && !l.cancelled)).length;
  const listed = status === "all" ? items : items.filter((l) => l.status === status && !l.cancelled);
  const total = (key: "total_leaves" | "used_leaves" | "remaining_leaves") => dash.leaves.reduce((a, l) => a + (Number(l[key]) || 0), 0);
  const away = (month.data?.days ?? []).filter((d) => d.date <= today && ["leave", "absent", "half_day"].includes(d.status)).reverse();

  return (
    <>
      <div className={TOP_GRID}>
        <HistoryHero art={person.photo} title={person.name} subtitle={person.about} actions={null}>
          <div className="relative grid gap-3 sm:grid-cols-2">
            <HistoryStatGroup title="Leave balance" note="This leave year" items={[
              { kind: "present", label: "Left", value: total("remaining_leaves"), icon: <FaUmbrellaBeach /> }, { kind: "leave", label: "Used", value: total("used_leaves") }, { kind: "today", label: "Given", value: total("total_leaves"), icon: <FaGift /> },
            ]} />
            <HistoryStatGroup title="Requests" note={requests.data ? `${items.length} in total` : "Loading…"} items={[
              { kind: "present", label: "Approved", value: count("approved") }, { kind: "late", label: "Pending", value: count("pending") }, { kind: "absent", label: "Rejected", value: count("rejected") },
            ]} />
          </div>
        </HistoryHero>
        <HomeCard className={SIDE} icon={<FaGift />} iconClassName={`${ICON} bg-[#eee1fd] text-[#6b2fd0]`} title="Upcoming holidays" subtitle="Company calendar">
          {dash.holidays.length ? (
            <ul className={`divide-y divide-[#efe7ec] text-[12.5px] xl:max-h-[190px] xl:overflow-y-auto ${SCROLL}`}>
              {dash.holidays.map((h) => <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"><span className="min-w-0 font-semibold leading-5">{h.holiday_name}</span><span className="shrink-0 text-[#4a4d78]">{fmtDate(h.holiday_date)}</span></li>)}
            </ul>
          ) : <HomeEmpty>No upcoming holidays.</HomeEmpty>}
        </HomeCard>
      </div>

      <div className="grid gap-x-[14px] gap-y-4 lg:grid-cols-2">
        <HomeCard className={CARD} icon={<FaClipboardList />} iconClassName={`${ICON} bg-[#e9e5f1]`} title="Leave requests" subtitle="Sent from the portal">
          <div role="group" aria-label="Filter requests" className="mb-3 grid grid-cols-4 gap-1.5">
            {REQUEST_FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={status === f} onClick={() => setStatus(f)}
                className={`h-9 rounded-xl text-[12px] font-semibold capitalize transition ${status === f ? "bg-[#5a34cb] text-white" : "bg-[#ece5f5] text-[#4a4d78] hover:bg-[#ded2f7] hover:text-[#5a34cb]"}`}>{f}</button>
            ))}
          </div>
          {requests.error ? <ErrorBlock message={requests.error} onRetry={requests.reload} /> : null}
          {requests.loading && !requests.data ? <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-[#ece5f5]" />)}</div> : null}
          {requests.data ? listed.length ? (
            <ul className={`space-y-2 lg:max-h-[560px] lg:overflow-y-auto ${SCROLL}`}>
              {listed.map((l) => (
                <li key={l.key} className="flex items-start gap-3 rounded-xl border border-[#e9e0ee] bg-white/60 p-2.5">
                  <DateTile date={l.start} status={l.status} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start justify-between gap-2"><b className="min-w-0 text-[13px] font-semibold leading-5">{l.type}</b>{l.cancelled ? <span className="shrink-0 rounded-lg bg-[#e7e8f0] px-2 text-[11.5px] font-semibold leading-6 text-[#4a4d78]">Cancelled</span> : <StatusPill status={l.status} />}</p>
                    <p className="text-[12px] leading-[18px] text-[#3b3f6b]">{dateRange(l.start, l.end)} · {l.duration === "Full day" ? plural(l.days) : l.duration}</p>
                    {l.reason ? <p className="mt-1 text-[12px] leading-[18px] text-[#4a4d78] [overflow-wrap:anywhere]">{l.reason}</p> : null}
                    {l.appliedAt ? <p className="mt-1 text-[11.5px] leading-4 text-[#4a4d78]">Applied {fmtDate(l.appliedAt)}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : <HomeEmpty>{status === "all" ? "No leave requests from this employee." : `No ${status} requests.`}</HomeEmpty> : null}
        </HomeCard>

        <div className="grid min-w-0 gap-4 lg:grid-rows-[auto_1fr]">
          <HomeCard className={CARD} icon={<FaUmbrellaBeach />} iconClassName={`${ICON} bg-[#dcf1de] text-[#0a9f55]`} title="Leave types" subtitle="Used and left in this leave year">
            {dash.leaves.length ? (
              <ul className="space-y-3.5">
                {dash.leaves.map((l) => (
                  <li key={l.leave_type_id}>
                    <p className="flex items-baseline justify-between gap-3 text-[13px] leading-5"><b className="min-w-0 font-semibold">{l.leave_type_name}{l.short_name ? <span className="font-normal text-[#4a4d78]"> ({l.short_name})</span> : null}</b><span className="shrink-0 tabular-nums text-[#3b3f6b]"><b className="text-[15px] text-[#0b0b4f]">{l.remaining_leaves}</b> of {l.total_leaves} left</span></p>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[#e6e1ef]" aria-hidden><span className="block h-full rounded-full bg-[#0b70e0]" style={{ width: `${l.total_leaves ? Math.min(100, (l.used_leaves / l.total_leaves) * 100) : 0}%` }} /></span>
                    <p className="mt-1 text-[11.5px] leading-[18px] text-[#4a4d78]">{l.used_leaves} used{l.carry_forward_limit != null ? ` · carry forward up to ${Number(l.carry_forward_limit)}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No leave balance assigned yet.</HomeEmpty>}
          </HomeCard>
          <HomeCard className={CARD} icon={<FaUserXmark />} iconClassName={`${ICON} bg-[#fdd9de] text-[15px] text-[#b80f36]`} title="Days away" subtitle="Leave, absent and half days" action={<MonthStepper value={ym} onChange={setYm} />}>
            {month.error ? <ErrorBlock message={month.error} onRetry={month.reload} /> : null}
            {month.data ? away.length ? (
              <ul className={`divide-y divide-[#efe7ec] transition-opacity lg:max-h-[280px] lg:overflow-y-auto ${SCROLL} ${month.loading ? "opacity-60" : ""}`}>
                {away.map((d) => {
                  const look = DAY_STYLE[d.status === "leave" ? "leave" : d.status === "absent" ? "absent" : "half_day"];
                  return <li key={d.date} className="flex items-center justify-between gap-3 py-2 text-[12.5px]"><span className="font-semibold">{fmtDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</span><span className={`inline-flex h-6 items-center gap-1.5 rounded-lg border px-2 text-[11.5px] font-semibold ${look.cell} ${look.text}`}><span className="text-[10px]" aria-hidden>{look.icon}</span>{d.leave?.name ?? look.label}</span></li>;
                })}
              </ul>
            ) : <HomeEmpty>No days away in this month.</HomeEmpty> : null}
          </HomeCard>
        </div>
      </div>
    </>
  );
}

function ProfileTab({ person, profile }: { person: ViewedPerson; profile: Loaded<ProfileData> }) {
  const { data } = profile;
  if (!data) return profile.error ? <ErrorBlock message={profile.error} onRetry={profile.reload} /> : <div className={TOP_GRID} aria-busy="true">{[0, 1].map((i) => <div key={i} className="h-[290px] animate-pulse rounded-[18px] bg-white/70" />)}</div>;
  const pr = data.profile, lt = data.lifetime;
  const link = "font-semibold hover:text-[#5a34cb] hover:underline";
  const facts: [string, ReactNode][] = [
    ["Employee code", pr.employee_code || pr.emp_code], ["Device code", pr.device_code], ["Designation", pr.designation], ["Department", pr.department_name],
    ["Company", pr.company_name], ["Employment type", pr.employment_type], ["Work status", pr.essl_status], ["Date of joining", fmtDate(pr.date_of_joining)],
    ["Gender", pr.gender], ["Blood group", pr.blood_group], ["Location", pr.location], ["Weekly off", data.weekly_off_days.join(" & ")],
    ["Portal member since", fmtDate(pr.member_since || pr.account_created)], ["Biometric linked", pr.biometric_linked ? "Yes" : "No"],
    ["Enrolled on", [pr.enrolled_device_name, pr.enrolled_date ? fmtDate(pr.enrolled_date) : null].filter(Boolean).join(" · ")],
  ];
  return (
    <>
      <div className={TOP_GRID}>
        <HistoryHero art={person.photo} title={person.name} subtitle={person.about} actions={null}>
          <div className="relative grid gap-3 sm:grid-cols-2">
            <HistoryStatGroup title="Days worked" note={lt.first_day ? `Since ${fmtDate(lt.first_day)}` : "All time"} items={[
              { kind: "present", label: "Present", value: lt.present }, { kind: "half_day", label: "Half day", value: lt.half_day }, { kind: "late", label: "Late", value: lt.late },
            ]} />
            <HistoryStatGroup title="Records" note="All time" items={[
              { kind: "today", label: "Punches", value: lt.punches }, { kind: "absent", label: "Absent", value: lt.absent }, { kind: "leave", label: "Teams", value: data.teams.length, icon: <FaUsers /> },
            ]} />
          </div>
        </HistoryHero>
        <HomeCard className={SIDE} bodyClassName="flex flex-1 flex-col" icon={<FaIdCard />} iconClassName={`${ICON} bg-[#deecfd] text-[#0b70e0]`} title="Contact" subtitle="From the employee profile">
          <dl className="flex flex-1 flex-col justify-evenly divide-y divide-[#efe7ec]">
            <Line icon={<FaEnvelope />} tone="bg-[#eee1fd] text-[#6b2fd0]" stacked label="Email" value={pr.user_email ? <a href={`mailto:${pr.user_email}`} className={link}>{pr.user_email}</a> : "—"} />
            <Line icon={<FaPhone />} tone="bg-[#dcf1de] text-[#0a7f45]" stacked label="Phone" value={pr.user_phone ? <a href={`tel:${pr.user_phone}`} className={link}>{pr.user_phone}</a> : "—"} />
            <Line icon={<FaFingerprint />} tone="bg-[#deecfd] text-[#0b57b0]" stacked label="Last punch" value={dateTime(lt.last_punch)} />
          </dl>
        </HomeCard>
      </div>

      <div className={TOP_GRID}>
        <HomeCard className={CARD} icon={<FaBriefcase />} iconClassName={`${ICON} bg-[#ffe6c4] text-[15px] text-[#d97a00]`} title="Employment details" subtitle="Portal and biometric records">
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-3">
            {facts.map(([k, v]) => <div key={k} className="min-w-0 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2.5"><dt className="text-[11.5px] leading-[18px] text-[#4a4d78]">{k}</dt><dd className="text-[13px] font-semibold leading-5 [overflow-wrap:anywhere]">{v || "—"}</dd></div>)}
          </dl>
        </HomeCard>
        <div className="grid min-w-0 gap-x-[14px] gap-y-4 md:max-xl:grid-cols-2">
          <HomeCard className={CARD} icon={<FaUsers />} iconClassName={`${ICON} bg-[#eee1fd] text-[15px] text-[#6b2fd0]`} title="Teams" subtitle={plural(data.teams.length, "team")}>
            {data.teams.length ? <ul className="divide-y divide-[#efe7ec] text-[12.5px]">{data.teams.map((t) => <li key={t.team_name} className="flex justify-between gap-3 py-2 first:pt-0"><span className="min-w-0 font-semibold">{t.team_name}</span><span className="shrink-0 text-[#4a4d78]">since {fmtDate(t.joined_date)}</span></li>)}</ul> : <HomeEmpty>Not in any team.</HomeEmpty>}
          </HomeCard>
          <HomeCard className={CARD} icon={<FaFingerprint />} iconClassName={`${ICON} bg-[#dcf1de] text-[15px] text-[#0a7f45]`} title="Biometric enrolment" subtitle="Saved on the machine">
            {data.biometric.enrolled.length ? <dl className="divide-y divide-[#efe7ec]">{data.biometric.enrolled.map((b) => <Line key={b.type} icon={<FaFingerprint />} tone="bg-[#dcf1de] text-[#0a9f55]" label={b.type.charAt(0).toUpperCase() + b.type.slice(1)} value={plural(b.templates, "template")} />)}</dl> : <HomeEmpty>No biometric templates enrolled.</HomeEmpty>}
          </HomeCard>
        </div>
      </div>
    </>
  );
}
