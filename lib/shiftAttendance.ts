import type { AttendanceDay, DayStatus } from "@/lib/employeePortal";
import type { SalaryMonth } from "@/services/payroll";

/** Data for the shift pages (server: /api/shift-attendance/*, services/shift). */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export const WEEK = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export type Weekday = (typeof WEEK)[number];
export const DAY_NAME: Record<Weekday, string> = { MON: "Monday", TUE: "Tuesday", WED: "Wednesday", THU: "Thursday", FRI: "Friday", SAT: "Saturday", SUN: "Sunday" };

export type ShiftRules = { on_time_until: string; late_until: string; full_day_out: string };
export type ShiftBrief = { id: number | null; shift_name: string; start_time: string; end_time: string; working_days: Weekday[]; rules: ShiftRules };
export type Shift = ShiftBrief & { id: number; late_after_min: number; half_day_after_min: number; early_out_min: number; people: number };
export type ShiftInput = Pick<Shift, "shift_name" | "start_time" | "end_time" | "working_days" | "late_after_min" | "half_day_after_min" | "early_out_min">;
export type ShiftSource = "employee" | "department" | "default";
type NextChange = { id: number; shift_id: number | null; from: string } | null;
export type Person = { working?: boolean; user_id: number; user_name: string; user_image: string | null; emp_code: string | null; department_id: number | null; department_name: string | null };
export type ShiftPerson = Person & { shift_id: number | null; source: ShiftSource; since: string | null; next: NextChange };
export type ShiftDepartment = { id: number; department_name: string; people: number; shift_id: number | null; since: string | null; next: NextChange };
export type ShiftChange = { id: number; target: "department" | "employee"; target_name: string; shift_id: number | null; shift_name: string | null; effective_from: string; assigned_by: string | null; changed_at: string };
export type ShiftSetupData = { today: string; company_default: ShiftBrief; shifts: Shift[]; departments: ShiftDepartment[]; people: ShiftPerson[]; history: ShiftChange[] };

export type Period = { year: number; month: number; days: number; today: string; label: string; in_progress: boolean };
/** The shifts a month was judged by, with the first day each one applied. */
export type UsedShift = ShiftBrief & { source: ShiftSource; from: string };
export type ShiftDay = AttendanceDay & { shift_id: number | null; worked_off: boolean; current: { status: DayStatus; is_late: boolean } | null };
export type ShiftSummary = {
  present: number; half_day: number; absent: number; leave: number; weekly_off: number; holiday: number; late: number; worked_off: number;
  missed_punch_out: number; total_minutes: number; working_days: number; attendance_rate: number;
};
export type ShiftMonth = { period: Period; employee: Person; shifts: UsedShift[]; summary: ShiftSummary; days: ShiftDay[] };
export type AttendanceRow = Person & { shifts: UsedShift[]; summary: ShiftSummary; changed_days: number; check_shift: boolean; strip: (DayStatus | "late")[] };
export type AttendanceListData = { period: Period; employees: AttendanceRow[] };

export type CurrentPay = { net_pay: number; payable_days: number; lop_days: number } | null;
export type SalaryRow = Person & {
  shifts: UsedShift[]; current: CurrentPay; check_shift: boolean;
  salary: Pick<SalaryMonth, "fixed_gross" | "payable_days" | "pay_basis_days" | "lop_days" | "lop_amount" | "gross_earned" | "total_deductions" | "net_pay" | "late_count" | "sandwich_days"> | null;
};
export type SalaryListData = { period: Period; employees: SalaryRow[] };
export type ShiftSalaryData = { period: Period; employee: Person; shifts: UsedShift[]; slip: SalaryMonth | null; current: CurrentPay };

async function call<T>(orgId: string, method: string, path: string, { body, query, headers }: { body?: object; query?: Record<string, string | number>; headers?: Record<string, string> } = {}): Promise<T> {
  const qs = new URLSearchParams({ org_id: orgId, ...Object.fromEntries(Object.entries(query ?? {}).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${API_URL}/api/shift-attendance/${path}?${qs}`, {
    method, headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
    body: body ? JSON.stringify({ org_id: Number(orgId), ...body }) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json?.message || `Request failed (${res.status})`), { status: res.status });
  return json.data as T;
}

/** Every change returns the whole new setup. */
export const shiftApi = {
  setup: (orgId: string) => call<ShiftSetupData>(orgId, "GET", "setup"),
  create: (orgId: string, body: ShiftInput) => call<ShiftSetupData>(orgId, "POST", "shifts", { body }),
  update: (orgId: string, id: number, body: ShiftInput) => call<ShiftSetupData>(orgId, "PUT", `shifts/${id}`, { body }),
  remove: (orgId: string, id: number) => call<ShiftSetupData>(orgId, "DELETE", `shifts/${id}`),
  assign: (orgId: string, body: { target: "department" | "employee"; ids: number[]; shift_id: number | null; effective_from: string }) => call<ShiftSetupData>(orgId, "POST", "assignments", { body }),
  undo: (orgId: string, id: number) => call<ShiftSetupData>(orgId, "DELETE", `assignments/${id}`),
  mySalary: (orgId: string, key: string, year: number, month: number) => call<ShiftSalaryData>(orgId, "GET", "me/salary", { query: { year, month }, headers: { "X-Salary-Key": key } }),
};

export const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const hours = (s: Pick<ShiftBrief, "start_time" | "end_time">) => `${clock(s.start_time)} to ${clock(s.end_time)}`;
export const offDays = (days: Weekday[]) => WEEK.filter((d) => !days.includes(d));
export const offLabel = (days: Weekday[]) => {
  const off = offDays(days).map((d) => DAY_NAME[d]);
  return off.length ? off.join(" and ").replace(/ and (?=.* and )/g, ", ") : "None";
};
export const thisMonth = () => ({ year: new Date().getFullYear(), month: new Date().getMonth() + 1 });
