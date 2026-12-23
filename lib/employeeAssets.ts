/** Data for the Assets page (server: /api/employee-assets/portal/*). Dates are "YYYY-MM-DD HH:MM:SS" in office time. */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type AssetRow = {
  id: number; employee_id: number; employee_name: string; asset_name: string; asset_summary: string | null; asset_type: string;
  serial_number: string | null; asset_condition: "new" | "good" | "fair" | null; asset_image_url: string | null;
  asset_status: "active" | "returned" | "damaged" | "lost"; is_returned: number; assigned_at: string; returned_at: string | null;
  given_by_name: string | null; given_by_image: string | null; returned_to_name: string | null;
};

type AboutAsset = { id: number; employee_id: number; employee_name: string; asset_image_url: string | null; serial_number: string | null; created_at: string };

export type HandoverStatus = "pending" | "handed_over" | "completed" | "cancelled";
export type HandoverRequest = AboutAsset & {
  asset_id: number; asset_name: string; asset_type: string;
  requested_by: number; requested_by_name: string; requested_by_image: string | null; reason: string;
  /** The colleague taking it over (none = the asset team), who keeps it when `purpose` is "transfer". */
  receiver_id: number | null; receiver_name: string | null; purpose: "return" | "transfer"; due_at: string; status: HandoverStatus;
  employee_note: string | null; handed_over_at: string | null; received_condition: "good" | "damaged" | "missing" | null; closing_note: string | null; closed_at: string | null;
};

export type TicketStatus = "open" | "in_progress" | "resolved" | "rejected" | "cancelled";
export type TicketNeed = "repair" | "replacement" | "new_asset" | "question";
export type TicketMessage = { id: number; ticket_id: number; author_id: number; author_name: string; message: string; created_at: string };
/** Requests for something new and questions are not about an asset, so its fields are empty. */
export type AssetTicket = AboutAsset & {
  asset_id: number | null; asset_name: string | null; asset_type: string | null; wanted_type: string | null; messages: TicketMessage[];
  need: TicketNeed; problem: string; urgent: number; description: string; photo_url: string | null;
  reviewer_id: number; reviewer_name: string; reviewer_role: string; status: TicketStatus;
  response_note: string | null; responded_by_name: string | null; responded_at: string | null; new_asset_name: string | null;
};

export type ExitHandover = {
  id: number; employee_id: number; employee_name: string; asset_id: number | null; asset_name: string | null; asset_type: string | null; asset_image_url: string | null;
  custom_task_name: string | null; handover_status: string; remarks: string | null; handover_date: string | null; employee_exit_process_id: number | null;
};

export type AssetReviewer = { reviewer_id: number; reviewer_name: string; reviewer_image: string | null; role: string };

export type AssetsOverview = {
  me: number; assets: AssetRow[]; requests: HandoverRequest[]; /** handovers this person takes over */ receiving: HandoverRequest[]; tickets: AssetTicket[]; reviewers: AssetReviewer[];
  /** Only for HR, admins, team leads and people who have something to handle. */
  manage: { can_request: boolean; assets: AssetRow[]; tickets: AssetTicket[]; requests: HandoverRequest[]; exits: ExitHandover[] } | null;
};

export const PROBLEMS = [
  { id: "not_working", label: "Not working" }, { id: "damaged", label: "Damaged" }, { id: "slow", label: "Slow" }, { id: "battery", label: "Battery" },
  { id: "missing_part", label: "Part missing" }, { id: "lost", label: "Lost" }, { id: "other", label: "Other" },
] as const;
export const problemLabel = (id: string) => PROBLEMS.find((p) => p.id === id)?.label ?? id;

export const isOpenRequest = (r: { status: HandoverStatus }) => r.status === "pending" || r.status === "handed_over";
export const isOpenTicket = (t: { status: TicketStatus }) => t.status === "open" || t.status === "in_progress";

/** Send a change; FormData is used when a photo goes along. A path with a leading slash is any /api path. */
export async function sendAssets(orgId: string, method: "POST" | "PATCH", path: string, body: FormData | object): Promise<void> {
  const form = body instanceof FormData;
  const res = await fetch(`${API_URL}/api/${path.startsWith("/") ? path.slice(1) : `employee-assets/portal/${path}`}?org_id=${orgId}`, {
    method,
    headers: { ...(form ? {} : { "Content-Type": "application/json" }), Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
    body: form ? body : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
}
