/** Data for the Asset Management page (server: /api/asset-management/*). */
import type { AssetTicket, ExitHandover, HandoverRequest } from "./employeeAssets";

export type ItemStatus = "available" | "assigned" | "repair" | "lost" | "retired";
export type CompanyAsset = {
  id: number; asset_kind: "hardware" | "software"; asset_type: string; asset_name: string; serial_number: string | null; asset_condition: "new" | "good" | "fair" | null;
  asset_image_url: string | null; notes: string | null; purchased_on: string | null; expires_on: string | null; created_at: string;
  /** Who has it now. `assignment_id` is the employee_assets row a handover is about. */
  assignment_id: number | null; holder_id: number | null; holder_name: string | null; holder_image: string | null; assigned_at: string | null; last_holder_name: string | null;
  status: ItemStatus;
};
export type AssetPerson = { id: number; name: string; image: string | null; code: string | null; role: string | null; held: number };
export type ManagementOverview = { me: number; items: CompanyAsset[]; people: AssetPerson[]; tickets: AssetTicket[]; requests: HandoverRequest[]; exits: ExitHandover[] };

/** Today as YYYY-MM-DD in the viewer's own time zone. */
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** Licence or warranty state: past its date, or within 30 days of it. */
export function expiryOf(date: string | null): "expired" | "soon" | null {
  if (!date) return null;
  const today = localToday();
  if (date < today) return "expired";
  return (Date.parse(date) - Date.parse(today)) / 86400000 <= 30 ? "soon" : null;
}
