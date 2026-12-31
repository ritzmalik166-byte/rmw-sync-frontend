"use client";

import { useCallback, useEffect, useState } from "react";
import type { SandwichItem } from "@/lib/sandwich";

/** Payroll API client (server: /api/payroll/*). */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type SalaryStructure = {
  id: number;
  user_id: number;
  effective_from: string;
  monthly_gross: number;
  basic: number;
  hra: number;
  conveyance: number;
  medical: number;
  special_allowance: number;
  pf_enabled: number;
  pf_wage_mode: "ceiling" | "actual";
  esi_enabled: number;
  pt_enabled: number;
  tds_enabled: number;
  split_mode: "auto" | "custom";
  monthly_ctc: number;
  remarks: string | null;
  created_at?: string;
};

export type SalaryBreakup = {
  components: { basic: number; hra: number; conveyance: number; medical: number; special: number; gross: number };
  deductions: { employee_pf: number; esi_employee: number; professional_tax: number; tds: number; total: number };
  employer: { eps: number; epf: number; edli: number; pf_admin: number; esi: number; /** A provision, never deducted. */ gratuity: number; total: number };
  pf: { pf_wages: number; eps_wages: number; employee_pf: number; employer_eps: number; employer_epf: number; employer_edli: number; employer_pf_admin: number };
  esi_applicable: boolean;
  tds_annual: { taxable_income: number; tax: number; cess: number; total: number; projected_annual?: number };
  net_take_home: number;
  monthly_ctc: number;
  annual_ctc: number;
};

export type PayrollRates = {
  pf_employee_rate: number; pf_employer_rate: number; eps_rate: number; pf_wage_ceiling: number; edli_rate: number;
  pf_admin_rate: number; esi_employee_rate: number; esi_employer_rate: number; esi_wage_limit: number;
  pt_enabled: number; pt_state: string | null; pt_monthly_amount: number; tds_enabled: number; pay_days_basis: "calendar" | "fixed_30";
  lates_per_deduction: number; late_deduction_days: number; half_day_lop: number;
};

/**
 * Payslip downloads (PDF, Excel and ZIP) on My salary and Payroll. Switched off for now: set to true to bring the buttons back.
 */
export const PAYSLIP_DOWNLOADS: boolean = false;

export type PayslipMonth = {
  year: number; month: number; label: string;
  status: "draft" | "finalized" | "not_generated";
  net_pay: number | null; gross_earned: number | null; payable_days: number | null; lop_days: number | null; sandwich_days?: number | null;
};

export type SalaryOverview = {
  structure: SalaryStructure | null;
  breakup: SalaryBreakup | null;
  rates: PayrollRates;
  current_month: { year: number; month: number; label: string; payslip_available_from: string };
  last_completed: { year: number; month: number };
  payslips: PayslipMonth[];
};

export type PayslipDay = {
  date: string; weekday?: string; kind: string; lop: number; late: boolean; late_by_min: number;
  check_in: string | null; check_out: string | null; duration_min: number; note: string | null; sandwich?: boolean;
};

export type Payslip = {
  id: number; user_id: number; period_year: number; period_month: number; period_label: string; payslip_no: string;
  status: "draft" | "finalized"; generated_at: string | null; finalized_at: string | null;
  days_in_month: number; pay_basis_days: number; present_days: number; half_days: number; absent_days: number;
  paid_leave_days: number; unpaid_leave_days: number; weekly_off_days: number; holiday_days: number; regularized_days: number;
  /** Weekly offs and holidays lost to the sandwich policy. Already part of `lop_days`. */
  sandwich_days?: number;
  late_count: number; late_deduction_days: number; not_joined_days: number; lop_days: number; payable_days: number;
  fixed_gross: number; earned_basic: number; earned_hra: number; earned_conveyance: number; earned_medical: number;
  earned_special: number; gross_earned: number; lop_amount: number;
  pf_wages: number; employee_pf: number; esi_employee: number; professional_tax: number; tds: number;
  total_deductions: number; net_pay: number;
  eps_wages: number; employer_eps: number; employer_epf: number; employer_edli: number; employer_pf_admin: number;
  employer_esi: number; ctc_month: number;
  employee: {
    name: string | null; emp_code: string | null; email: string | null; designation: string | null; department: string | null;
    uan: string | null; bank_name: string | null; bank_account: string | null; ifsc: string | null;
    organization: { name: string | null; address: string | null };
  } | null;
  attendance: {
    join_date: string | null; payroll_exception: boolean; has_records: boolean; short_leave_days: number;
    offs_unpaid?: number; late_leave_days?: number; days?: PayslipDay[];
    /** Null when the organization had no sandwich policy in this month. */
    sandwiches?: SandwichItem[] | null;
  } | null;
  calc: {
    structure: { basic: number; hra: number; conveyance: number; medical: number; special_allowance: number; pf_wage_mode: string; effective_from: string };
    ratio: number; esi_applicable: boolean;
    /** Wages before the PF limit, and the limits of the month with their share of it (two in September 2026). */
    pf_base?: number; pf_limits?: { ceiling: number; share: number }[];
    esi_wages?: number; gratuity?: number;
    tds_annual: { taxable_income: number; tax: number; cess: number; total: number; projected_annual?: number };
    rates: Record<string, number | string | null>;
  } | null;
};

