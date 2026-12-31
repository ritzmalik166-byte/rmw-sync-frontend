"use client";

import { useCallback, useEffect, useState } from "react";
import type { SandwichMonth, SandwichRules } from "@/lib/sandwich";
import type { AttendancePolicy } from "@/lib/attendancePolicy";

/** Data layer for the employee self-service pages (server: /api/employee-portal/*). */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type DayStatus =
  | "present" | "half_day" | "absent" | "weekly_off" | "holiday" | "leave"
  | "other" | "pending" | "no_record" | "upcoming";

export type AttendanceDay = {
  date: string;
  weekday: string;
  status: DayStatus;
  essl_status: string | null;
  essl_status_code: string | null;
  check_in: string | null;
  check_out: string | null;
  duration_min: number;
  late_by_min: number;
  early_by_min: number;
  present_credit: number;
  punch_count: number;
  punch_records: string | null;
  holiday_name: string | null;
  source: "essl" | "portal" | null;
  /** Only when the organization has its own attendance policy. */
  is_late?: boolean;
  policy_note?: string | null;
  missed_punch_out?: boolean;
  regularized?: boolean;
  leave?: { name: string; session: string | null; paid: boolean; days: number } | null;
};

/** A late mark. A half day can carry one for leaving early, without any late minutes. */
export const isLateDay = (d: AttendanceDay) => d.is_late ?? d.late_by_min > 0;

export type MonthSummary = {
  present: number; half_day: number; absent: number; weekly_off: number; holiday: number; leave: number;
  late: number; early_exit: number; total_minutes: number; worked_days: number; present_credit: number;
  avg_minutes: number; attendance_rate: number;
};

export type ShiftInfo = {
  portal: { shift_name: string; start_time: string; end_time: string; late_after: string | null } | null;
  essl: { shift_name: string; short_name: string; begin_time: string; end_time: string; duration_min: number } | null;
};

export type LeaveBalance = {
  leave_type_id: number; leave_type_name: string; short_name: string | null;
  yearly_limit: string | null; carry_forward_limit: string | null;
  total_leaves: number; used_leaves: number; remaining_leaves: number; valid_from?: string | null; valid_to?: string | null;
};

export type TrendPoint = {
  ym: string; present: number; half_day: number; absent: number; weekly_off: number; late: number; avg_minutes: number;
};

export type DashboardData = {
  profile: {
    user_id: number; user_name: string; user_email: string; user_phone: string; emp_code: string | null;
    role_name: string | null; essl_employee_id: number | null; device_code: string | null; designation: string | null;
    gender: string | null; date_of_joining: string | null; essl_status: string | null;
    department_name: string | null; company_name: string | null;
  };
  shift: ShiftInfo;
  today: (AttendanceDay & { punches: { time: string; device_name: string | null }[] }) | null;
  month: { year: number; month: number; summary: MonthSummary; days: AttendanceDay[]; sandwich?: SandwichMonth };
  trend: TrendPoint[];
  leaves: LeaveBalance[];
  biometric: { enrolled: { type: string; templates: number }[]; device_code: string | null };
  holidays: { holiday_name: string; holiday_date: string; end_date: string | null }[];
  recent_punches: { punch_at: string; essl_device_id: number | null; device_name: string | null }[];
  last_sync: string | null;
};

export type MonthAttendance = { year: number; month: number; summary: MonthSummary; days: AttendanceDay[]; sandwich?: SandwichMonth };

export type AnalyticsData = {
  monthly: (TrendPoint & { early_exit: number; total_minutes: number; avg_late_min: number })[];
  weekday: { dow: number; day: string; days: number; attended: number; late: number; avg_minutes: number }[];
  checkin_buckets: { hour: string; n: number }[];
};

export type PunchesData = {
  from: string; to: string; device_code: string; last_sync: string | null; available_from: string | null;
  punches: { device_log_id: number; source_table: string; punch_at: string; punch_date: string;
    essl_device_id: number | null; device_name: string | null; device_mode: string | null }[];
};

export type RulesData = {
  shift: ShiftInfo;
  essl_shifts: { shift_name: string; short_name: string; begin_time: string; end_time: string; duration_min: number }[];
  leave_types: { id: number; leave_type_name: string; short_name: string | null; yearly_limit: string | null;
    carry_forward_limit: string | null; gender: string | null; consider_weekly_off: number | null;
    consider_holiday: number | null; allow_negative_balance: number | null; marked_as: string | null }[];
  leave_year: { year_from: string; year_to: string; current_leave_year: number } | null;
  holidays: { holiday_name: string; holiday_date: string; end_date: string | null }[];
  status_codes: { code: string; label: string; days: number }[];
  devices: { device_name: string; direction: string | null }[];
  checkout_after: string | null;
  weekly_off_days: string[];
  policy?: AttendancePolicy | null;
  /** The sandwich policy in force today. */
  sandwich?: SandwichRules | null;
};

export type PortalNotification = { id: number; type: string; title: string; body: string; is_read: number; created_at: string };

export type LeaveRequest = {
  id: number | string; leave_type: string; start_date: string; end_date: string; leave_days: number | null;
  leave_duration: string | null; reason: string | null; status: string | null; applied_at: string | null; source: "portal" | "legacy";
};

type Result<T> = { key: string; data: T | null; error: string | null };

/** Someone who may assign tasks (/task-assigners). */
export type TaskAssigner = {
  user_id: number; user_name: string; user_email: string; user_image: string | null; is_owner: boolean;
  role_name: string | null; designation: string | null; department_name: string | null;
};
/** What any employee may see about a colleague (/colleague). */
export type ColleagueData = TaskAssigner & {
  teams: string[]; reports_to: { user_id: number; user_name: string; user_image: string | null } | null;
};

