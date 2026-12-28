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

/** Sends a finished photo. `onProgress` gets the part that was really sent, from 0 to 1; the server then still needs a moment to store it. */
export function uploadMyPhoto(orgId: string, photo: Blob, onProgress: (sent: number) => void) {
  const form = new FormData();
  form.append("file", photo, "photo.jpg");
  // fetch cannot tell how much of an upload was sent
  return new Promise<{ user_image: string }>((done, fail) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/my-profile/photo?org_id=${orgId}`);
    xhr.setRequestHeader("Authorization", `Bearer ${localStorage.getItem("token") ?? ""}`);
    xhr.timeout = 90_000;
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onload = () => {
      let json: { message?: string; data?: { user_image: string } } = {};
      try { json = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status >= 200 && xhr.status < 300 && json.data) done(json.data);
      else fail(new Error(json.message || `The photo could not be uploaded (${xhr.status}).`));
    };
    xhr.onerror = () => fail(new Error("Could not reach the server. Check your connection and try again."));
    xhr.ontimeout = () => fail(new Error("The upload took too long. Check your connection and try again."));
    xhr.send(form);
  });
}

export const addressLine = (a: Address | null) =>
  a ? [a.house_number, a.street, a.village_name, a.city, a.district !== a.city ? a.district : null, a.state, a.zip_code].filter(Boolean).join(", ") : null;