/** What PF is worked out on, for example "up to ₹25,000". September 2026 had two limits. */
export function pfLimitText(slip: Pick<Payslip, "calc">) {
  const limits = slip.calc?.pf_limits ?? [];
  if (limits.length > 1) return `up to ${inr(limits[0].ceiling)} until 16 September and ${inr(limits[1].ceiling)} from 17 September`;
  return `up to ${inr(limits[0]?.ceiling ?? Number(slip.calc?.rates.pf_wage_ceiling ?? 25000))}`;
}

/** One completed month in the salary history (no day-by-day log). */
export type SalaryMonth = Omit<Payslip, "id" | "generated_at" | "finalized_at">;

export type PayrollEmployeeRow = {
  user_id: number; user_name: string; user_email: string; user_image: string | null; emp_code: string | null; working?: boolean;
  role_name: string | null; department_name: string | null;
  structure: { id: number; effective_from: string; monthly_gross: number; basic: number; pf_enabled: number; pf_wage_mode: string; split_mode: string } | null;
  summary: {
    employee_pf: number; esi_employee: number; tds: number; professional_tax: number; total_deductions: number;
    net_take_home: number; employer_pf: number; monthly_ctc: number;
  } | null;
};

export type PayrollEmployeesData = {
  employees: PayrollEmployeeRow[];
  totals: { employees: number; with_structure: number; monthly_gross: number; net_take_home: number; employee_pf: number; employer_pf: number; monthly_ctc: number };
  current_month: SalaryOverview["current_month"];
  last_completed: { year: number; month: number };
  /** Completed months that can have payslips, newest first. */
  months: { year: number; month: number; label: string }[];
  can_edit: boolean;
};

export type PayrollRun = {
  id: number; status: "draft" | "finalized"; employees_count: number; total_gross: number; total_deductions: number;
  total_net: number; total_employee_pf: number; total_employer_pf: number; total_esi: number; total_tds: number; total_ctc: number;
  generated_at: string | null; generated_by_name: string | null; finalized_at: string | null; finalized_by_name: string | null;
};

export type RunSummary = {
  year: number; month: number; label: string; complete: boolean; available_from: string; eligible_employees: number;
  run: PayrollRun | null; payslips: Payslip[]; last_completed: { year: number; month: number };
};

export type EmployeeSalaryData = SalaryOverview & {
  employee: { user_id: number; user_name: string; user_image: string | null; emp_code: string | null };
  history: SalaryStructure[];
  can_edit: boolean;
};

export type PayrollSettings = {
  basic_pct: number; hra_pct_of_rest: number; conveyance_fixed: number; medical_fixed: number;
  pf_employee_rate: number; pf_employer_rate: number; eps_rate: number; pf_wage_ceiling: number; edli_rate: number;
  pf_admin_rate: number; default_pf_wage_mode: "ceiling" | "actual";
  esi_enabled: number; esi_employee_rate: number; esi_employer_rate: number; esi_wage_limit: number;
  pt_enabled: number; pt_state: string | null; pt_monthly_amount: number;
  tds_enabled: number; tds_standard_deduction: number;
  pay_days_basis: "calendar" | "fixed_30"; lates_per_deduction: number; late_deduction_days: number;
  half_day_lop: number; short_leave_lop: number; late_exempt_emp_codes: string[];
};

export type Period = { year: number; month: number };

export type StructureInput = {
  user_id?: number;
  split_mode: "auto" | "custom";
  monthly_gross?: number;
  basic?: number; hra?: number; conveyance?: number; medical?: number; special_allowance?: number;
  pf_enabled: number; /** Left out: the company default. */ pf_wage_mode?: "ceiling" | "actual"; esi_enabled: number; pt_enabled: number; tds_enabled: number;
  effective_from?: string; remarks?: string;
};

function token() {
  const t = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (!t) throw new Error("You are not signed in.");
  return t;
}

