"use client";

import { useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import type { MapPerson } from "@/lib/teamMap";

/** Meetings (/api/meetings). Who may do what is decided on the server: server/services/meetings. */
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type MeetingStatus = "scheduled" | "live" | "ended" | "cancelled";
export type Meeting = {
  id: number; code: string; title: string; agenda: string | null; starts_at: string; duration_min: number; status: MeetingStatus;
  owner_id: number; owner_name: string; owner_image: string | null; is_owner: boolean; member_count: number; /** Only for the owner. */ password?: string;
};
export type EmailState = "waiting" | "sent" | "no_address" | "off" | "failed";
export type MeetingDetail = Meeting & { members: { user_id: number; user_name: string; user_image: string | null; joined_at: string | null; blocked: number; email: EmailState | null }[] };
export type MeetingList = { now: string; can_create: boolean; early_min: number; meetings: Meeting[] };
export type MeetingNotice = {
  id: number; kind: "invite" | "updated" | "cancelled" | "removed" | "reminder"; minutes: number | null; title: string; starts_at: string; created_at: string; is_read: boolean;
  code: string; status: MeetingStatus; duration_min: number; owner_name: string; /** Both null once it is cancelled or they are not invited any more. */ password: string | null; link: string | null;
};
export type MeetingInput = { title: string; agenda: string; starts_at: string; duration_min: number; password: string; member_ids: number[] };

export type RoomInfo = { code: string; title: string; agenda: string | null; starts_at: string; duration_min: number; status: MeetingStatus; owner_id: number; owner_name: string; is_owner: boolean };
export type Permission = "no" | "asked" | "yes";
export type Member = {
  user_id: number; name: string; image: string | null; designation: string | null; department: string | null; is_owner: boolean; in_room: boolean; blocked: boolean;
  mic_locked: boolean; cam_locked: boolean; screen: Permission; files: Permission; hand_at: string | null; joined_at: string | null;
};
export type RoomMessage = { id: number; user_id: number; name: string; image: string | null; content: string; file_url: string | null; file_name: string | null; file_type: string | null; file_size: number | null; created_at: string };
export type RoomState = { meeting: RoomInfo; me: number; members: Member[]; messages: RoomMessage[] };
export type JoinAnswer = RoomState & { url: string; token: string };
export type OwnerAction = "mute" | "cam_off" | "mic_lock" | "mic_unlock" | "cam_lock" | "cam_unlock" | "screen_allow" | "screen_stop" | "files_allow" | "files_stop" | "lower_hand" | "remove" | "block" | "unblock";

/** `status`: the answer of the server; undefined when it could not be reached. */
export class MeetingError extends Error { constructor(message: string, readonly status?: number) { super(message); } }
/** One request to the meetings API; rejects with a message that can be shown. */
export async function meetingRequest<T>(orgId: string, path = "", { method, body }: { method?: "GET" | "POST" | "PATCH"; body?: object | FormData } = {}): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`${API}/api/meetings${path}?org_id=${encodeURIComponent(orgId)}`, {
    method: method ?? (body ? "POST" : "GET"), body: form ? body : body ? JSON.stringify(body) : undefined,
    headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, ...(form ? {} : { "Content-Type": "application/json" }) },
  }).catch(() => { throw new MeetingError("Could not reach the server. Check your connection and try again."); });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new MeetingError(json?.message || `Request failed (${res.status})`, res.status);
  return json.data as T;
}

// ---------------------------------------------------------------- the list, shared by the counter, the alerts and the page

type Shared = { data: MeetingList | null; error: string | null; /** Server time minus the time of this computer. */ drift: number };
const EMPTY: Shared = { data: null, error: null, drift: 0 };
const stores = new Map<string, { value: Shared; listeners: Set<() => void>; users: number; timer?: ReturnType<typeof setInterval>; busy?: Promise<void> }>();
const storeOf = (orgId: string) => { let s = stores.get(orgId); if (!s) stores.set(orgId, (s = { value: EMPTY, listeners: new Set(), users: 0 })); return s; };

function load(orgId: string) {
  const s = storeOf(orgId);
  s.busy ??= meetingRequest<MeetingList>(orgId)
    .then((data) => { s.value = { data, error: null, drift: new Date(data.now).getTime() - Date.now() }; }, (e: Error) => { s.value = { ...s.value, error: e.message }; })
    .finally(() => { s.busy = undefined; s.listeners.forEach((l) => l()); });
  return s.busy;
}

/** My meetings: loaded once for the whole page, again every minute and whenever something changes. */
export function useMeetings(orgId: string) {
  const subscribe = useCallback((changed: () => void) => {
    const s = storeOf(orgId);
    s.listeners.add(changed);
    if (orgId && s.users++ === 0) { void load(orgId); s.timer = setInterval(() => void load(orgId), 60_000); }
    return () => { s.listeners.delete(changed); if (orgId && --s.users === 0) clearInterval(s.timer); };
  }, [orgId]);
  const value = useSyncExternalStore(subscribe, () => storeOf(orgId).value, () => EMPTY);
  const { socket } = useContext(SocketContext);
  const reload = useCallback(() => load(orgId), [orgId]);
  useEffect(() => {
    if (!socket || !orgId) return;
    socket.on("meetings_updated", reload);
    return () => void socket.off("meetings_updated", reload);
  }, [socket, orgId, reload]);
  return { ...value, reload };
}

/** The time, every second, in step with the server. */
export function useNow(drift = 0) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return now + drift;
}

// ---------------------------------------------------------------- times and links

export const startOf = (m: { starts_at: string }) => new Date(m.starts_at).getTime();
export const endOf = (m: { starts_at: string; duration_min: number }) => startOf(m) + m.duration_min * 60_000;
export const isOpen = (m: { status: MeetingStatus }) => m.status === "scheduled" || m.status === "live";
/** The one to show in the counter: a running one first, then the next. One that nobody started disappears when its time is over. */
export const nextMeeting = (list: Meeting[], now: number) => list.filter((m) => isOpen(m) && (m.status === "live" || endOf(m) > now)).sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || startOf(a) - startOf(b))[0] ?? null;
export const canEnter = (m: { status: MeetingStatus; starts_at: string; is_owner: boolean }, now: number, early = 10) => isOpen(m) && (m.is_owner || m.status === "live" || now >= startOf(m) - early * 60_000);
export const fmtWhen = (v: string) => new Date(v).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const fmtClock = (v: string) => new Date(v).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
/** 26:03:09 or 03:09 */
export function fmtLeft(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)), two = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}
export const meetingPath = (orgId: string, code: string) => `/meeting?org=${encodeURIComponent(orgId)}&code=${encodeURIComponent(code)}`;
export const meetingUrl = (orgId: string, code: string) => `${window.location.origin}${meetingPath(orgId, code)}`;
/** The code from a pasted link, or from the code itself. */
export function codeFrom(text: string) {
  const t = text.trim();
  try { const c = new URL(t).searchParams.get("code"); if (c) return c.toLowerCase(); } catch { /* not a link */ }
  return /^[a-z0-9]{12}$/i.test(t) ? t.toLowerCase() : null;
}
export type MeetingPerson = MapPerson;
