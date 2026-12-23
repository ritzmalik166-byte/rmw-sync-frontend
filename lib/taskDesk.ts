"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import { useEmployeePortal } from "@/lib/employeePortal";
import { type MyTask, type TaskStage, isOverdue, taskStage } from "@/lib/myTasks";
import type { MapPerson } from "@/lib/teamMap";

/** Tasks page for HR and managers (/api/task-management/desk). Who sees whose tasks is decided in server/services/tasks/taskDesk.js. */
export type DeskTask = MyTask & {
  employee_name: string; employee_image: string | null; department_id: number | null; department_name: string | null; sent_back: number;
  can_edit: boolean; can_delete: boolean; can_review: boolean;
};
export type DeskPerson = MapPerson & { department_id: number | null; team_id: number | null };
export type DeskDepartment = { id: number; department_name: string; manager_id: number | null };
export type DeskData = {
  org_name: string;
  me: { user_id: number; full: boolean; can_assign: boolean; can_edit: boolean; can_delete: boolean };
  departments: DeskDepartment[]; teams: { id: number; team_name: string; department_id: number; lead_id: number | null }[];
  people: DeskPerson[]; tasks: DeskTask[]; recent_days: number;
};
export type TaskEventKind = "assigned" | "received" | "started" | "delayed" | "submitted" | "approved" | "sent_back" | "edited" | "reassigned" | "deleted";
export type TaskEvent = {
  id: number; task_id: number; employee_id: number; event: TaskEventKind; task_title: string; note: string | null; created_at: string;
  actor_id: number | null; actor_name: string | null; employee_name: string; employee_image: string | null; task_exists: number;
};
export type Score = {
  total: number; approved: number; review: number; open: number; overdue: number; on_time: number; late: number; sent_back: number;
  submitted: number; on_time_rate: number | null; score: number | null;
};
export type PersonScore = Score & { user_id: number; user_name: string; user_image: string | null; department_name: string | null };
export type PerformanceData = { from: string; to: string; people: PersonScore[]; total: Score; tasks: DeskTask[] };
export type TaskInput = {
  title: string; description: string; priority: string; start_date: string; deadline: string; deadline_time: string; employee_ids?: number[]; employee_id?: number;
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

/** One request to the desk API; rejects with a message that can be shown. */
export async function deskRequest<T>(orgId: string, path: string, { method = "GET", query = {}, body }: { method?: string; query?: Record<string, string | number>; body?: object } = {}): Promise<T> {
  const qs = new URLSearchParams({ org_id: orgId, ...Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${API}/api/task-management/desk${path}?${qs}`, {
    method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` }, body: body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new Error("Could not reach the server. Check your connection and try again."); });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}

/** The desk, kept up to date while colleagues work. `version` changes with every update, so other tabs can reload too. */
export function useTaskDesk(orgId: string) {
  const { data, loading, error, reload: load } = useEmployeePortal<DeskData>(orgId, "/task-management/desk");
  const { socket } = useContext(SocketContext);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => { load(); setVersion((v) => v + 1); }, [load]);
  useEffect(() => {
    if (!socket) return;
    socket.on("tasks_updated", reload);
    return () => void socket.off("tasks_updated", reload);
  }, [socket, reload]);
  return { data, loading, error, reload, version };
}

export type StageFilter = "all" | "overdue" | TaskStage;
export const inStage = (t: DeskTask, stage: StageFilter, now: number) => stage === "all" || (stage === "overdue" ? isOverdue(t, now) : taskStage(t) === stage);

/** Everybody on the desk, including people of other departments whose tasks this person reviews or assigned. */
export function usePeopleOf(data: DeskData | null, department: number | null) {
  return useMemo(() => {
    if (!data) return [];
    const all = new Map(data.people.map((p) => [p.user_id, p]));
    for (const t of data.tasks) {
      if (!all.has(t.employee_id)) all.set(t.employee_id, { user_id: t.employee_id, user_name: t.employee_name, user_email: "", user_image: t.employee_image, is_owner: false, role_name: null, designation: null, department_name: t.department_name, department_id: t.department_id, team_id: null });
    }
    return [...all.values()].filter((p) => department === null || p.department_id === department);
  }, [data, department]);
}

// ---------------------------------------------------------------- dates

export const ymd = (d: Date) => d.toLocaleDateString("en-CA");
export type Range = { from: string; to: string };
export type RangeId = "today" | "week" | "month" | "last_month" | "custom";
export const RANGES: { id: RangeId; label: string }[] = [
  { id: "today", label: "Today" }, { id: "week", label: "Last 7 days" }, { id: "month", label: "This month" }, { id: "last_month", label: "Last month" }, { id: "custom", label: "Choose dates" },
];
export function rangeOf(id: RangeId, now = new Date()): Range {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  if (id === "week") return { from: ymd(new Date(y, m, d - 6)), to: ymd(now) };
  if (id === "month") return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) };
  if (id === "last_month") return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) };
  return { from: ymd(now), to: ymd(now) };
}
export const longDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const rangeText = ({ from, to }: Range) => (from === to ? longDay(from) : `${longDay(from)} to ${longDay(to)}`);
