/** Data layer for an employee editing their own profile (server: /api/my-profile). */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type AddressKind = "current_address" | "permanent_address";
export type EditableField = "email" | "phone" | "password" | AddressKind;
export type Address = Record<"house_number" | "street" | "village_name" | "city" | "district" | "state" | "country" | "zip_code", string | null>;

export type MyProfile = {
  email: string; email_is_real: boolean; phone: string | null;
  current_address: Address | null; permanent_address: Address | null;
  email_code: { available: boolean; sent_to: string | null; reason: string | null };
  changes: { id: number; field: EditableField | "photo"; confirmed_by: "password" | "code" | null; changed_at: string }[];
  informed: { user_id: number; user_name: string; is_manager: boolean }[];
};

async function request<T>(orgId: string, path: string, method: string, body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`${API_URL}/api/my-profile${path}?org_id=${orgId}`, {
    method,
    headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, ...(form ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : JSON.stringify(body ?? {}),
  }).catch(() => { throw new Error("Could not reach the server. Check your connection and try again."); });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
}

export const updateMyDetail = (orgId: string, field: EditableField, value: unknown, confirm: { password: string } | { code: string }) =>
  request<MyProfile>(orgId, "", "PATCH", { field, value, ...confirm });

export const sendProfileCode = (orgId: string) => request<{ sent_to: string; minutes: number; wait_seconds: number }>(orgId, "/code", "POST");

/** Crops to a square and shrinks it first, so large phone photos upload quickly and lose their location data. */
export async function uploadMyPhoto(orgId: string, file: File) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error("This file could not be opened. Choose a JPG, PNG or WebP photo."); });
  const side = Math.min(picture.width, picture.height);
  const size = Math.min(640, side);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot prepare the photo.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, size, size);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
  if (!blob) throw new Error("This photo could not be prepared. Try another one.");
  const form = new FormData();
  form.append("file", blob, "photo.jpg");
  return request<{ user_image: string }>(orgId, "/photo", "POST", form);
}

export const addressLine = (a: Address | null) =>
  a ? [a.house_number, a.street, a.village_name, a.city, a.district !== a.city ? a.district : null, a.state, a.zip_code].filter(Boolean).join(", ") : null;
