"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import EmployeeAttendanceProfile from "./EmployeeAttendanceProfile";
import {
  Users,
  RefreshCw,
  Loader2,
  AlertCircle,
  Info,
  Search,
  ChevronRight,
  ClipboardList,
  Clock,
  UserCheck,
  UserX,
  CalendarDays,
  X,
  Download,
  AlarmClock,
  BookOpen,
  LayoutDashboard,
} from "lucide-react";
import {
  fetchBiometricManageAttendance,
  type AllUsersAttendanceQuery,
  type AttendanceHeaderData,
  type EmployeeAttendanceRow,
} from "@/services/attendanceHistory";
import { useBiometricAttendanceFeed } from "@/hooks/useBiometricAttendanceFeed";
import ExportAttendanceHistoryModal from "@/components/portal-dashboard/attendance/ExportAttendanceHistoryModal";
import ExportAllEmployeesAttendanceModal from "@/components/portal-dashboard/attendance/ExportAllEmployeesAttendanceModal";

/** Refresh today's attendance from the server every minute (not every few seconds). */
const ATTENDANCE_POLL_MS = 60_000;

function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function ymdToParts(ymd: string) {
  const [year, month, day] = ymd.split("-");
  return {
    year: Number(year) || new Date().getFullYear(),
    month: Number(month) || new Date().getMonth() + 1,
    day: Number(day) || new Date().getDate(),
  };
}

function isFutureYmd(ymd: string): boolean {
  const value = String(ymd || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return value > getTodayYmd();
}

const FUTURE_DATE_ERROR =
  "You cannot select a future date. Please choose today or an earlier date.";

type AttendanceKpiFilter =
  | "all"
  | "present"
  | "absent"
  | "on_time"
  | "late";

function isPresentStatus(status: string | undefined): boolean {
  const value = String(status || "").trim().toLowerCase();
  return value === "present" || (value.includes("present") && !value.includes("absent"));
}

function isLateStatus(status: string | undefined): boolean {
  const value = String(status || "").trim().toLowerCase();
  return value.includes("late");
}

function isAbsentStatus(status: string | undefined): boolean {
  const value = String(status || "").trim().toLowerCase();
  if (!value || value === "absent") return true;
  return value.includes("absent") && !value.includes("present");
}

function matchesKpiFilter(
  status: string | undefined,
  filter: AttendanceKpiFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "present") {
    return isPresentStatus(status) || (isLateStatus(status) && !isAbsentStatus(status));
  }
  if (filter === "absent") return isAbsentStatus(status);
  if (filter === "on_time") return isPresentStatus(status);
  if (filter === "late") return isLateStatus(status);
  return true;
}

function kpiFilterLabel(filter: AttendanceKpiFilter): string {
  const labels: Record<AttendanceKpiFilter, string> = {
    all: "All employees",
    present: "Present",
    absent: "Absent",
    on_time: "On time",
    late: "Late check-in",
  };
  return labels[filter];
}