async function call<T>(method: string, path: string, orgId: string | number, params: Record<string, unknown> = {}, salaryKey?: string): Promise<T> {
  const isGet = method === "GET" || method === "DELETE";
  const qs = new URLSearchParams({ org_id: String(orgId), ...(isGet ? Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) : {}) });
  const res = await fetch(`${API_URL}/api/payroll/${path}?${qs}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, ...(isGet ? {} : { "Content-Type": "application/json" }), ...(salaryKey ? { "X-Salary-Key": salaryKey } : {}) },
    body: isGet ? undefined : JSON.stringify({ org_id: orgId, ...params }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json?.message || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (json.data ?? json) as T;
}

export const payrollApi = {
  /** The employee's own salary is locked: this trades their login password for a key the calls below need. */
  unlock: (orgId: string, password: string) => call<{ key: string; seconds: number }>("POST", "me/unlock", orgId, { password }),
  mySalary: (orgId: string, key: string) => call<SalaryOverview>("GET", "me/salary", orgId, {}, key),
  myHistory: (orgId: string, key: string) => call<SalaryMonth[]>("GET", "me/history", orgId, {}, key),
  myPayslip: (orgId: string, year: number, month: number, key: string) => call<Payslip>("GET", "me/payslip", orgId, { year, month }, key),
  employees: (orgId: string) => call<PayrollEmployeesData>("GET", "manage/employees", orgId),
  employeeSalary: (orgId: string, userId: number | string) => call<EmployeeSalaryData>("GET", "manage/salary", orgId, { user_id: userId }),
  employeeHistory: (orgId: string, userId: number | string) => call<SalaryMonth[]>("GET", "manage/history", orgId, { user_id: userId }),
  /** Payslips of several people and months, without the day-by-day log. */
  payslips: (orgId: string, userIds: number[], months: Period[]) => call<Payslip[]>("POST", "manage/payslips", orgId, { user_ids: userIds, months }),
  preview: (orgId: string, input: StructureInput) => call<{ structure: SalaryStructure; breakup: SalaryBreakup }>("POST", "manage/structure/preview", orgId, input),
  saveStructure: (orgId: string, input: StructureInput) => call<{ structure: SalaryStructure; breakup: SalaryBreakup }>("PUT", "manage/structure", orgId, input),
  deleteStructure: (orgId: string, id: number) => call<unknown>("DELETE", "manage/structure", orgId, { id }),
  run: (orgId: string, year: number, month: number) => call<RunSummary>("GET", "manage/run", orgId, { year, month }),
  runPayroll: (orgId: string, year: number, month: number) => call<{ generated: number }>("POST", "manage/run", orgId, { year, month }),
  setRunStatus: (orgId: string, year: number, month: number, action: "finalize" | "reopen") =>
    call<PayrollRun>("POST", "manage/run/status", orgId, { year, month, action }),
  employeePayslip: (orgId: string, userId: number | string, year: number, month: number) =>
    call<Payslip>("GET", "manage/payslip", orgId, { user_id: userId, year, month }),
  settings: (orgId: string) => call<PayrollSettings>("GET", "manage/settings", orgId),
  saveSettings: (orgId: string, patch: Partial<PayrollSettings>) => call<PayrollSettings>("PUT", "manage/settings", orgId, patch),
};

/** Download a payslip PDF. Pass userId for HR downloads; pass salaryKey for the signed-in employee's own payslip. */
export async function downloadPayslipPdf(orgId: string, year: number, month: number, userId?: number | string, salaryKey?: string) {
  const qs = new URLSearchParams({ org_id: orgId, year: String(year), month: String(month), ...(userId ? { user_id: String(userId) } : {}) });
  const path = userId ? "manage/payslip/pdf" : "me/payslip/pdf";
  const res = await fetch(`${API_URL}/api/payroll/${path}?${qs}`, { headers: { Authorization: `Bearer ${token()}`, ...(salaryKey ? { "X-Salary-Key": salaryKey } : {}) } });
  await saveResponse(res, `Payslip_${year}-${String(month).padStart(2, "0")}.pdf`);
}

/** HR: one PDF per person and month, together in a ZIP file. */
export async function downloadPayslipsZip(orgId: string, userIds: number[], months: Period[]) {
  const res = await fetch(`${API_URL}/api/payroll/manage/payslips/zip?org_id=${encodeURIComponent(orgId)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ org_id: orgId, user_ids: userIds, months: months.map(({ year, month }) => ({ year, month })) }),
  });
  await saveResponse(res, "Payslips.zip");
}

async function saveResponse(res: Response, fallbackName: string) {
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw Object.assign(new Error(json?.message || `Download failed (${res.status})`), { status: res.status });
  }
  const name = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
  saveBlob(await res.blob(), name || fallbackName);
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Load once per key; `reload()` refetches. Keeps previous data while reloading. */
export function usePayrollData<T>(loader: (() => Promise<T>) | null, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (!loader) return;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((err: Error) => !cancelled && setState((s) => ({ data: s.data, error: err.message || "Failed to load", loading: false })));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}

// ------------------------------------------------------------------ formatting

export function inr(value: number | null | undefined, opts: { decimals?: boolean } = {}) {
  const v = Number(value) || 0;
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: opts.decimals ? 2 : 0, maximumFractionDigits: opts.decimals ? 2 : 0 })}`;
}

/** Why weekly offs or holidays were not paid, or null. */
export function sandwichNote(s: Pick<SalaryMonth, "sandwich_days" | "attendance">) {
  if (!s.sandwich_days) return null;
  const why = (s.attendance?.sandwiches ?? []).filter((x) => x.days).map((x) => x.note.charAt(0).toLowerCase() + x.note.slice(1)).join("; ");
  return `Sandwich policy: ${fmtDays(s.sandwich_days)} weekly off or holiday ${s.sandwich_days === 1 ? "day is" : "days are"} not paid${why ? ` (${why})` : ""}. ${s.sandwich_days === 1 ? "It is" : "They are"} part of the days lost.`;
}

export function fmtDays(v: number | null | undefined) {
  const n = Number(v) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
}

export const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