/** Fetch an /api/employee-portal endpoint (or, with a leading slash, any /api path) for the current org; refetches when `query` changes. */
export function useEmployeePortal<T>(orgId: string, path: string, query: Record<string, string | number> = {}) {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: "", data: null, error: null });
  const qs = new URLSearchParams({ org_id: orgId, ...Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])) }).toString();
  const key = `${path}?${qs}#${nonce}`;

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    const token = localStorage.getItem("token");
    const request = token
      ? fetch(`${API_URL}/api/${path.startsWith("/") ? path.slice(1) : `employee-portal/${path}`}?${qs}`, { headers: { Authorization: `Bearer ${token}` } }).then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
          return json.data as T;
        })
      : Promise.reject(new Error("You are not signed in."));
    request
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((err: Error) => !cancelled && setResult((prev) => ({ key, data: prev.data, error: err.message || "Failed to load" })));
    return () => {
      cancelled = true;
    };
  }, [orgId, path, qs, key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  // keep showing the previous data while a new request is in flight
  return { data: result.data, loading: result.key !== key, error: result.key === key ? result.error : null, reload };
}

/** POST to /api/attendance-policy (month-end choice, notifications read). */
export async function postAttendancePolicy<T>(orgId: string, path: string, body: object = {}): Promise<T> {
  const res = await fetch(`${API_URL}/api/attendance-policy/${path}?org_id=${orgId}`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
    body: JSON.stringify({ org_id: Number(orgId), ...body }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}

// ---------------------------------------------------------------- formatters

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtTime(value: string | null | undefined): string {
  if (!value) return "—";
  const m = String(value).match(/(\d{2}):(\d{2})/);
  if (!m) return "—";
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

export function fmtDuration(min: number | null | undefined): string {
  const v = Math.max(0, Math.round(Number(min) || 0));
  if (!v) return "—";
  return `${Math.floor(v / 60)}h ${String(v % 60).padStart(2, "0")}m`;
}

export function fmtDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }): string {
  if (!value) return "—";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", opts);
}

export function fmtYm(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${String(y).slice(2)}`;
}

export function fmtShiftTime(value: string | null | undefined): string {
  return value ? fmtTime(`2000-01-01 ${String(value).slice(0, 5)}`) : "—";
}

export const STATUS_META: Record<DayStatus, { label: string; badge: string; dot: string; cell: string }> = {
  present: { label: "Present", badge: "bg-hr-success-soft text-hr-success-ink ring-transparent", dot: "bg-hr-success", cell: "bg-hr-success text-white" },
  half_day: { label: "Half day", badge: "bg-hr-half-soft text-hr-half-ink ring-transparent", dot: "bg-hr-half", cell: "bg-hr-half text-white" },
  absent: { label: "Absent", badge: "bg-hr-absent-soft text-hr-absent-ink ring-transparent", dot: "bg-hr-absent", cell: "bg-hr-absent text-white" },
  weekly_off: { label: "Weekly off", badge: "bg-hr-fill text-hr-text ring-transparent", dot: "bg-hr-idle", cell: "bg-hr-fill text-hr-text" },
  holiday: { label: "Holiday", badge: "bg-hr-fill text-hr-ink ring-transparent", dot: "bg-hr-navy", cell: "bg-hr-navy text-white" },
  leave: { label: "Leave", badge: "bg-hr-leave-soft text-hr-leave-ink ring-transparent", dot: "bg-hr-leave", cell: "bg-hr-leave text-white" },
  other: { label: "Other", badge: "bg-hr-fill text-hr-text ring-transparent", dot: "bg-hr-idle", cell: "bg-hr-fill text-hr-text" },
  pending: { label: "Today", badge: "bg-hr-half-soft text-hr-half-ink ring-transparent", dot: "bg-hr-primary", cell: "bg-white text-hr-primary ring-2 ring-hr-primary" },
  no_record: { label: "No record", badge: "bg-hr-fill text-hr-text ring-transparent", dot: "bg-hr-idle", cell: "bg-hr-fill text-hr-text" },
  upcoming: { label: "Upcoming", badge: "bg-hr-fill text-hr-text ring-transparent", dot: "bg-hr-idle", cell: "bg-hr-fill text-hr-text" },
};

/** Sub-pages of Attendance history (shown in the header when inside that route). */
export const ATTENDANCE_SUB_PAGES = [
  { slug: "", label: "Daily records" },
  { slug: "analytics", label: "Analytics" },
  { slug: "punches", label: "Punch log" },
  { slug: "rules", label: "Rules & policy" },
] as const;

export type ProfileData = {
  profile: DashboardData["profile"] & {
    user_image?: string | null; employee_code: string | null; employment_type: string | null; enrolled_date: string | null; blood_group: string | null;
    location: string | null; essl_contact_no: string | null; essl_email: string | null; essl_synced_at: string | null;
    enrolled_device_name: string | null; account_created: string | null; is_active: number | null; member_since: string | null;
    biometric_linked: number;
  };
  organization: { org_name: string; org_email: string | null; org_phone: string | null } | null;
  teams: { team_name: string; joined_date: string }[];
  shift: ShiftInfo;
  weekly_off_days: string[];
  leaves: { leave_type_name: string; short_name: string | null; total_leaves: number; used_leaves: number; remaining_leaves: number }[];
  biometric: {
    enrolled: { type: string; templates: number }[];
    machines: { essl_device_id: number; device_name: string | null; serial_number: string | null; location: string | null; direction: string | null }[];
  };
  lifetime: {
    first_day: string | null; last_day: string | null; present: number; half_day: number; absent: number; late: number;
    first_punch: string | null; last_punch: string | null; punches: number;
  };
};
