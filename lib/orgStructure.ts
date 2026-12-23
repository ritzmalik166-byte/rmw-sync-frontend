"use client";

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import { clearManageTeamsPageCaches } from "@/lib/employeeManagementCache";
import { useEmployeePortal } from "@/lib/employeePortal";
import type { MapPerson } from "@/lib/teamMap";

/** Departments, managers, teams and leads (/api/org-structure). The rules live on the server: server/services/org/structure.js. */
export type Department = { id: number; department_name: string; department_info: string | null; manager_id: number | null };
export type Team = { id: number; team_name: string; team_info: string | null; lead_id: number | null; department_id: number | null };
/** `full`: HR and admins, who may change everything. `managed`: the departments this person manages. */
export type StructureAccess = { user_id: number; name: string; full: boolean; managed: number[]; can_create: boolean };
type StructureData = {
  me: StructureAccess; people: MapPerson[]; departments: Department[]; department_members: { user_id: number; department_id: number }[];
  teams: Team[]; memberships: { user_id: number; team_id: number }[];
};
export type ActivityData = {
  items: { id: number; action_type: string; text: string; created_at: string; user_id: number | null; user_name: string | null; user_image: string | null }[];
  people: { user_id: number; user_name: string; changes: number }[]; more: boolean;
};

export type Structure = ReturnType<typeof indexStructure>;

/** The same data with quick look-ups. */
export function indexStructure(data: StructureData) {
  const person = new Map(data.people.map((p) => [p.user_id, p]));
  const department = new Map(data.departments.map((d) => [d.id, d]));
  const team = new Map(data.teams.map((t) => [t.id, t]));
  const departmentIdOf = new Map(data.department_members.map((m) => [m.user_id, m.department_id]));
  const byName = (a: MapPerson, b: MapPerson) => a.user_name.localeCompare(b.user_name);
  const teamPeople = new Map<number, MapPerson[]>(data.teams.map((t) => [t.id, []]));
  const teamsOfPerson = new Map<number, Team[]>();
  for (const m of data.memberships) {
    const p = person.get(m.user_id), t = team.get(m.team_id);
    if (!p || !t) continue;
    teamPeople.get(t.id)!.push(p);
    teamsOfPerson.set(p.user_id, [...(teamsOfPerson.get(p.user_id) ?? []), t]);
  }
  // the lead comes first
  for (const t of data.teams) teamPeople.get(t.id)!.sort((a, b) => Number(b.user_id === t.lead_id) - Number(a.user_id === t.lead_id) || byName(a, b));
  const departmentPeople = new Map<number, MapPerson[]>(data.departments.map((d) => [d.id, []]));
  for (const p of data.people) departmentPeople.get(departmentIdOf.get(p.user_id) ?? 0)?.push(p);

  const teamOf = (userId: number) => (teamsOfPerson.get(userId) ?? []).find((t) => t.department_id !== null) ?? null;
  const departmentOf = (userId: number) => department.get(departmentIdOf.get(userId) ?? 0) ?? null;
  return {
    ...data, person, department, team, teamPeople, departmentPeople, teamOf, departmentOf,
    teamsIn: (departmentId: number | null) => data.teams.filter((t) => t.department_id === departmentId),
    /** In the department but in none of its teams, and not its manager. */
    looseIn: (d: Department) => departmentPeople.get(d.id)!.filter((p) => p.user_id !== d.manager_id && !teamOf(p.user_id)),
    withoutDepartment: data.people.filter((p) => !p.is_owner && !departmentIdOf.has(p.user_id)),
    manages: (userId: number) => data.departments.filter((d) => d.manager_id === userId),
    canManage: (departmentId: number | null) => data.me.full || (departmentId !== null && data.me.managed.includes(departmentId)),
    /** "Creative · Video Editors" */
    placeOf: (userId: number) => [departmentOf(userId)?.department_name, teamOf(userId)?.team_name].filter(Boolean).join(" · ") || "No department",
  };
}

/** Calls `onChange` when somebody changes the structure, on any screen. */
export function useStructureUpdates(onChange: () => void) {
  const { socket } = useContext(SocketContext);
  useEffect(() => {
    if (!socket) return;
    socket.on("org_structure_updated", onChange);
    return () => void socket.off("org_structure_updated", onChange);
  }, [socket, onChange]);
}

