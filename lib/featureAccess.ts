"use client";

import { useEffect, useState } from "react";

/** Feature Access (/api/access-control). The features and rules live on the server: server/config/accessCatalog.js and services/access/featureAccess.js. */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type Level = "view" | "edit" | "full";
export type Category = "employee" | "management";
export type Services = Record<string, Level | null>;
export type Service = { id: string; category: Category; group: string; label: string; description: string; levels: Level[]; needs: string[]; sensitive: boolean };
export type AccessPerson = {
  user_id: number; user_name: string; user_image: string | null; designation: string | null; department_name: string | null; role_name: string | null;
  services: Services; dashboard: Category;
  /** The owner, admins and managers have the management dashboard whatever is switched on. */
  always_management: boolean;
  /** Why this person cannot be changed by the signed-in one. */
  locked: string | null;
};
export type AccessData = {
  /** `may_give`: null means everything, otherwise the highest level per feature. */
  me: { user_id: number; can_edit: boolean; may_give: Services | null };
  services: Service[]; people: AccessPerson[];
};
export type MyAccess = { dashboard: Category; /** Employee features that HR switched off. */ off: string[] };

export const RANK: Record<Level, number> = { view: 1, edit: 2, full: 3 };

async function call<T>(orgId: string, path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("You are not signed in.");
  const res = await fetch(`${API_URL}/api/access-control${path}?org_id=${encodeURIComponent(orgId)}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}

export const fetchAccess = (orgId: string) => call<AccessData>(orgId, "");
export const saveAccess = (orgId: string, userId: number, changes: Partial<Services>) =>
  call<AccessPerson>(orgId, `/people/${userId}`, { method: "PUT", body: JSON.stringify({ changes }) });

/** The same rule as the server's `settle`: a page's needs go on with it, and a page goes off when something it needs does. */
export function settle(before: Services, changes: Services, services: Service[]): Services {
  const next = { ...before, ...changes };
  const levelsOf = (id: string) => services.find((s) => s.id === id)?.levels ?? [];
  for (let again = true; again;) {
    again = false;
    for (const s of services) {
      const level = next[s.id];
      const missing = level && s.needs.find((id) => !next[id] && levelsOf(id).length);
      if (!level || !missing) continue;
      if (missing in changes) next[s.id] = null;
      else next[missing] = levelsOf(missing).find((l) => RANK[l] >= RANK[level]) ?? levelsOf(missing).at(-1)!;
      again = true;
    }
  }
  return next;
}

export const changesBetween = (before: Services, after: Services): Services =>
  Object.fromEntries(Object.entries(after).filter(([id, level]) => (before[id] ?? null) !== level));

/** The dashboard that follows from what is switched on. */
export const dashboardFor = (person: AccessPerson, services: Services, list: Service[]): Category =>
  person.always_management || list.some((s) => s.category === "management" && services[s.id]) ? "management" : "employee";

// ---------------------------------------------------------------- the signed-in person's own menus

const mine = new Map<string, Promise<MyAccess>>();

/** Loaded once per page load. Null until it is known, so menus show everything rather than flicker. */
export function useMyAccess(orgId: string): MyAccess | null {
  const [access, setAccess] = useState<{ key: string; value: MyAccess } | null>(null);
  useEffect(() => {
    const token = orgId ? localStorage.getItem("token") : null;
    if (!token) return;
    const key = `${orgId}|${token}`;
    let cancelled = false;
    if (!mine.has(key)) {
      const request = call<MyAccess>(orgId, "/me");
      mine.set(key, request);
      request.catch(() => mine.delete(key));
    }
    mine.get(key)!.then((value) => {
      // the website and the notifications read this to choose the dashboard
      localStorage.setItem("dashboard_type", value.dashboard);
      if (!cancelled) setAccess({ key: orgId, value });
    }).catch(() => { /* the menus stay as they are */ });
    return () => { cancelled = true; };
  }, [orgId]);
  return access?.key === orgId ? access.value : null;
}

/** Pages of an employee feature, as the first part of the address after the organization. */
const PAGES: Record<string, string> = {
  "attendance-history": "my-attendance", regularization: "my-attendance", "comp-off": "my-attendance", "my-attendance-history": "my-attendance",
  "my-leaves": "my-leaves", "tasks-management": "my-tasks", "my-team": "my-team", assets: "my-assets", "asset-handover": "my-assets", "asset-management": "my-assets",
  "sync-connection": "my-chat", "my-salary": "my-salary", "exit-process": "my-exit", "shift-attendance": "my-shift-attendance", "shift-salary": "my-shift-salary",
};
/** The employee feature a page belongs to, or null. Some addresses mean something else on the management dashboard. */
export function employeeFeatureOf(pathname: string): string | null {
  const [, dashboard, , page] = pathname.split("/");
  if (dashboard === "dashboard" && page === "tasks-management") return null;
  return PAGES[page] ?? null;
}
