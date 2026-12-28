"use client";

import { useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import MeetingCounter from "@/components/meetings/MeetingCounter";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBoxOpen, FaBriefcase, FaCalendarCheck, FaCalendarDays, FaChartColumn, FaCheck, FaChevronRight,
  FaCommentDots, FaGift, FaListCheck, FaMagnifyingGlass, FaPaperPlane, FaPeopleGroup, FaPlane, FaRotateRight, FaTriangleExclamation, FaUser, FaUserClock, FaUserPlus, FaUserXmark, FaUsers,
} from "react-icons/fa6";
import type { RightMainSideOrganization, RightMainSideUser } from "@/components/portal-dashboard/Layout/RightMainSide";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { HomeCard, HomeStat, HomeStatus, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { Ring } from "@/components/portal-dashboard/employee-portal/MobileHome";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import { useBiometricAttendanceFeed } from "@/hooks/useBiometricAttendanceFeed";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { ymdToMonthYear } from "@/lib/attendanceKpiFilters";
import { type DashboardData, fmtDate, fmtDuration, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { activeTeamAssignments, displayTeamTitle, fetchEmployeeTeamAssignments, isTeamReportingManager, teamGroupHref } from "@/lib/employeeTeams";
import { buildManageLeavesHref } from "@/lib/manageEmployeeLeavesDeepLink";
import { fetchBiometricManageAttendance, type EmployeeAttendanceRow } from "@/services/attendanceHistory";
import { fetchChatOrgUsers } from "@/services/chatApplication";
import { fetchLeavesWhereIAmReviewer } from "@/services/employeeLeaveManagement";
import { countPendingHandoverItems, fetchHandoverAssignedToMe } from "@/services/handoverAssigned";
import { getCompanyHolidays } from "@/services/organizationSettings";

const POLL_MS = 60_000;
const linkCls = "whitespace-nowrap text-[13px] font-semibold text-[#0b7bea] hover:underline";
const roundBtn = "inline-flex h-[38px] items-center justify-center gap-2.5 rounded-xl border border-[#e0dae6] bg-[#fcf8f8] px-3 text-[13px] font-medium shadow-[0_2px_4px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb]";

/** Loads once, then again on reload(); the last good data stays on screen while it does. */
function useLoad<T>(load: (token: string) => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem("token");
    (token ? load(token) : Promise.reject(new Error("You are not signed in.")))
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((e: unknown) => !cancelled && setState((s) => ({ data: s.data, error: e instanceof Error ? e.message : "Could not load this.", loading: false })));
    return () => { cancelled = true; };
  }, [load, nonce]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}

// ---------------------------------------------------------------- today's attendance

type Bucket = "in" | "late" | "half" | "absent" | "leave" | "off";

/** Where a person stands today; everyone is in exactly one group. The server marks people without a punch as absent. */
function bucketOf(row: EmployeeAttendanceRow): Bucket {
  const status = String(row.employee_attendance_status || "").toLowerCase();
  if (row.attendance_check_in_time) return row.is_late || status.includes("late") ? "late" : status.includes("half") ? "half" : "in";
  if (status.includes("leave")) return "leave";
  return /off|holiday/.test(status) ? "off" : "absent";
}

const BUCKETS: Record<Bucket, { label: string; badge: string }> = {
  in: { label: "On time", badge: "bg-[#c9ecd0] text-[#0a7040]" },
  late: { label: "Late", badge: "bg-[#ffe6c4] text-[#94480a]" },
  half: { label: "Half day", badge: "bg-[#deecfd] text-[#0b57ad]" },
  absent: { label: "Not in", badge: "bg-[#fdd9de] text-[#b80f36]" },
  leave: { label: "On leave", badge: "bg-[#ece5ff] text-[#5a34cb]" },
  off: { label: "Day off", badge: "bg-[#e7e8f0] text-[#4a4d78]" },
};

type Person = { row: EmployeeAttendanceRow; bucket: Bucket };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function roleLabel(role: string | null | undefined) {
  const r = (role ?? "").trim().toLowerCase();
  if (r === "hr") return "HR";
  if (r === "manger") return "Manager";
  return r ? r[0].toUpperCase() + r.slice(1) : "Member";
}

function Empty({ art, title, children }: { art: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-[150px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#ddd3e2] bg-white/40 px-4 py-5 text-center">
      <img src={art} alt="" className="h-[72px] w-auto" />
      <p className="mt-2 text-[13px] font-semibold">{title}</p>
      {children ? <p className="mt-0.5 max-w-[280px] text-[12px] leading-[18px] text-[#4a4d78]">{children}</p> : null}
    </div>
  );
}

function Rows({ count = 3 }: { count?: number }) {
  return <div className="space-y-2.5" aria-busy="true">{Array.from({ length: count }, (_, i) => <div key={i} className="h-[56px] animate-pulse rounded-2xl bg-[#efe8f3]" />)}</div>;
}

const Problem = ({ children }: { children: ReactNode }) => <p className="rounded-xl bg-[#fdd9de] px-3 py-2.5 text-[12.5px] font-medium text-[#b80f36]">{children}</p>;

type HeroProps = { name: string; image: string | null; role: string; org: string; people: number | null; arrived: number | null; left: number; rate: number; profileHref: string };

/** Desktop: the same paper card as the employee home. */
function DesktopHero({ name, image, role, org, people, arrived, left, rate, profileHref, attendanceHref }: HeroProps & { attendanceHref?: string }) {
  const facts = [
    { k: "Today", v: fmtDate(getTodayLocalYmd(), { weekday: "short", day: "2-digit", month: "short" }), icon: <FaCalendarDays /> },
    { k: "Employees", v: people ?? "—", icon: <FaUsers /> },
    { k: "In office now", v: arrived == null ? "—" : arrived - left, icon: <FaBriefcase /> },
    { k: "Came in today", v: arrived == null ? "—" : `${rate}%`, icon: <FaChartColumn />, ring: true },
  ];
  return (
    <section className="relative hidden h-full flex-col overflow-hidden rounded-[18px] border border-[#eadfd9] bg-[#fbf0e6] shadow-[0_8px_18px_rgba(88,70,140,0.14),inset_0_1px_0_#fff] lg:flex">
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 976 214" preserveAspectRatio="none" aria-hidden>
        <path d="M170 60C300 -20 420 0 500 60S640 130 700 90S860 40 976 60V214H170Z" fill="#f5e8df" opacity="0.6" />
        <path d="M560 214C660 150 700 70 800 60S920 120 976 90V214Z" fill="#f2e4de" opacity="0.6" />
      </svg>
      <div className="relative flex flex-1 items-center justify-between gap-4 px-5 pb-4 pt-5 xl:px-6">
        <div className="flex min-w-0 items-center gap-4 xl:gap-6">
          <UserAvatar name={name} image={image} className="h-[60px] w-[60px] rounded-[14px] text-[27px] ring-2 ring-white/80 xl:h-[65px] xl:w-[65px]" />
          <div className="min-w-0">
            <span className="inline-flex h-6 items-center gap-1.5 rounded-lg bg-[#c9ecd0] px-2 text-[12px] font-medium text-[#0a7040]">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0b8f50] text-[8px] text-white"><FaCheck aria-hidden /></span>
              {greeting()}
            </span>
            <h2 className="mt-1 truncate text-[21px] font-bold leading-8 tracking-[-0.03em] xl:text-[22.5px]">{name}</h2>
            <p className="mt-1 flex min-w-0 items-center gap-2.5 text-[13px]">
              <span className="shrink-0 rounded-lg bg-[#ece5ff] px-2.5 py-0.5 font-semibold text-[#5a34cb]">{role}</span>
              <span className="truncate text-[#4a4d78]">{org}</span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 xl:flex-row">
          <Link href={profileHref} className="h-9 shrink-0 items-center gap-2.5 rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-4 text-[13px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] inline-flex">
            <FaUser aria-hidden /> View profile
          </Link>
          {attendanceHref ? (
            <Link href={attendanceHref} className="hidden h-9 shrink-0 items-center gap-2.5 rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-4 text-[13px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] xl:inline-flex">
              <FaCalendarDays aria-hidden /> Attendance
            </Link>
          ) : null}
        </div>
      </div>
      <dl className="relative mx-5 grid grid-cols-2 gap-y-3 border-t border-[#d9cfd2] py-3.5 xl:mx-6 xl:grid-cols-4">
        {facts.map((x, i) => (
          <div key={x.k} className={`flex min-w-0 items-center justify-between gap-1 ${i % 2 ? "border-l border-[#d9cfd2] pl-4" : ""} ${i === 2 ? "xl:border-l xl:border-[#d9cfd2] xl:pl-4" : ""}`}>
            <div className="min-w-0">
              <dt className="whitespace-nowrap text-[11px] uppercase leading-4 text-[#4a4d78]">{x.k}</dt>
              <dd className="mt-1.5 flex items-center gap-2 whitespace-nowrap text-[14px] font-bold leading-6 tracking-[-0.02em] tabular-nums"><span className="shrink-0 text-[15px] text-[#5a34cb]" aria-hidden>{x.icon}</span>{x.v}</dd>
            </div>
            {x.ring && arrived != null ? <span className="hidden shrink-0 min-[1500px]:block"><ProgressRing value={rate} label={`${rate}% of employees came in today`} /></span> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Phone and tablet: the purple app card. */
function AppHero({ name, image, role, org, people, arrived, left, rate, profileHref }: HeroProps) {
  const facts = [
    { k: "Today", v: fmtDate(getTodayLocalYmd(), { weekday: "short", day: "2-digit", month: "short" }), icon: <FaCalendarDays /> },
    { k: "Came in", v: arrived == null ? "—" : `${arrived} of ${people}`, icon: <FaArrowRightToBracket /> },
    { k: "In office now", v: arrived == null ? "—" : arrived - left, icon: <FaBriefcase /> },
  ];
  return (
    <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-4 text-white shadow-[0_14px_30px_rgba(74,47,174,0.35)] sm:flex sm:items-center sm:gap-5 sm:p-5 lg:hidden">
      <span className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
      <span className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-[#8b5cf6]/30 blur-2xl" aria-hidden />
      <div className="relative flex min-w-0 items-center gap-3.5 sm:flex-1">
        <UserAvatar name={name} image={image} className="h-[55px] w-[55px] rounded-[20px] text-[23.5px] ring-2 ring-white/70" />
        <div className="min-w-0">
          <p className="text-[12px] leading-5 text-[#d9d2fa]">{greeting()}</p>
          <h2 className="truncate text-[17.5px] font-bold leading-7 tracking-[-0.03em] sm:text-[20px]">{name}</h2>
          <p className="mt-1 flex min-w-0 items-center gap-2 text-[11.5px] text-[#e6e0ff]">
            <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 font-semibold text-white">{role}</span>
            <span className="truncate">{org}</span>
            <Link href={profileHref} className="ml-auto shrink-0 rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#4a29b0]">View profile</Link>
          </p>
        </div>
      </div>
      <div className="relative mt-4 flex items-center gap-4 rounded-[20px] bg-white/10 p-3.5 ring-1 ring-white/15 sm:mt-0 sm:w-[330px] sm:shrink-0">
        <Ring value={arrived == null ? 0 : rate} size={92} stroke={9} color="#2fe39b" track="rgba(255,255,255,0.18)">
          <b className="block text-[16px] leading-5 tracking-[-0.03em] tabular-nums">{arrived == null ? "—" : `${rate}%`}</b>
          <span className="block text-[10.5px] leading-3 text-[#d9d2fa]">came in</span>
        </Ring>
        <dl className="min-w-0 flex-1 space-y-2">
          {facts.map((f) => (
            <div key={f.k} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[12px]" aria-hidden>{f.icon}</span>
              <div className="min-w-0">
                <dt className="text-[11px] leading-[14px] text-[#d9d2fa]">{f.k}</dt>
                <dd className="truncate text-[12.5px] font-semibold leading-[18px] tabular-nums">{f.v}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** HR and managers: their own punches. The biometric machine records them, so there is nothing to press here. */
function MyDayCard({ orgId, refreshKey }: { orgId: string; refreshKey: number }) {
  const { data, loading, error, reload } = useEmployeePortal<DashboardData>(orgId, "dashboard");
  useEffect(() => {
    if (refreshKey) reload();
  }, [refreshKey, reload]);
  const today = data?.today;
  const punches = today?.punches?.length ?? 0;
  const tiles = [
    { k: "Check-in", v: fmtTime(today?.check_in), icon: <FaArrowRightToBracket />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
    { k: "Check-out", v: fmtTime(today?.check_out), icon: <FaArrowRightFromBracket />, bg: "bg-[#fdd9de]", fg: "text-[#f3184a]" },
    { k: "Worked", v: fmtDuration(today?.duration_min), icon: <FaBriefcase />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
  ];
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col justify-center" icon={<FaCalendarDays />} iconClassName="bg-[#ffc9cd]" title="My attendance"
      subtitle={today?.check_in ? "From the biometric machine" : "No punch yet today"} action={<Link href={`/dashboard/${orgId}/my-attendance-history`} className={linkCls}>History →</Link>}>
      {error && !data ? <Problem>{error}</Problem> : (
        <>
          <div className={`grid grid-cols-3 gap-2 text-center ${loading && !data ? "animate-pulse" : ""}`}>
            {tiles.map((t) => (
              <div key={t.k} className={`min-w-0 rounded-xl px-1 pb-2 pt-3 ${t.bg}`}>
                <span className={`flex justify-center text-[18.5px] ${t.fg}`} aria-hidden>{t.icon}</span>
                <p className="mt-1.5 text-[11px] uppercase leading-5 text-[#3b3f6b]">{t.k}</p>
                <p className="whitespace-nowrap text-[13px] font-bold leading-5 tracking-[-0.03em] tabular-nums">{t.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[12.5px]">
            {today ? <HomeStatus status={today.check_in && today.status === "pending" ? "present" : today.status} /> : <span />}
            <span className="text-[#4a4d78]">{punches} punch{punches === 1 ? "" : "es"} today</span>
          </div>
        </>
      )}
    </HomeCard>
  );
}

const TABS: { id: "all" | Bucket; label: string }[] = [
  { id: "all", label: "Everyone" }, { id: "in", label: "On time" }, { id: "late", label: "Late" }, { id: "half", label: "Half day" }, { id: "absent", label: "Not in" }, { id: "leave", label: "On leave" }, { id: "off", label: "Day off" },
];
const SHOWN = 10;
const SHOWN_PHONE = 6;

function PeopleToday({ people, error, loading, refreshing, onRefresh, attendanceHref }: {
  people: Person[]; error: string | null; loading: boolean; refreshing: boolean; onRefresh: () => void; attendanceHref?: string;
}) {
  const [tab, setTab] = useState<"all" | Bucket>("all");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const list = people.filter((p) => (tab === "all" || p.bucket === tab) && (!q || p.row.employee_name.toLowerCase().includes(q) || (p.row.emp_code ?? "").toLowerCase().includes(q)));
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col" icon={<FaUserClock />} iconClassName="bg-[#e9e5f1]" title="Who's in today" subtitle="Live from the biometric machine"
      action={
        <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh today's attendance" className={roundBtn}>
          <FaRotateRight className={refreshing ? "animate-spin" : ""} aria-hidden /> <span className="hidden sm:inline">Refresh</span>
        </button>
      }>
      <div className="flex flex-col gap-2.5 min-[1500px]:flex-row min-[1500px]:items-center">
        <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap" role="group" aria-label="Filter people">
          {TABS.map((t) => {
            const count = t.id === "all" ? people.length : people.filter((p) => p.bucket === t.id).length;
            if (!count && t.id !== tab && (t.id === "half" || t.id === "off")) return null;
            return (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
                className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-[12px] font-semibold transition ${tab === t.id ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "bg-[#f1ecff] text-[#23265a] hover:bg-[#e6dcff]"}`}>
                {t.label}<span className={`rounded-md px-1.5 text-[11.5px] tabular-nums ${tab === t.id ? "bg-white/20" : "bg-white"}`}>{count}</span>
              </button>
            );
          })}
        </div>
        <label className="relative block min-[1500px]:w-[210px]">
          <span className="sr-only">Search by name or code</span>
          <FaMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#5c5f82]" aria-hidden />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or code"
            className="h-9 w-full rounded-xl border border-[#ddd3e8] bg-white pl-9 pr-3 text-[13px] outline-none placeholder:text-[#5c5f82] focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20" />
        </label>
      </div>
      {error ? <div className="mt-3"><Problem>{error}</Problem></div> : null}
      <div className="mt-3 flex-1">
        {loading ? <Rows count={5} /> : list.length ? (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {list.slice(0, SHOWN).map(({ row, bucket }) => {
              const id = row.user_id ?? row.employee_id;
              const inner = (
                <>
                  <UserAvatar name={row.employee_name} image={row.employee_profile_img} className="h-9 w-9 rounded-full text-[15px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-5">{row.employee_name}</span>
                    <span className="block truncate text-[11.5px] leading-[18px] tabular-nums text-[#4a4d78]">
                      {row.attendance_check_in_time ? `In ${fmtTime(row.attendance_check_in_time)}${row.attendance_check_out_time ? ` · Out ${fmtTime(row.attendance_check_out_time)}` : ""}` : row.emp_code || row.employee_designation || "No punch yet"}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11.5px] font-semibold ${BUCKETS[bucket].badge}`}>{BUCKETS[bucket].label}</span>
                </>
              );
              const cls = "flex h-full items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/70 px-3 py-2";
              return (
                <li key={`${row.employee_id}-${row.employee_name}`} className="min-w-0 max-md:[&:nth-child(n+7)]:hidden">
                  {attendanceHref && Number(id) > 0 ? (
                    <Link href={`${attendanceHref}/0?employee_id=${encodeURIComponent(String(id))}`} className={`${cls} transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff]`}>{inner}</Link>
                  ) : <div className={cls}>{inner}</div>}
                </li>
              );
            })}
          </ul>
        ) : error ? null : <Empty art="/portal/employee/art-people.svg" title={q ? "No one matches your search" : "No one in this list"}>{q ? "Try a different name or code." : "Choose another tab to see more people."}</Empty>}
      </div>
      {list.length > SHOWN_PHONE ? (
        <p className={`mt-3 flex ${list.length > SHOWN ? "" : "md:hidden"} items-center justify-between gap-3 text-[12px] text-[#4a4d78]`}>
          <span>Showing <span className="md:hidden">{SHOWN_PHONE}</span><span className="max-md:hidden">{SHOWN}</span> of {list.length}</span>
          {attendanceHref ? <Link href={attendanceHref} className={linkCls}>See everyone →</Link> : null}
        </p>
      ) : null}
    </HomeCard>
  );
}

function ApprovalsCard({ orgId, requests, loading, error, limit, canOpen }: {
  orgId: string; requests: Awaited<ReturnType<typeof fetchLeavesWhereIAmReviewer>>; loading: boolean; error: string | null; limit: number; canOpen: boolean;
}) {
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex-1" icon={<FaCalendarCheck />} iconClassName="bg-[#e4d2fb] text-[#5a34cb]" title="Leave to approve"
      subtitle={requests.length ? `${requests.length} waiting for your decision` : "Requests sent to you"}
      action={canOpen ? <Link href={buildManageLeavesHref(orgId, "leaves")} className={linkCls}>View all →</Link> : null}>
      {loading ? <Rows count={2} /> : error ? <Problem>{error}</Problem> : requests.length ? (
        <ul className="flex h-full flex-col gap-2">
          {requests.slice(0, limit).map((r) => {
            const days = Number(r.leave_days) || 1;
            const inner = (
              <>
                <UserAvatar name={r.employee_name} image={null} className="h-8 w-8 rounded-full text-[13.5px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-5">{r.employee_name || `Employee ${r.user_id}`}</span>
                  <span className="block truncate text-[11.5px] leading-[18px] text-[#4a4d78]">
                    {fmtDate(r.start_date, { day: "2-digit", month: "short" })}{r.end_date?.slice(0, 10) !== r.start_date?.slice(0, 10) ? ` – ${fmtDate(r.end_date, { day: "2-digit", month: "short" })}` : ""} · {r.leave_type_name}
                  </span>
                </span>
                <span className="shrink-0 rounded-lg bg-[#ffe6c4] px-2 py-0.5 text-[11.5px] font-semibold text-[#94480a]">{days === 0.5 ? "Half day" : `${days} day${days === 1 ? "" : "s"}`}</span>
              </>
            );
            const cls = "flex h-full items-center gap-3 rounded-2xl bg-[#f8f5ff] px-3 py-2";
            return <li key={r.id} className="max-h-[92px] flex-1">{canOpen ? <Link href={buildManageLeavesHref(orgId, "leaves", r.id)} className={`${cls} transition hover:bg-[#ece5ff]`}>{inner}</Link> : <div className={cls}>{inner}</div>}</li>;
          })}
        </ul>
      ) : <Empty art="/portal/employee/art-clipboard.svg" title="All caught up">No leave request is waiting for you.</Empty>}
    </HomeCard>
  );
}

function HolidaysCard({ orgId, canManage }: { orgId: string; canManage: boolean }) {
  const { data, loading, error } = useLoad(useCallback((token: string) => getCompanyHolidays(token, orgId), [orgId]));
  const today = getTodayLocalYmd();
  const upcoming = (data ?? []).map((h) => ({ ...h, day: String(h.holiday_date ?? "").slice(0, 10) })).filter((h) => h.day >= today).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 4);
  const href = `/dashboard/${orgId}/organization-settings/organization-holidays`;
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex-1" icon={<FaGift />} iconClassName="bg-[#ffdcb5] text-[#c85a00]" title="Upcoming holidays" action={canManage ? <Link href={href} className={linkCls}>{upcoming.length ? "Manage →" : "Add →"}</Link> : null}>
      {loading ? <Rows count={2} /> : error ? <Problem>{error}</Problem> : upcoming.length ? (
        <ul className="flex h-full flex-col gap-2">
          {upcoming.map((h) => (
            <li key={String(h.id)} className="flex max-h-[92px] flex-1 items-center gap-3 rounded-2xl bg-[#f8f5ff] px-3 py-1.5">
              <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-[#eee1fd] text-[#6b2fd0]">
                <span className="text-[10px] font-semibold uppercase leading-none">{fmtDate(h.day, { month: "short" })}</span>
                <span className="text-sm font-bold leading-tight">{h.day.slice(8)}</span>
              </span>
              <span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{h.holiday_name}</span><span className="block text-[11.5px] text-[#4a4d78]">{fmtDate(h.day, { weekday: "long" })}</span></span>
            </li>
          ))}
        </ul>
      ) : <Empty art="/portal/employee/art-calendar-purple.webp" title="No holidays coming up">{canManage ? "Add your company holidays so everyone can plan." : "HR has not published any yet."}</Empty>}
    </HomeCard>
  );
}

function OnlineCard({ orgId, myId }: { orgId: string; myId: string }) {
  const { getUserActiveStatus } = useContext(SocketContext);
  const { data, loading, error } = useLoad(useCallback((token: string) => fetchChatOrgUsers(token, orgId), [orgId]));
  const online = (data ?? []).filter((u) => String(u.user_id) !== myId && getUserActiveStatus(u.user_id).isOnline);
  const chat = `/dashboard/${orgId}/sync-connection`;
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex-1" icon={<FaCommentDots />} iconClassName="bg-[#c9ecd0] text-[#0a7040]" title="Online now" subtitle={online.length ? `${online.length} using the portal · click to chat` : "People using the portal"} action={<Link href={chat} className={linkCls}>Chat →</Link>}>
      {loading ? <Rows count={2} /> : error ? <Problem>{error}</Problem> : online.length ? (
        <ul className="grid max-h-[236px] grid-cols-[repeat(auto-fill,minmax(74px,1fr))] gap-x-1 gap-y-2 overflow-y-auto">
          {online.map((u) => (
            <li key={String(u.user_id)}>
              <Link href={`${chat}?user=${u.user_id}`} className="flex flex-col items-center rounded-2xl px-1 py-2 text-center transition hover:bg-[#f1ecff]">
                <span className="relative">
                  <UserAvatar name={u.user_name} image={u.user_profile} className="h-10 w-10 rounded-full text-[16px]" />
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#0ba968]" aria-hidden />
                </span>
                <span className="mt-1 w-full truncate text-[11.5px] font-medium">{u.user_name?.split(/\s+/)[0]}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty art="/portal/employee/art-people.svg" title="No one else is online">People appear here when they open the portal.</Empty>}
    </HomeCard>
  );
}

function TeamsCard({ orgId, myName }: { orgId: string; myName: string }) {
  const { data, loading, error } = useLoad(useCallback((token: string) => fetchEmployeeTeamAssignments(orgId, token), [orgId]));
  const teams = activeTeamAssignments(data?.teams);
  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex-1" icon={<FaPeopleGroup />} iconClassName="bg-[#cfe4fd] text-[#0b62c8]" title="My teams" subtitle={teams.length ? `${teams.length} active team${teams.length === 1 ? "" : "s"}` : undefined}>
      {loading ? <Rows count={2} /> : error ? <Problem>{error}</Problem> : teams.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,235px),1fr))] gap-2">
          {teams.map((t) => (
            <li key={String(t.id ?? t.team_id)} className="min-w-0">
              <Link href={teamGroupHref(orgId, t.team_id)} className="flex items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/70 px-3 py-2.5 transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#deecfd] text-[15px] text-[#0b62c8]" aria-hidden><FaUsers /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{displayTeamTitle(t.team_name)}</span>
                  <span className="block truncate text-[11.5px] text-[#4a4d78]">{Number(t.total_number_of_members ?? 0) || "—"} members · {isTeamReportingManager(myName, t.team_admin_name) ? "you lead this team" : `led by ${t.team_admin_name?.trim() || "—"}`}</span>
                </span>
                <FaChevronRight className="shrink-0 text-[11.5px] text-[#8c88a8]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty art="/portal/employee/art-people.svg" title="No team yet">HR will add you to a team.</Empty>}
    </HomeCard>
  );
}

// ---------------------------------------------------------------- page

/** Home of the admin / HR / manager dashboard, in the same design as the employee home. */
export default function ManagementHome({ organization, user, orgId }: { organization: RightMainSideOrganization; user: RightMainSideUser; orgId: string }) {
  const base = `/dashboard/${orgId}`;
  const profile = useEmployeeProfile();
  const { navSections } = useManagementShell();
  const isAdmin = (user.user_role_name ?? "").trim().toLowerCase() === "admin";
  const name = profile.name ?? user.user_name?.trim() ?? user.user_email?.split("@")[0] ?? "there";
  const can = (path: string) => navSections.some((s) => [s.path, ...s.children.map((c) => c.path)].includes(base + path));

  const today = getTodayLocalYmd();
  const attendance = useLoad(useCallback((token: string) => fetchBiometricManageAttendance(token, orgId, { date: today, ...ymdToMonthYear(today) }), [orgId, today]));
  const approvals = useLoad(useCallback((token: string) => fetchLeavesWhereIAmReviewer(token, orgId, { my_query_status: "pending", is_ascending: "DESC" }), [orgId]));
  const handover = useLoad(useCallback((token: string) => fetchHandoverAssignedToMe(token, orgId).then(countPendingHandoverItems), [orgId]));
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const { reload: reloadAttendance } = attendance;
  const { reload: reloadApprovals } = approvals;
  const { lastEvent } = useBiometricAttendanceFeed(orgId);
  useEffect(() => {
    if (lastEvent?.attendance_date === today && !lastEvent.event_type.startsWith("duplicate")) reloadAttendance();
  }, [lastEvent, today, reloadAttendance]);
  useEffect(() => {
    const timer = window.setInterval(() => { reloadAttendance(); reloadApprovals(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [reloadAttendance, reloadApprovals]);

  function refresh() {
    reloadAttendance();
    reloadApprovals();
    setRefreshKey((k) => k + 1);
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 900);
  }

  const people = useMemo<Person[]>(() => (attendance.data?.employees_attendance_data ?? []).filter((r) => r.is_active_employee !== false && r.working !== false).map((row) => ({ row, bucket: bucketOf(row) })), [attendance.data]);
  const n = (b: Bucket) => people.filter((p) => p.bucket === b).length;
  const known = Boolean(attendance.data);
  const arrived = n("in") + n("late") + n("half");
  const left = people.filter((p) => p.row.attendance_check_in_time && p.row.attendance_check_out_time).length;
  const hero: HeroProps = {
    profileHref: `${base}/my-info`, name, image: profile.image, role: roleLabel(user.user_role_name), org: organization.org_name?.trim() || "Your organization",
    people: known ? people.length : null, arrived: known ? arrived : null, left, rate: people.length ? Math.round((arrived / people.length) * 100) : 0,
  };
  const show = (v: number) => (known ? v : "—");
  const attendanceHref = can("/attendance-management/manage-attendance") ? `${base}/attendance-management/manage-attendance` : undefined;
  const canApprove = can("/organization-employees/manage-employee-leaves");
  const pending = approvals.data ?? [];

  const shortcuts = [
    { path: isAdmin ? null : "/my-leaves?apply=1", label: "Apply leave", icon: <FaPaperPlane />, tile: "from-[#8b5cf6] to-[#5a34cb]" },
    { path: canApprove ? "/organization-employees/manage-employee-leaves" : null, label: "Approve", icon: <FaCalendarCheck />, tile: "from-[#8b5cf6] to-[#5a34cb]" },
    { path: can("/tasks-management/manage-employees-tasks") ? "/tasks-management/manage-employees-tasks" : null, label: "Tasks", icon: <FaListCheck />, tile: "from-[#ffae45] to-[#f97316]" },
    { path: can("/organization-employees/employee-onboarding") ? "/organization-employees/employee-onboarding" : null, label: "New hires", icon: <FaUserPlus />, tile: "from-[#4aa8ff] to-[#0b62c8]" },
    { path: "/asset-management", label: "Assets", icon: <FaBoxOpen />, tile: "from-[#22c98d] to-[#0b8f50]" },
  ].filter((s) => s.path).slice(0, 4);

  const approvalsCard = (limit: number) => <ApprovalsCard orgId={orgId} requests={pending} loading={approvals.loading} error={approvals.data ? null : approvals.error} limit={limit} canOpen={canApprove} />;

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <MeetingCounter orgId={orgId} />
      {handover.data ? (
        <Link href={`${base}/asset-management`} className="flex items-center gap-3 rounded-2xl border border-[#f8d3ab] bg-[#fff1de] px-4 py-2.5 text-[13px] font-medium text-[#94480a] transition hover:brightness-[0.98]">
          <FaBoxOpen className="shrink-0 text-[16px]" aria-hidden />
          <span className="min-w-0 flex-1">{handover.data} asset item{handover.data === 1 ? " needs" : "s need"} your attention</span>
          <span className="whitespace-nowrap font-semibold">Open →</span>
        </Link>
      ) : null}

      <div className="grid grid-cols-1 gap-x-[14px] gap-y-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <AppHero {...hero} />
          <DesktopHero {...hero} attendanceHref={attendanceHref} />
        </div>
        <nav className="hrms-card grid gap-1 p-3 lg:hidden" style={{ gridTemplateColumns: `repeat(${shortcuts.length}, minmax(0, 1fr))` }} aria-label="Shortcuts">
          {shortcuts.map((i) => (
            <Link key={i.label} href={base + i.path} className="flex flex-col items-center gap-1.5 rounded-2xl py-1 text-center transition active:scale-95">
              <span className={`flex h-10 w-10 items-center justify-center rounded-[17px] bg-gradient-to-br text-[16.5px] text-white shadow-[0_5px_12px_rgba(60,40,140,0.22)] ${i.tile}`} aria-hidden>{i.icon}</span>
              <span className="text-[11.5px] font-medium leading-4 sm:text-[12px]">{i.label}</span>
            </Link>
          ))}
        </nav>
        <div className="min-w-0">{isAdmin ? approvalsCard(2) : <MyDayCard orgId={orgId} refreshKey={refreshKey} />}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-[14px] xl:grid-cols-4">
        <HomeStat tone="green" icon={<FaCheck />} art="/portal/employee/art-calendar-green.webp" label="Came in" value={show(arrived)} hint={known ? `${n("in")} on time · ${n("half")} half day` : "Loading…"} />
        <HomeStat tone="orange" icon={<FaTriangleExclamation />} art="/portal/employee/art-clock.webp" artFloating label="Late today" value={show(n("late"))} hint={arrived ? `${Math.round((n("late") / arrived) * 100)}% of people who came in` : "No one has come in yet"} />
        <HomeStat tone="blue" icon={<FaUserXmark />} art="/portal/employee/art-hourglass.webp" label="Not in" value={show(n("absent"))} hint="No punch so far today" />
        <HomeStat tone="purple" icon={<FaPlane />} art="/portal/employee/art-calendar-purple.webp" label="On leave" value={show(n("leave"))} hint="Approved leave today" />
      </div>

      <div className="grid grid-cols-1 gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <PeopleToday people={people} error={attendance.error} loading={attendance.loading} refreshing={refreshing} onRefresh={refresh} attendanceHref={attendanceHref} />
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-x-[14px] xl:grid-cols-1 xl:grid-rows-[auto_1fr]">
          {isAdmin ? <OnlineCard orgId={orgId} myId={String(user.user_id)} /> : approvalsCard(4)}
          <HolidaysCard orgId={orgId} canManage={can("/organization-settings/organization-holidays")} />
        </div>
      </div>

      {isAdmin ? null : (
        <div className="grid grid-cols-1 gap-x-[14px] gap-y-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <TeamsCard orgId={orgId} myName={name} />
          <OnlineCard orgId={orgId} myId={String(user.user_id)} />
        </div>
      )}
    </div>
  );
}
