"use client";

import type { SandwichItem, SandwichRules } from "@/lib/sandwich";

/** The sandwich policy for management (/api/sandwich-policy). Owner, admin and HR, or anyone given Payroll. */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type RulesInput = SandwichRules & { exempt_user_ids: number[] };
export type RulesVersion = RulesInput & { id: number; effective_from: string; updated_at: string; updated_by_name: string | null };
export type SandwichPerson = { user_id: number; user_name: string; user_image: string | null; emp_code: string | null; department_name: string | null };
export type SandwichSetup = {
  today: string; defaults: RulesInput; /** In force today. */ current: RulesVersion | null; /** Newest first. */ versions: RulesVersion[]; people: SandwichPerson[];
  /** "YYYY-MM": payroll is final up to here. */ final_month: string | null; can_edit: boolean;
  /** After saving: months whose payslips were calculated with the rules before. */ recalculate?: { year: number; month: number }[];
};
export type SandwichReport = {
  year: number; month: number; in_force: boolean; people: (SandwichPerson & { items: SandwichItem[]; days: number; /** Null without a salary. */ amount: number | null })[];
  totals: { people: number; days: number; amount: number };
};

async function call<T>(orgId: string, method: string, path = "", { body, query = {} }: { body?: object; query?: Record<string, string> } = {}): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("You are not signed in.");
  const res = await fetch(`${API_URL}/api/sandwich-policy${path}?${new URLSearchParams({ org_id: orgId, ...query })}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify({ org_id: Number(orgId), ...body }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}

export const sandwichApi = {
  setup: (orgId: string) => call<SandwichSetup>(orgId, "GET"),
  save: (orgId: string, rules: RulesInput, effective_from: string) => call<SandwichSetup>(orgId, "PUT", "", { body: { ...rules, effective_from } }),
  remove: (orgId: string, id: number) => call<SandwichSetup>(orgId, "DELETE", `/versions/${id}`),
  report: (orgId: string, year: number, month: number) => call<SandwichReport>(orgId, "GET", "/report", { query: { year: String(year), month: String(month) } }),
  /** How a month would look under these rules. Saves nothing. */
  preview: (orgId: string, year: number, month: number, rules: RulesInput) => call<SandwichReport>(orgId, "POST", "/preview", { body: { year, month, rules } }),
};