function formatDisplayDate(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(dateTime: string | undefined): string {
  if (!dateTime) return "—";
  const d = new Date(dateTime.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return dateTime;
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatWorkingHours(hours: number | undefined): string {
  if (hours === undefined || hours === null || hours <= 0) return "—";
  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);
  if (minutes === 0) return `${wholeHours}h`;
  return `${wholeHours}h ${minutes}m`;
}

function formatStatusLabel(status: string | undefined): string {
  const raw = String(status || "").trim();
  if (!raw) return "N/A";
  return raw.replace(/_/g, " ");
}

function statusBadgeClass(status: string | undefined): string {
  const value = String(status || "").trim().toLowerCase();
  if (value === "present") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (value.includes("late")) return "bg-amber-50 text-amber-700 ring-amber-200";
  if (value.includes("leave")) return "bg-violet-50 text-violet-700 ring-violet-200";
  if (value.includes("absent")) return "bg-rose-50 text-rose-700 ring-rose-200";
  if (value.includes("half")) return "bg-sky-50 text-sky-700 ring-sky-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

const USER_ICON_COLORS = [
  "bg-[#E8F4FB] text-[#008CD3]",
  "bg-[#E6F4EA] text-[#0F9D58]",
  "bg-[#FEF3E6] text-[#E8710A]",
  "bg-[#F3E8FD] text-[#7B1FA2]",
  "bg-[#FCE8E6] text-[#D93025]",
  "bg-[#E8EAF6] text-[#3F51B5]",
];

function userColorClass(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return USER_ICON_COLORS[Math.abs(hash) % USER_ICON_COLORS.length];
}

function userInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

type EmployeeMembershipTab = "active" | "inactive";

const EMPTY_HEADER: AttendanceHeaderData = {
  total_company_employees: 0,
  inactive_company_employees: 0,
  selected_date_present_employees: 0,
  selected_date_absent_employees: 0,
  check_in_on_time_employees: 0,
  check_in_late_employees: 0,
  selected_date_on_leave_employees: 0,
};

const headerBtnCls =
  "inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50";

function EmpAvatar({
  employee,
  size = "md",
}: {
  employee: EmployeeAttendanceRow;
  size?: "sm" | "md" | "lg";
}) {
  const box =
    size === "sm" ? "h-8 w-8 text-[10.5px]" : size === "lg" ? "h-11 w-11 text-[12px]" : "h-9 w-9 text-[11px]";
  return employee.employee_profile_img ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={employee.employee_profile_img} alt="" className={`${box} shrink-0 object-cover`} />
  ) : (
    <span
      className={`flex ${box} shrink-0 items-center justify-center font-semibold ${userColorClass(employee.employee_name)}`}
    >
      {userInitials(employee.employee_name)}
    </span>
  );
}

function formatEmployeeId(employee: EmployeeAttendanceRow): string {
  return employee.emp_code?.trim() || employee.biometric_employee_code?.trim() || "—";
}

function employeeRowKey(employee: EmployeeAttendanceRow): string {
  const uid = employee.user_id ?? employee.employee_id;
  if (uid != null && Number(uid) > 0) {
    return `user-${uid}`;
  }
  if (employee.emp_code?.trim()) {
    return `emp-code-${employee.emp_code.trim()}`;
  }
  if (employee.biometric_employee_code) {
    return `bio-${employee.biometric_employee_code}`;
  }
  if (employee.biometric_employee_id != null && employee.biometric_employee_id !== "") {
    return `device-${employee.biometric_employee_id}`;
  }
  return `emp-${employee.employee_name}`;
}

function ManageAttendanceListPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");

  const [headerData, setHeaderData] = useState<AttendanceHeaderData>(EMPTY_HEADER);
  const [employees, setEmployees] = useState<EmployeeAttendanceRow[]>([]);
  const [selectedDate, setSelectedDate] = useState(getTodayYmd);
  const [statusFilter, setStatusFilter] = useState("");
  const [activeKpiFilter, setActiveKpiFilter] = useState<AttendanceKpiFilter>("all");
  const [appliedQuery, setAppliedQuery] = useState<AllUsersAttendanceQuery>(() => {
    const today = getTodayYmd();
    const parts = ymdToParts(today);
    return { date: today, month: parts.month, year: parts.year };
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [employeeMembershipTab, setEmployeeMembershipTab] =
    useState<EmployeeMembershipTab>("active");
  const [view, setView] = useState<"overview" | "daily">("overview");
  const [dateToast, setDateToast] = useState<{ id: number; message: string } | null>(null);
  const [exportEmployee, setExportEmployee] =
    useState<EmployeeAttendanceRow | null>(null);
  const [exportAllOpen, setExportAllOpen] = useState(false);

  const maxSelectableDate = useMemo(() => getTodayYmd(), []);

  const showDateError = useCallback((message = FUTURE_DATE_ERROR) => {
    setDateToast({ id: Date.now(), message });
  }, []);

  useEffect(() => {
    if (!dateToast) return;
    const timer = window.setTimeout(() => setDateToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [dateToast]);

  const loadAttendance = useCallback(
    async (query: AllUsersAttendanceQuery, isManualRefresh = false) => {
      if (!orgId) {
        setError("Invalid organization.");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("token");
      if (!token) {
        setError("Not signed in.");
        setLoading(false);
        return;
      }

      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const data = await fetchBiometricManageAttendance(token, orgId, query);
        setHeaderData(data.header_data ?? EMPTY_HEADER);
        setEmployees(Array.isArray(data.employees_attendance_data) ? data.employees_attendance_data : []);
        if (data.selected_date) {
          setSelectedDate(data.selected_date);
        }
      } catch (e) {
        setHeaderData(EMPTY_HEADER);
        setEmployees([]);
        setError(e instanceof Error ? e.message : "Could not load attendance.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orgId],
  );

  useEffect(() => {
    const today = getTodayYmd();
    const parts = ymdToParts(today);
    const initialQuery = { date: today, month: parts.month, year: parts.year };
    setAppliedQuery(initialQuery);
    setSelectedDate(today);
    void loadAttendance(initialQuery);
  }, [loadAttendance]);

  const { lastEvent } = useBiometricAttendanceFeed(orgId || undefined);

  useEffect(() => {
    if (!lastEvent || !appliedQuery?.date) return;
    if (lastEvent.attendance_date !== appliedQuery.date) return;
    if (
      lastEvent.event_type === "duplicate_check_in" ||
      lastEvent.event_type === "duplicate_check_out"
    ) {
      return;
    }
    void loadAttendance(appliedQuery, true);
  }, [lastEvent, appliedQuery, loadAttendance]);

  // Poll while viewing today so check-out updates without hammering the API.
  useEffect(() => {
    const viewedDate = appliedQuery.date || selectedDate;
    if (!orgId || viewedDate !== getTodayYmd()) return;

    const timer = window.setInterval(() => {
      void loadAttendance(appliedQuery, true);
    }, ATTENDANCE_POLL_MS);

    return () => window.clearInterval(timer);
  }, [orgId, appliedQuery, selectedDate, loadAttendance]);

  const changeDate = (value: string) => {
    if (!value) return;
    if (isFutureYmd(value)) {
      showDateError();
      return;
    }
    setSelectedDate(value);
    const parts = ymdToParts(value);
    const query: AllUsersAttendanceQuery = { date: value, month: parts.month, year: parts.year };
    setActiveKpiFilter("all");
    setStatusFilter("");
    setEmployeeMembershipTab("active");
    setAppliedQuery(query);
    void loadAttendance(query);
  };

  const resetToToday = () => {
    const today = getTodayYmd();
    const parts = ymdToParts(today);
    setSelectedDate(today);
    setStatusFilter("");
    setActiveKpiFilter("all");
    setEmployeeMembershipTab("active");
    const query = { date: today, month: parts.month, year: parts.year };
    setAppliedQuery(query);
    void loadAttendance(query, true);
  };

  const handleKpiFilterClick = useCallback((filter: AttendanceKpiFilter) => {
    setEmployeeMembershipTab("active");
    setActiveKpiFilter((prev) => (prev === filter ? "all" : filter));
    setView("daily");
  }, []);

  const handleMembershipTabChange = useCallback((tab: EmployeeMembershipTab) => {
    setEmployeeMembershipTab(tab);
    if (tab === "inactive") {
      setActiveKpiFilter("all");
    }
  }, []);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.is_active_employee !== false),
    [employees],
  );

  const inactiveEmployees = useMemo(
    () => employees.filter((e) => e.is_active_employee === false),
    [employees],
  );

  const membershipTabEmployees = useMemo(
    () => (employeeMembershipTab === "active" ? activeEmployees : inactiveEmployees),
    [activeEmployees, inactiveEmployees, employeeMembershipTab],
  );

  const inactiveEmployeeCount =
    headerData.inactive_company_employees ?? inactiveEmployees.length;

  const filteredEmployees = useMemo(() => {
    let list = membershipTabEmployees;

    if (employeeMembershipTab === "active" && activeKpiFilter !== "all") {
      list = list.filter((e) =>
        matchesKpiFilter(e.employee_attendance_status, activeKpiFilter),
      );
    }

    if (statusFilter) {
      list = list.filter(
        (e) =>
          String(e.employee_attendance_status || "").trim().toLowerCase() ===
          statusFilter.trim().toLowerCase(),
      );
    }

    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.employee_name.toLowerCase().includes(q) ||
        e.employee_email.toLowerCase().includes(q) ||
        e.employee_designation.toLowerCase().includes(q) ||
        e.employee_phone.toLowerCase().includes(q) ||
        (e.emp_code || "").toLowerCase().includes(q) ||
        (e.biometric_employee_code || "").toLowerCase().includes(q),
    );
  }, [
    membershipTabEmployees,
    employeeMembershipTab,
    activeKpiFilter,
    statusFilter,
    userSearchQuery,
  ]);

  const statusOptions = useMemo(() => {
    const set = new Set<string>();
    for (const e of membershipTabEmployees) {
      if (e.employee_attendance_status) set.add(e.employee_attendance_status);
    }
    return Array.from(set).sort();
  }, [membershipTabEmployees]);

  const displayDateLabel = formatDisplayDate(appliedQuery.date || selectedDate);
  const viewedDate = appliedQuery.date || selectedDate;
  const viewingToday = viewedDate === getTodayYmd();

  const exportableEmployees = useMemo(
    () =>
      filteredEmployees.filter((employee) => {
        const portalUserId = employee.user_id ?? employee.employee_id;
        return portalUserId != null && String(portalUserId).trim() !== "";
      }),
    [filteredEmployees],
  );

  const exportFilterDescription = useMemo(() => {
    const parts = [`Daily view: ${displayDateLabel}`];
    parts.push(
      employeeMembershipTab === "active" ? "Tab: Active employees" : "Tab: Inactive employees",
    );
    if (employeeMembershipTab === "active" && activeKpiFilter !== "all") {
      parts.push(`KPI: ${kpiFilterLabel(activeKpiFilter)}`);
    }
    if (statusFilter) {
      parts.push(`Status: ${statusFilter}`);
    }
    if (userSearchQuery.trim()) {
      parts.push(`Search: "${userSearchQuery.trim()}"`);
    }
    parts.push(
      `${exportableEmployees.length} portal-mapped employee${exportableEmployees.length === 1 ? "" : "s"} in filtered list (${filteredEmployees.length} shown)`,
    );
    return parts.join(" · ");
  }, [
    displayDateLabel,
    employeeMembershipTab,
    activeKpiFilter,
    statusFilter,
    userSearchQuery,
    exportableEmployees.length,
    filteredEmployees.length,
  ]);

  /* ---------- Overview data ---------- */
  const total = headerData.total_company_employees || activeEmployees.length;
  const presentCount = headerData.selected_date_present_employees;
  const attendanceRate = total > 0 ? Math.round((presentCount / total) * 100) : 0;
  const lateList = useMemo(
    () => activeEmployees.filter((e) => isLateStatus(e.employee_attendance_status)),
    [activeEmployees],
  );
  const absentList = useMemo(
    () =>
      activeEmployees.filter(
        (e) => isAbsentStatus(e.employee_attendance_status) && !e.attendance_check_in_time,
      ),
    [activeEmployees],
  );
  const workingNow = useMemo(
    () =>
      activeEmployees
        .filter((e) => e.attendance_check_in_time && !e.attendance_check_out_time)
        .sort((a, b) =>
          String(b.attendance_check_in_time).localeCompare(String(a.attendance_check_in_time)),
        ),
    [activeEmployees],
  );
  const checkedOutCount = useMemo(
    () =>
      activeEmployees.filter((e) => e.attendance_check_in_time && e.attendance_check_out_time)
        .length,
    [activeEmployees],
  );
  const avgHours = useMemo(() => {
    const hrs = activeEmployees
      .map((e) => Number(e.employee_working_hours) || 0)
      .filter((h) => h > 0);
    return hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : 0;
  }, [activeEmployees]);

  const breakdown: { key: AttendanceKpiFilter | null; label: string; value: number; bar: string }[] = [
    { key: "on_time", label: "On time", value: headerData.check_in_on_time_employees, bar: "bg-emerald-500" },
    { key: "late", label: "Late check-in", value: headerData.check_in_late_employees, bar: "bg-amber-400" },
    { key: "absent", label: "Absent", value: headerData.selected_date_absent_employees, bar: "bg-rose-500" },
    { key: null, label: "On leave", value: headerData.selected_date_on_leave_employees ?? 0, bar: "bg-violet-400" },
  ];

  const kpis: {
    id: AttendanceKpiFilter;
    label: string;
    value: number;
    hint: string;
    icon: React.ReactNode;
    tone: string;
  }[] = [
    { id: "all", label: "Total employees", value: headerData.total_company_employees, hint: `${inactiveEmployeeCount} inactive not counted`, icon: <Users className="h-5 w-5" />, tone: "bg-sky-50 text-sky-600" },
    { id: "present", label: "Present", value: presentCount, hint: `${attendanceRate}% attendance`, icon: <UserCheck className="h-5 w-5" />, tone: "bg-emerald-50 text-emerald-600" },
    { id: "on_time", label: "On time", value: headerData.check_in_on_time_employees, hint: "Checked in before 9:45 AM", icon: <Clock className="h-5 w-5" />, tone: "bg-teal-50 text-teal-600" },
    { id: "late", label: "Late check-in", value: headerData.check_in_late_employees, hint: "On or after 9:45 AM", icon: <AlarmClock className="h-5 w-5" />, tone: "bg-amber-50 text-amber-600" },
    { id: "absent", label: "Absent", value: headerData.selected_date_absent_employees, hint: "No attendance recorded", icon: <UserX className="h-5 w-5" />, tone: "bg-rose-50 text-rose-600" },
  ];

  const historyHref = (employee: EmployeeAttendanceRow) => {
    const uid = employee.user_id ?? employee.employee_id;
    return uid != null && Number(uid) > 0
      ? `/dashboard/${orgId}/attendance-management/manage-attendance/0?employee_id=${encodeURIComponent(String(uid))}`
      : null;
  };

  const openDaily = (filter: AttendanceKpiFilter) => {
    setEmployeeMembershipTab("active");
    setActiveKpiFilter(filter);
    setView("daily");
  };

  const rulesHref = `/dashboard/${orgId}/attendance-management/manage-attendance/rules`;
  const viewTabs: { id: "overview" | "daily"; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "daily", label: "Daily attendance", icon: <ClipboardList className="h-4 w-4" />, count: filteredEmployees.length },
  ];

  const renderPeopleList = ({
    title,
    subtitle,
    rows,
    empty,
    filter,
    meta,
  }: {
    title: string;
    subtitle: string;
    rows: EmployeeAttendanceRow[];
    empty: string;
    filter?: AttendanceKpiFilter;
    meta: (e: EmployeeAttendanceRow) => React.ReactNode;
  }) => (
    <section className="flex flex-col border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900">
            {title} <span className="ml-1 text-[13px] font-medium text-slate-400">{rows.length}</span>
          </h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">{subtitle}</p>
        </div>
        {filter && rows.length ? (
          <button
            type="button"
            onClick={() => openDaily(filter)}
            className="shrink-0 text-[13px] font-semibold text-[#008CD3] hover:underline"
          >
            View all →
          </button>
        ) : null}
      </header>
      {rows.length ? (
        <ul className="divide-y divide-slate-100">
          {rows.slice(0, 6).map((e) => {
            const href = historyHref(e);
            const body = (
              <>
                <EmpAvatar employee={e} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-slate-900">
                    {e.employee_name}
                  </span>
                  <span className="block truncate text-[11.5px] text-slate-500">
                    {e.employee_designation || formatEmployeeId(e)}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[12.5px] tabular-nums text-slate-600">
                  {meta(e)}
                </span>
              </>
            );
            return (
              <li key={employeeRowKey(e)}>
                {href ? (
                  <Link href={href} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-sky-50/50">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-2.5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-5 border border-dashed border-slate-200 py-6 text-center text-[13px] text-slate-500">
          {empty}
        </p>
      )}
      {rows.length > 6 ? (
        <p className="mt-auto border-t border-slate-100 px-5 py-2 text-[12px] text-slate-500">
          +{rows.length - 6} more
        </p>
      ) : null}
    </section>
  );

  const cardCls = "border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]";

  return (
    <div className="min-h-full space-y-6 pb-6">
      {/* Header */}
      <section className="border border-slate-200 bg-white">
        <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-slate-900 text-white">
              <ClipboardList className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Attendance management
              </p>
              <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
                Manage attendance
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-slate-500">
                <span className="font-medium text-slate-700">{displayDateLabel}</span>
                {viewingToday ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live ·
                    biometric
                  </span>
                ) : (
                  <span className="text-amber-700">Past date</span>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">Attendance date</span>
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                max={maxSelectableDate}
                onChange={(e) => changeDate(e.target.value)}
                disabled={loading || refreshing}
                className="h-10 border border-slate-300 bg-white pl-9 pr-3 text-[13px] font-medium text-slate-800 outline-none transition focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15 disabled:opacity-60"
              />
            </label>
            {!viewingToday ? (
              <button type="button" onClick={resetToToday} className={headerBtnCls}>
                Today
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void loadAttendance(appliedQuery, true)}
              disabled={loading || refreshing}
              className={headerBtnCls}
              aria-label="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              onClick={() => setExportAllOpen(true)}
              disabled={loading || exportableEmployees.length === 0}
              className="inline-flex h-10 items-center gap-2 bg-[#008CD3] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>
        </div>
        {/* View tabs */}
        <nav
          className="flex overflow-x-auto border-t border-slate-200 px-2 [scrollbar-width:none] sm:px-4"
          role="tablist"
          aria-label="Attendance views"
        >
          {viewTabs.map((t) => {
            const active = view === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(t.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3.5 text-[13.5px] font-semibold transition ${
                  active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span className={active ? "text-[#008CD3]" : "text-slate-400"}>{t.icon}</span>
                {t.label}
                {t.count != null && !loading ? (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] tabular-nums ${
                      active ? "bg-[#008CD3] text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.count}
                  </span>
                ) : null}
                {active ? (
                  <span className="absolute inset-x-3 -bottom-px h-[2px] bg-[#008CD3]" aria-hidden />
                ) : null}
              </button>
            );
          })}
          <Link
            href={rulesHref}
            className="ml-auto inline-flex shrink-0 items-center gap-2 px-4 py-3.5 text-[13.5px] font-semibold text-slate-500 transition hover:text-[#0077B6]"
          >
            <BookOpen className="h-4 w-4 text-slate-400" />
            Rules &amp; policy
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </section>

      {error ? (
        <div className="flex items-start gap-2 border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => void loadAttendance(appliedQuery, true)}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* KPI cards — click to open the filtered daily list */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k, i) => {
            const active =
              view === "daily" && employeeMembershipTab === "active" && activeKpiFilter === k.id;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => (view === "daily" ? handleKpiFilterClick(k.id) : openDaily(k.id))}
                aria-pressed={active}
                className={`relative flex items-start gap-3 border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
                  i === 0 ? "col-span-2 sm:col-span-1" : ""
                } ${
                  active
                    ? "border-[#008CD3]/50 ring-1 ring-[#008CD3]/20"
                    : "border-slate-200/80 hover:border-[#008CD3]/30 hover:shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
                }`}
              >
                {active ? (
                  <span className="absolute inset-x-0 top-0 h-[2px] bg-[#008CD3]" aria-hidden />
                ) : null}
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${k.tone}`}>
                  {k.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium uppercase tracking-wide text-slate-500">
                    {k.label}
                  </span>
                  <span className="mt-1 block text-2xl font-semibold tabular-nums text-slate-900">
                    {loading ? "…" : k.value}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-slate-500">{k.hint}</span>
                </span>
              </button>
            );
          })}
        </div>

      {loading ? (
        <div className={`${cardCls} flex flex-col items-center gap-2 py-16 text-slate-500`}>
          <Loader2 className="h-8 w-8 animate-spin text-[#008CD3]" />
          <p className="text-[14px]">Loading attendance…</p>
        </div>
      ) : null}

      {/* ================= OVERVIEW ================= */}
      {view === "overview" && !loading && !error ? (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-3">
            <section className={`${cardCls} xl:col-span-2`}>
              <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-slate-900">Attendance snapshot</h2>
                  <p className="mt-0.5 text-[12.5px] text-slate-500">
                    {displayDateLabel} · active employees only
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openDaily("all")}
                  className="shrink-0 text-[13px] font-semibold text-[#008CD3] hover:underline"
                >
                  Daily list →
                </button>
              </header>
              <div className="grid gap-6 p-5 md:grid-cols-[220px_1fr]">
                <div className="flex flex-col items-center justify-center border border-slate-100 bg-slate-50/60 p-5 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                    Attendance rate
                  </p>
                  <p className="mt-2 text-[44px] font-semibold leading-none tabular-nums text-slate-900">
                    {attendanceRate}%
                  </p>
                  <p className="mt-2 text-[12.5px] text-slate-500">
                    {presentCount} of {total} present
                  </p>
                  <div className="mt-4 h-1.5 w-full overflow-hidden bg-slate-200">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.min(100, attendanceRate)}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  {breakdown.map((b) => {
                    const pct = total > 0 ? Math.round((b.value / total) * 100) : 0;
                    const row = (
                      <>
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <span className={`h-2.5 w-2.5 ${b.bar}`} />
                            {b.label}
                          </span>
                          <span className="tabular-nums text-slate-600">
                            <b className="text-slate-900">{b.value}</b> · {pct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden bg-slate-100">
                          <div className={`h-full ${b.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </>
                    );
                    const key = b.key;
                    return key ? (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => openDaily(key)}
                        className="block w-full text-left transition hover:opacity-80"
                      >
                        {row}
                      </button>
                    ) : (
                      <div key={b.label}>{row}</div>
                    );
                  })}
                  <dl className="grid grid-cols-3 border border-slate-200 text-center">
                    {[
                      { k: "Working now", v: workingNow.length },
                      { k: "Checked out", v: checkedOutCount },
                      { k: "Avg. hours", v: formatWorkingHours(avgHours) },
                    ].map((x, idx) => (
                      <div key={x.k} className={`px-2 py-3 ${idx ? "border-l border-slate-200" : ""}`}>
                        <dt className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-slate-400">
                          {x.k}
                        </dt>
                        <dd className="mt-1 text-[16px] font-semibold tabular-nums text-slate-900">
                          {x.v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </section>

            {renderPeopleList({
              title: "Working now",
              subtitle: "Checked in, not yet checked out",
              rows: workingNow,
              empty: viewingToday ? "Nobody is checked in right now." : "No open check-ins on this date.",
              meta: (e) => <>In {formatTime(e.attendance_check_in_time)}</>,
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {renderPeopleList({
              title: "Late check-ins",
              subtitle: "Arrived on or after 9:45 AM",
              rows: lateList,
              filter: "late",
              empty: "No late check-ins on this date.",
              meta: (e) => (
                <span className="font-medium text-amber-700">{formatTime(e.attendance_check_in_time)}</span>
              ),
            })}
            {renderPeopleList({
              title: "Not checked in",
              subtitle: "No attendance recorded for this date",
              rows: absentList,
              filter: "absent",
              empty: "Everyone has checked in.",
              meta: (e) => <span className="text-slate-500">{e.total_absent_days} absent this month</span>,
            })}
          </div>

          <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-slate-500">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Counts come from the biometric machine and cover active employees. See
            <Link href={rulesHref} className="font-semibold text-[#008CD3] hover:underline">
              Rules &amp; policy
            </Link>
            for how late, half day and leave are calculated.
          </p>
        </div>
      ) : null}

      {/* ================= DAILY ================= */}
      {view === "daily" && !loading && !error ? (
        <section className={cardCls}>
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex shrink-0 self-start border border-slate-200 p-0.5" role="group" aria-label="Membership">
              {(["active", "inactive"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMembershipTabChange(m)}
                  aria-pressed={employeeMembershipTab === m}
                  className={`inline-flex h-8 items-center gap-1.5 px-3 text-[12.5px] font-semibold transition ${
                    employeeMembershipTab === m ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {m === "active" ? "Active" : "Inactive"}
                  <span className="tabular-nums opacity-70">
                    {m === "active" ? activeEmployees.length : inactiveEmployeeCount}
                  </span>
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-[180px_1fr] lg:flex lg:items-center">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15 lg:w-44"
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {formatStatusLabel(s)}
                  </option>
                ))}
              </select>
              <div className="relative lg:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  placeholder="Search name, code, email, role…"
                  className="h-10 w-full border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#008CD3] focus:bg-white focus:ring-2 focus:ring-[#008CD3]/15"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:px-5">
            <p className="text-[12.5px] text-slate-500">
              <span className="font-semibold text-slate-900">{filteredEmployees.length}</span> of{" "}
              {membershipTabEmployees.length} {employeeMembershipTab} employees
              {employeeMembershipTab === "active" && activeKpiFilter !== "all" ? (
                <>
                  {" "}· <span className="font-medium text-slate-800">{kpiFilterLabel(activeKpiFilter)}</span>
                </>
              ) : null}
              {statusFilter ? (
                <>
                  {" "}· status <span className="font-medium text-slate-800">{formatStatusLabel(statusFilter)}</span>
                </>
              ) : null}
              {employeeMembershipTab === "inactive" ? " · KPI filters apply to active employees only" : null}
            </p>
            {activeKpiFilter !== "all" || statusFilter || userSearchQuery.trim() ? (
              <button
                type="button"
                onClick={() => {
                  setActiveKpiFilter("all");
                  setStatusFilter("");
                  setUserSearchQuery("");
                }}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#008CD3] hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            ) : null}
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="m-5 border border-dashed border-slate-200 px-6 py-12 text-center">
              <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center bg-slate-100 text-slate-400">
                <Users className="h-6 w-6" />
              </span>
              <p className="text-[15px] font-semibold text-slate-800">No records found</p>
              <p className="mt-1 text-[13px] text-slate-500">Try a different date, or clear the filters.</p>
            </div>
          ) : (
            <>
              {/* Table (lg+) */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[960px] text-left text-[13px]">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Employee</th>
                      <th className="px-4 py-3">Check in</th>
                      <th className="px-4 py-3">Check out</th>
                      <th className="px-4 py-3">Hours</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">This month</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEmployees.map((employee) => {
                      const href = historyHref(employee);
                      return (
                        <tr key={employeeRowKey(employee)} className="transition hover:bg-sky-50/40">
                          <td className="px-5 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <EmpAvatar employee={employee} />
                              <div className="min-w-0">
                                {href ? (
                                  <Link href={href} className="block truncate font-semibold text-slate-900 hover:text-[#0077B6]">
                                    {employee.employee_name}
                                  </Link>
                                ) : (
                                  <p className="truncate font-semibold text-slate-900">{employee.employee_name}</p>
                                )}
                                <p className="truncate text-[11.5px] text-slate-500">
                                  <span className="font-mono">{formatEmployeeId(employee)}</span>
                                  {employee.employee_designation ? ` · ${employee.employee_designation}` : ""}
                                </p>
                                {!href ? (
                                  <p className="text-[11px] font-medium text-amber-600">Not linked to portal</p>
                                ) : null}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {formatTime(employee.attendance_check_in_time)}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {formatTime(employee.attendance_check_out_time)}
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums text-slate-900">
                            {formatWorkingHours(employee.employee_working_hours)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusBadgeClass(employee.employee_attendance_status)}`}
                            >
                              {formatStatusLabel(employee.employee_attendance_status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-slate-500">
                            <span className="font-semibold text-emerald-700">{employee.total_present_days}</span> P ·{" "}
                            <span className="font-semibold text-amber-700">{employee.total_check_in_late_days}</span> L ·{" "}
                            <span className="font-semibold text-rose-700">{employee.total_absent_days}</span> A ·{" "}
                            <span className="font-semibold text-violet-700">{employee.total_on_leave_days}</span> Lv
                          </td>
                          <td className="px-5 py-3">
                            {href ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setExportEmployee(employee)}
                                  className="inline-flex h-8 items-center gap-1.5 border border-slate-200 px-2.5 text-[12px] font-medium text-slate-700 transition hover:border-slate-400"
                                >
                                  <Download className="h-3.5 w-3.5" /> Export
                                </button>
                                <Link
                                  href={href}
                                  className="inline-flex h-8 items-center gap-1.5 bg-sky-50 px-2.5 text-[12px] font-semibold text-[#0077B6] transition hover:bg-sky-100"
                                >
                                  History <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                              </div>
                            ) : (
                              <span className="block text-right text-[11.5px] text-slate-400">Unmapped</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Cards (< lg) */}
              <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:hidden">
                {filteredEmployees.map((employee) => {
                  const href = historyHref(employee);
                  return (
                    <li key={employeeRowKey(employee)} className="flex flex-col border border-slate-200 bg-white">
                      <div className="flex items-start gap-3 p-3.5">
                        <EmpAvatar employee={employee} size="lg" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14.5px] font-semibold text-slate-900">{employee.employee_name}</p>
                          <p className="truncate text-[11.5px] text-slate-500">
                            <span className="font-mono">{formatEmployeeId(employee)}</span>
                            {employee.employee_designation ? ` · ${employee.employee_designation}` : ""}
                          </p>
                          <span
                            className={`mt-1.5 inline-flex px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusBadgeClass(employee.employee_attendance_status)}`}
                          >
                            {formatStatusLabel(employee.employee_attendance_status)}
                          </span>
                        </div>
                      </div>
                      <dl className="grid grid-cols-3 border-t border-slate-100 text-center">
                        {[
                          { k: "In", v: formatTime(employee.attendance_check_in_time) },
                          { k: "Out", v: formatTime(employee.attendance_check_out_time) },
                          { k: "Hours", v: formatWorkingHours(employee.employee_working_hours) },
                        ].map((x, idx) => (
                          <div key={x.k} className={`px-2 py-2.5 ${idx ? "border-l border-slate-100" : ""}`}>
                            <dt className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-slate-400">{x.k}</dt>
                            <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-slate-900">{x.v}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="border-t border-slate-100 px-3.5 py-2 text-[11.5px] text-slate-500">
                        This month: {employee.total_present_days} present · {employee.total_check_in_late_days} late ·{" "}
                        {employee.total_absent_days} absent
                      </p>
                      {href ? (
                        <div className="mt-auto grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200 text-[12.5px] font-medium">
                          <button
                            type="button"
                            onClick={() => setExportEmployee(employee)}
                            className="flex items-center justify-center gap-1.5 py-2.5 text-slate-600 transition hover:bg-slate-50"
                          >
                            <Download className="h-4 w-4" /> Export
                          </button>
                          <Link
                            href={href}
                            className="flex items-center justify-center gap-1.5 py-2.5 text-[#0077B6] transition hover:bg-sky-50"
                          >
                            History <ChevronRight className="h-4 w-4" />
                          </Link>
                        </div>
                      ) : (
                        <p className="mt-auto border-t border-slate-200 px-3.5 py-2 text-[11.5px] font-medium text-amber-600">
                          Not linked to a portal user
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-2.5 text-[12px] text-slate-500">
                Showing {filteredEmployees.length} of {membershipTabEmployees.length} {employeeMembershipTab} employees ·
                Source: biometric machine
              </div>
            </>
          )}
        </section>
      ) : null}


      {dateToast && typeof document !== "undefined"
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[10000] flex justify-center px-3 lg:bottom-6"
              role="alert"
              aria-live="assertive"
            >
              <div className="pointer-events-auto flex max-w-md items-start gap-2.5 border border-[#F5C6C2] bg-white px-3 py-2.5 text-[#1F2937] shadow-lg sm:min-w-[320px]">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#FCE8E6] text-[#D93025]">
                  <AlertCircle className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-[13px] font-semibold text-[#1F2937]">Date</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#6B7280]">
                    {dateToast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDateToast(null)}
                  className="shrink-0 p-1 text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#374151]"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}

      <ExportAttendanceHistoryModal
        open={exportEmployee != null}
        onClose={() => setExportEmployee(null)}
        orgId={orgId}
        employee={exportEmployee}
      />

      <ExportAllEmployeesAttendanceModal
        open={exportAllOpen}
        onClose={() => setExportAllOpen(false)}
        orgId={orgId}
        employees={filteredEmployees}
        defaultMonth={appliedQuery.month ?? ymdToParts(appliedQuery.date || selectedDate).month}
        defaultYear={appliedQuery.year ?? ymdToParts(appliedQuery.date || selectedDate).year}
        filterDescription={exportFilterDescription}
      />
    </div>
  );
}

function ManageAttendancePageContent() {
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("employee_id");

  if (employeeId) {
    return <EmployeeAttendanceProfile employeeId={employeeId} />;
  }

  return <ManageAttendanceListPage />;
}

export default function ManageAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center gap-2 bg-[#F5F7FA] py-20 text-[#6B7280]">
          <Loader2 className="h-8 w-8 animate-spin text-[#008CD3]" />
          <p className="text-[14px]">Loading attendance…</p>
        </div>
      }
    >
      <ManageAttendancePageContent />
    </Suspense>
  );
}