/** Decides whether to offer the manage page. The server checks every change again. */
export function useStructureAccess(orgId: string) {
  const { data, reload } = useEmployeePortal<StructureAccess>(orgId, "/org-structure/access");
  useStructureUpdates(reload);
  return data;
}

export type Change = { method: "POST" | "PATCH" | "DELETE"; path: string; body?: object };

export function useOrgStructure(orgId: string) {
  const first = useEmployeePortal<StructureData>(orgId, "/org-structure");
  const { reload } = first;
  // the answer to a change is the new structure; it is shown until something newer is loaded
  const [saved, setSaved] = useState<{ data: StructureData; over: StructureData | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const data = saved && saved.over === first.data ? saved.data : first.data;
  const structure = useMemo(() => (data ? indexStructure(data) : null), [data]);
  useStructureUpdates(reload);

  const loaded = first.data;
  /** Runs changes one after the other. Rejects with the server's message; whatever was already saved stays saved. */
  const change = useCallback(async (changes: Change[]) => {
    if (working.current) throw new Error("Still saving the last change. Please wait a moment.");
    working.current = true;
    setBusy(true);
    let created: number | null = null;
    try {
      for (const { method, path, body } of changes) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/org-structure/${path}?org_id=${orgId}`, {
          method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
          body: JSON.stringify({ org_id: Number(orgId), ...body }),
        }).catch(() => { throw new Error("Could not reach the server. Check your connection and try again."); });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
        created = json.data.created_id;
        setSaved({ data: json.data, over: loaded });
      }
      clearManageTeamsPageCaches(orgId);
    } finally {
      working.current = false;
      setBusy(false);
    }
    return created;
  }, [orgId, loaded]);

  return { structure, loading: first.loading, error: first.error, reload, change, busy };
}

// ---------------------------------------------------------------- the changes themselves

export const structureChange = {
  createDepartment: (body: { name: string; info: string; manager_id: number | null; member_ids: number[] }): Change => ({ method: "POST", path: "departments", body }),
  updateDepartment: (id: number, body: { name?: string; info?: string; manager_id?: number | null }): Change => ({ method: "PATCH", path: `departments/${id}`, body }),
  deleteDepartment: (id: number): Change => ({ method: "DELETE", path: `departments/${id}` }),
  addToDepartment: (id: number, user_ids: number[]): Change => ({ method: "POST", path: `departments/${id}/members`, body: { user_ids } }),
  removeFromDepartment: (id: number, userId: number): Change => ({ method: "DELETE", path: `departments/${id}/members/${userId}` }),
  createTeam: (body: { department_id: number; name: string; info: string; lead_id: number | null; member_ids: number[] }): Change => ({ method: "POST", path: "teams", body }),
  updateTeam: (id: number, body: { name?: string; info?: string; lead_id?: number | null; department_id?: number }): Change => ({ method: "PATCH", path: `teams/${id}`, body }),
  deleteTeam: (id: number): Change => ({ method: "DELETE", path: `teams/${id}` }),
  addToTeam: (id: number, user_ids: number[]): Change => ({ method: "POST", path: `teams/${id}/members`, body: { user_ids } }),
  removeFromTeam: (id: number, userId: number): Change => ({ method: "DELETE", path: `teams/${id}/members/${userId}` }),
};

/** Department colours, the same five as on the team map. */
const TONES = [
  { solid: "bg-[#6b42e0]", soft: "bg-[#f1ecff]", line: "border-[#cdbdf6]", ink: "text-[#5a34cb]" },
  { solid: "bg-[#0b70e0]", soft: "bg-[#e6f1fe]", line: "border-[#a9cdf8]", ink: "text-[#0b57b0]" },
  { solid: "bg-[#0b9a55]", soft: "bg-[#e4f5e7]", line: "border-[#a5dab6]", ink: "text-[#0a7f45]" },
  { solid: "bg-[#e8750a]", soft: "bg-[#ffefdd]", line: "border-[#f6c794]", ink: "text-[#a84a00]" },
  { solid: "bg-[#d3245a]", soft: "bg-[#fdeaee]", line: "border-[#f1b3c5]", ink: "text-[#b80f36]" },
];
const GREY = { solid: "bg-[#5c5f82]", soft: "bg-[#f3eff5]", line: "border-[#d9d2e2]", ink: "text-[#4a4d78]" };
export const toneOf = (departmentId: number | null) => (departmentId === null ? GREY : TONES[departmentId % TONES.length]);
