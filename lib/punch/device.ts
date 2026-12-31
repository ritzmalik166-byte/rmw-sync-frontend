"use client";

import { startAuthentication, startRegistration, type AuthenticationResponseJSON, type RegistrationResponseJSON } from "@simplewebauthn/browser";
import { punchApi, type MyPunch, type PunchDone, type PunchMethod, type Question } from "@/services/punch";

/**
 * This browser as a registered punch device. Its private key is made here and marked "not extractable": no script can read it, so it cannot be copied
 * to another computer. Everything that is sent is signed with it. The same text is built in server/services/punch/punch.js (textToSign).
 */
export type Position = { lat: string; lng: string; accuracy: string };

export const punchSupported = () => typeof window !== "undefined" && window.isSecureContext && Boolean(window.crypto?.subtle && window.indexedDB && navigator.geolocation);
const b64 = (b: ArrayBuffer) => { let s = ""; for (const n of new Uint8Array(b)) s += String.fromCharCode(n); return btoa(s); };
const b64url = (b: ArrayBuffer) => b64(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, "0")).join("");
const bytes = (s: string) => new TextEncoder().encode(s);
const sha = (b: BufferSource) => crypto.subtle.digest("SHA-256", b);

// ---------------------------------------------------------------- the key

function store<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((done, stop) => {
    const open = indexedDB.open("hrms-punch", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("keys");
    open.onerror = () => stop(new Error("This browser does not allow saving. Private windows cannot be used to punch."));
    open.onsuccess = () => {
      const tx = open.result.transaction("keys", mode), ask = work(tx.objectStore("keys"));
      tx.oncomplete = () => { open.result.close(); done(ask.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); stop(new Error("This browser could not save its key.")); };
    };
  });
}
/** One key per browser, on purpose: when a second person signs in here, the server sees the same device and refuses it. */
const readKey = (orgId: string) => store<CryptoKeyPair | undefined>("readonly", (s) => s.get(`device-${orgId}`));
async function makeKey(orgId: string) {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  await store("readwrite", (s) => s.put(pair, `device-${orgId}`));
  void navigator.storage?.persist?.().catch(() => false); // asks the browser not to clean it up
  return pair;
}
const publicKey = (pair: CryptoKeyPair) => crypto.subtle.exportKey("spki", pair.publicKey);
const sign = async (pair: CryptoKeyPair, text: string) => b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, bytes(text)));

const textToSign = (q: Question, p: Partial<Position>, extra = "") =>
  ["hrms-punch-1", q.purpose, q.id, q.nonce, q.action ?? "", q.method ?? "", p.lat ?? "", p.lng ?? "", p.accuracy ?? "", "0", extra].join("\n");
async function framesHash(frames: Blob[]) {
  let all = "";
  for (const f of frames) all += hex(await sha(await f.arrayBuffer()));
  return hex(await sha(bytes(all)));
}

// ---------------------------------------------------------------- where am I

const GEO_ERROR: Record<number, string> = { 1: "Allow location for this website in your browser, then try again.", 2: "Your location could not be found. Turn on location and Wi-Fi.", 3: "Finding your location took too long. Please try again." };
/** Waits a few seconds for a sharp position: the first answer of a phone is often far off. */
export function findPosition(): Promise<Position> {
  return new Promise((done, stop) => {
    let best: GeolocationPosition | null = null;
    const finish = (error?: GeolocationPositionError) => {
      navigator.geolocation.clearWatch(watch); window.clearTimeout(timer);
      if (best) done({ lat: best.coords.latitude.toFixed(6), lng: best.coords.longitude.toFixed(6), accuracy: String(Math.ceil(best.coords.accuracy)) });
      else stop(new Error(GEO_ERROR[error?.code ?? 3]));
    };
    const timer = window.setTimeout(finish, 12_000);
    const watch = navigator.geolocation.watchPosition((p) => { if (!best || p.coords.accuracy < best.coords.accuracy) best = p; if (p.coords.accuracy <= 25) finish(); }, (e) => { if (e.code === 1 || !best) finish(e); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 });
  });
}

// ---------------------------------------------------------------- calls

