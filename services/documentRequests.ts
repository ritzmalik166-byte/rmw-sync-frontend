import { useEffect } from "react";
import { useEmployeePortal } from "@/lib/employeePortal";

/** Documents that management asks an employee to upload before a last date (server: /api/document-requests). */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type DocumentType = { id: string; label: string; files: { field: string; label: string }[]; number?: { label: string; hint: string } | null };
export type RequestItem = {
  id: number; doc_type: string; label: string; status: "waiting" | "uploaded" | "sent_back";
  document_number: string | null; name_on_document: string | null; details: string | null; /** Why it was sent back. */ reason: string | null;
  uploaded_at: string | null; late: boolean; fields: DocumentType["files"]; number: DocumentType["number"];
  files: { field: string; label: string; url: string; name: string | null }[];
};
export type DocumentRequest = {
  id: number; user_id: number; user_name: string; user_image: string | null; user_phone: string | null; emp_code: string | null; is_active: number | null;
  note: string | null; due_at: string; status: "open" | "done" | "cancelled"; requested_by_name: string | null; created_at: string; done_at: string | null; items: RequestItem[];
};
type List = { now: string; requests: DocumentRequest[] };

/** `mine`: what the signed-in person has to upload. `all`: everybody's, for management. Reads again every minute. */
export function useDocumentRequests(orgId: string, which: "mine" | "all") {
  const q = useEmployeePortal<List>(orgId, which === "mine" ? "/document-requests/mine" : "/document-requests");
  const { reload } = q;
  useEffect(() => {
    const t = window.setInterval(reload, 60_000);
    return () => window.clearInterval(t);
  }, [reload]);
  return q;
}

async function send<T>(orgId: string | number, path: string, method: "GET" | "POST" | "PATCH", body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`${API_URL}/api/document-requests${path}?org_id=${orgId}`, {
    method, headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, ...(form ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new Error("Could not reach the server. Check your connection and try again."); });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}
type Id = string | number;
export const fetchDocumentTypes = (orgId: Id) => send<DocumentType[]>(orgId, "/types", "GET");
export const askForDocuments = (orgId: Id, body: { user_ids: number[]; documents: string[]; other_label?: string; due_at: string; note?: string; skip_existing: boolean }) => send<{ created: number; skipped: string[] }>(orgId, "", "POST", body);
export const changeLastDate = (orgId: Id, id: number, due_at: string) => send(orgId, `/${id}`, "PATCH", { due_at });
export const cancelRequest = (orgId: Id, id: number) => send(orgId, `/${id}/cancel`, "POST", {});
export const askAgain = (orgId: Id, itemId: number, body: { reason: string; due_at?: string }) => send(orgId, `/items/${itemId}/send-back`, "POST", body);
export const uploadRequested = (orgId: Id, itemId: number, form: FormData) => send<{ left: number }>(orgId, `/items/${itemId}/upload`, "POST", form);

export const msLeft = (r: Pick<DocumentRequest, "due_at">, now: number) => new Date(r.due_at).getTime() - now;
export const isLate = (r: Pick<DocumentRequest, "due_at" | "status">, now: number) => r.status === "open" && msLeft(r, now) <= 0;
/** "2 days 03:09:41" */
export function countdown(ms: number) {
  const s = Math.floor(Math.abs(ms) / 1000), two = (n: number) => String(n).padStart(2, "0"), days = Math.floor(s / 86_400);
  return `${days ? `${days} ${days === 1 ? "day" : "days"} ` : ""}${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
export const showWhen = (v: string) => new Date(v).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
