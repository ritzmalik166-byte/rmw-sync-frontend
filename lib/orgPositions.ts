"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { clearManageOrgRolesCache, clearManageOrgUsersCache } from "@/lib/employeeManagementCache";
import { useEmployeePortal } from "@/lib/employeePortal";
import { useStructureUpdates } from "@/lib/orgStructure";
import type { MapPerson } from "@/lib/teamMap";

/** Roles and designations (/api/org-positions). The rules live on the server: server/services/org/positions.js. */
export type Kind = "role" | "designation";
export type PositionPerson = MapPerson & { emp_code: string | null; role_id: number | null; designation_id: number | null };
/** `hidden_holders`: inactive people, who are not listed but hold it too. */
export type Item = { id: number; name: string; hidden_holders?: number };
export type RoleItem = Item & {
  /** Checked by name in the code: cannot be renamed or deleted. */
  built_in: boolean;
  opens_dashboard: boolean;
  /** Whether the signed-in person may give it to someone. */
  can_give: boolean;
};
type Data = {
  me: { user_id: number; name: string; full: boolean; read: boolean; create: boolean; update: boolean; delete: boolean };
  people: PositionPerson[]; roles: RoleItem[]; designations: Item[];
};
export type Positions = ReturnType<typeof indexPositions>;

/** "hr" to "HR", "team lead" to "Team Lead". Designations are shown as typed. */
export const roleLabel = (name: string | null | undefined) => {
  const r = (name ?? "").trim().toLowerCase();
  return !r ? "No role" : r === "hr" ? "HR" : r.replace(/_/g, " ").replace(/(^|\s)\S/g, (c) => c.toUpperCase());
};

function indexPositions(data: Data) {
  const role = new Map(data.roles.map((r) => [r.id, r])), designation = new Map(data.designations.map((d) => [d.id, d]));
  const holders = (kind: Kind, id: number) => data.people.filter((p) => (kind === "role" ? p.role_id : p.designation_id) === id);
  return {
    ...data, role, designation, holders,
    /** Why this person's role cannot be changed, or null. */
    roleLock: (p: PositionPerson) => {
      const now = role.get(p.role_id ?? 0)?.name;
      if (p.is_owner || now === "admin") return "The admin's role cannot be changed.";
      if (p.user_id === data.me.user_id) return "You cannot change your own role. Ask another admin or HR.";
      return now === "hr" && !data.me.full ? "Only an admin or HR can change someone in HR." : null;
    },
  };
}

export type PositionChange = { method: "POST" | "PATCH" | "DELETE"; path: string; body?: object };

export function usePositions(orgId: string) {
  const first = useEmployeePortal<Data>(orgId, "/org-positions");
  const { reload, data: loaded } = first;
  // the answer to a change is the new lists; they are shown until something newer is loaded
  const [saved, setSaved] = useState<{ data: Data; over: Data | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const data = saved && saved.over === loaded ? saved.data : loaded;
  const positions = useMemo(() => (data ? indexPositions(data) : null), [data]);
  useStructureUpdates(reload);

  /** Runs changes one after the other. Rejects with the server's message; whatever was already saved stays saved. */
  const change = useCallback(async (changes: PositionChange[]) => {
    if (working.current) throw new Error("Still saving the last change. Please wait a moment.");
    working.current = true;
    setBusy(true);
    try {
      for (const { method, path, body } of changes) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/org-positions/${path}?org_id=${orgId}`, {
          method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
          body: JSON.stringify({ org_id: Number(orgId), ...body }),
        }).catch(() => { throw new Error("Could not reach the server. Check your connection and try again."); });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
        setSaved({ data: json.data, over: loaded });
      }
    } finally {
      // the employee list and the role pickers keep their own copies
      clearManageOrgUsersCache(orgId);
      clearManageOrgRolesCache(orgId);
      working.current = false;
      setBusy(false);
    }
  }, [orgId, loaded]);

  return { positions, loading: first.loading, error: first.error, reload, change, busy };
}