export async function loadMine(orgId: string): Promise<MyPunch> {
  const pair = punchSupported() ? await readKey(orgId).catch(() => undefined) : undefined;
  return punchApi<MyPunch>(orgId, "/me", { query: pair ? { device: hex(await sha(await publicKey(pair))) } : {} });
}
export const ask = (orgId: string, purpose: Question["purpose"], method?: PunchMethod) => punchApi<Question>(orgId, "/question", { method: "POST", body: { purpose, method } });

/** "Chrome on Windows", so HR knows what they approve. */
function browserName() {
  const u = navigator.userAgent;
  const app = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "Browser";
  const os = /Windows/.test(u) ? "Windows" : /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Mac OS/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "computer";
  return `${app} on ${os}`;
}
export async function registerBrowser(orgId: string): Promise<MyPunch> {
  const pair = (await readKey(orgId)) ?? (await makeKey(orgId)), key = b64(await publicKey(pair)), q = await ask(orgId, "device");
  return punchApi<MyPunch>(orgId, "/device", { method: "POST", body: { question_id: q.id, device_key: key, name: browserName(), os: "web", signature: await sign(pair, textToSign(q, {}, key)) } });
}
async function mustHaveKey(orgId: string) {
  const pair = await readKey(orgId);
  if (!pair) throw new Error("This browser is not registered any more. Register it again.");
  return pair;
}

const fingerError = (e: unknown) => ((e as Error)?.name === "NotAllowedError" ? new Error("The fingerprint was cancelled or not recognised. Please try again.") : (e as Error)?.name === "InvalidStateError" ? new Error("A fingerprint is already set up on this device.") : e);
export async function setUpFingerprint(orgId: string, deviceId: number, person: { id: string; name: string }): Promise<MyPunch> {
  const pair = await mustHaveKey(orgId), q = await ask(orgId, "finger"), text = textToSign(q, {});
  let passkey: RegistrationResponseJSON;
  try {
    passkey = await startRegistration({ optionsJSON: {
      challenge: b64url(await sha(bytes(text))), rp: { name: "HR portal", id: window.location.hostname }, user: { id: b64url(bytes(`punch-${orgId}-${person.id}`).buffer as ArrayBuffer), name: person.name, displayName: person.name },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], attestation: "none", timeout: 60_000,
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
    } });
  } catch (e) { throw fingerError(e); }
  return punchApi<MyPunch>(orgId, "/fingerprint", { method: "POST", body: { question_id: q.id, device_id: deviceId, signature: await sign(pair, text), passkey } });
}

const formOf = (values: Record<string, string>, frames: Blob[]) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.append(k, v);
  frames.forEach((b, i) => f.append("frames", b, `${i}.jpg`));
  return f;
};
export async function setUpFace(orgId: string, deviceId: number, q: Question, frames: Blob[]): Promise<MyPunch> {
  const pair = await mustHaveKey(orgId);
  return punchApi<MyPunch>(orgId, "/face", { method: "POST", body: formOf({ question_id: q.id, device_id: String(deviceId), consent: "1", signature: await sign(pair, textToSign(q, {}, await framesHash(frames))) }, frames) });
}

/** `q` and `frames` only for a face: the poses come with the question. */
export async function punchNow(orgId: string, device: { id: number; passkey: string | null }, method: PunchMethod, position: Position, face?: { q: Question; frames: Blob[] }): Promise<PunchDone> {
  const pair = await mustHaveKey(orgId), q = face?.q ?? (await ask(orgId, "punch", method)), frames = face?.frames ?? [];
  const text = textToSign(q, position, face ? await framesHash(frames) : ""), values = { question_id: q.id, device_id: String(device.id), ...position, mocked: "0" };
  let passkey: AuthenticationResponseJSON | undefined;
  if (method === "fingerprint") {
    try {
      passkey = await startAuthentication({ optionsJSON: { challenge: b64url(await sha(bytes(text))), rpId: window.location.hostname, userVerification: "required", timeout: 60_000, allowCredentials: [{ type: "public-key", id: device.passkey ?? "", transports: ["internal"] }] } });
    } catch (e) { throw fingerError(e); }
  }
  const signature = await sign(pair, text);
  return punchApi<PunchDone>(orgId, "/", { method: "POST", body: face ? formOf({ ...values, signature }, frames) : { ...values, signature, passkey } });
}
