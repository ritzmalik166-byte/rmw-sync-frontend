"use client";

/** Punching in and out from the app or the website (/api/punch). Every rule is checked on the server: server/services/punch. */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type PunchMethod = "button" | "fingerprint" | "face";
export type Pose = "straight" | "left" | "right" | "closer";
export type PunchDevice = { id: number; name: string | null; status: "pending" | "approved"; fingerprint: boolean; passkey: string | null };
export type MyPunch = {
  now: string; day: { check_in: string | null; check_out: string | null }; next: "in" | "out"; on_office_network: boolean;
  places: { id: number; name: string; radius_m: number; methods: PunchMethod[]; needs_network: boolean }[];
  methods: PunchMethod[]; device: PunchDevice | null; other_device: PunchDevice | null; face: { approved: boolean; pending: boolean };
};
export type Question = { id: string; nonce: string; purpose: "punch" | "device" | "finger" | "face"; action: "in" | "out" | null; method: PunchMethod | null; poses: Pose[] | null };
export type PunchDone = { action: "in" | "out"; at: string; place: string; method: PunchMethod };

export type Place = { id: number; name: string; lat: number; lng: number; radius_m: number; methods: PunchMethod[]; network: "always" | "web_only"; everyone: boolean; is_active: boolean; user_ids: number[] };
export type PunchPerson = { user_id: number; name: string; image: string | null; emp_code: string | null };
export type ManagedDevice = { id: number; user_id: number; platform: "app" | "web"; os: string | null; name: string | null; fingerprint: boolean; status: "pending" | "approved"; office: boolean; ip: string | null; created_at: string; last_used_at: string | null };
export type ManagedFace = { id: number; user_id: number; status: "pending" | "approved"; created_at: string; /** Another person with the same face. */ looks_like: string | null };
export type PunchOverview = {
  is_owner: boolean; me: number; can: { edit: boolean; remove: boolean }; radius: { min: number; max: number }; places: Place[]; people: PunchPerson[]; networks: { id: number; ip_address: string; label: string | null }[];
  my_network: { ip: string; known: boolean; /** Testing on a developer's computer. */ local: boolean }; devices: ManagedDevice[]; faces: ManagedFace[];
};
type Entry = { id: number; user_id: number; name: string; image: string | null; at: string; platform: "app" | "web"; lat: number | null; lng: number | null };
export type PunchLog = {
  date: string; punches: (Entry & { action: "in" | "out"; method: PunchMethod; place: string; distance_m: number; accuracy_m: number; app_checked: boolean })[];
  refusals: (Entry & { purpose: string; message: string })[];
};

export async function punchApi<T>(orgId: string, path: string, { method = "GET", body, query = {} }: { method?: string; body?: object | FormData; query?: Record<string, string> } = {}): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("You are not signed in.");
  const form = body instanceof FormData;
  const res = await fetch(`${API_URL}/api/punch${path}?${new URLSearchParams({ org_id: orgId, ...query })}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body && !form ? { "Content-Type": "application/json" } : {}) }, body: form ? body : body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json?.message || `Request failed (${res.status})`), { status: res.status });
  return json.data as T;
}
