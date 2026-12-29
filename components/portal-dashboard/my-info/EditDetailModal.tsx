"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaEnvelope, FaEye, FaEyeSlash, FaHouse, FaKey, FaLocationDot, FaMobileScreenButton, FaPaperPlane, FaShieldHalved, FaXmark } from "react-icons/fa6";
import { type Address, type EditableField, type MyProfile, sendProfileCode, updateMyDetail } from "@/lib/myProfile";

const META: Record<EditableField, { name: string; note: string; icon: ReactNode }> = {
  email: { name: "Email address", note: "You also sign in with this email", icon: <FaEnvelope /> },
  phone: { name: "Phone number", note: "10-digit mobile number", icon: <FaMobileScreenButton /> },
  password: { name: "Password", note: "At least 8 characters, with a letter and a number", icon: <FaKey /> },
  current_address: { name: "Current address", note: "Where you live now", icon: <FaLocationDot /> },
  permanent_address: { name: "Permanent address", note: "Your home address", icon: <FaHouse /> },
};
const ADDRESS_INPUTS: { key: keyof Address; label: string; wide?: boolean; auto: string }[] = [
  { key: "house_number", label: "House / flat no.", auto: "address-line1" },
  { key: "village_name", label: "Village (if any)", auto: "off" },
  { key: "street", label: "Street / area", wide: true, auto: "address-line2" },
  { key: "city", label: "City", auto: "address-level2" },
  { key: "district", label: "District", auto: "off" },
  { key: "state", label: "State", auto: "address-level1" },
  { key: "zip_code", label: "PIN code", auto: "postal-code" },
];
const EMPTY: Address = { house_number: "", street: "", village_name: "", city: "", district: "", state: "", country: "", zip_code: "" };
const field = "h-10 w-full rounded-xl border border-hr-field bg-white px-3 text-[16px] text-hr-ink outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 sm:text-[13px]";
const label = "mb-1.5 block text-[12px] font-semibold text-hr-ink";

function PasswordInput({ id, value, onChange, auto }: { id: string; value: string; onChange: (v: string) => void; auto: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} className={`${field} pr-12`} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-hr-primary">{show ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}</button>
    </div>
  );
}

/** Change one detail. Saving always needs the current password, or a code emailed to the address on file. */
export default function EditDetailModal({ orgId, name, edit, profile, onClose, onSaved }: {
  orgId: string; name: string; edit: EditableField; profile: MyProfile; onClose: () => void; onSaved: () => void;
}) {
  const meta = META[edit];
  const isAddress = edit === "current_address" || edit === "permanent_address";
  const [text, setText] = useState(edit === "phone" ? profile.phone ?? "" : edit === "email" && profile.email_is_real ? profile.email : "");
  const [repeat, setRepeat] = useState("");
  const [address, setAddress] = useState<Address>(() => ({ ...EMPTY, ...(isAddress ? profile[edit] : null) }));
  const [by, setBy] = useState<"password" | "code">("password");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState<"send" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const mail = profile.email_code;
  const other = edit === "current_address" ? profile.permanent_address : edit === "permanent_address" ? profile.current_address : null;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const form = formRef.current;
    form?.querySelector<HTMLElement>("input:not([hidden])")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !form) return;
      const stops = [...form.querySelectorAll<HTMLElement>("button:not(:disabled), input:not([hidden])")];
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode() {
    setError(null);
    setBusy("send");
    try {
      const sent = await sendProfileCode(orgId);
      setSentTo(sent.sent_to);
      setWait(sent.wait_seconds);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code could not be sent.");
    } finally {
      setBusy(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isAddress && !text.trim()) return setError(`Enter the new ${meta.name.toLowerCase()}.`);
    if (edit === "password" && text !== repeat) return setError("The two new passwords do not match.");
    if (by === "password" && !password) return setError("Enter your current password to confirm.");
    if (by === "code" && !/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from the email.");
    setBusy("save");
    try {
      await updateMyDetail(orgId, edit, isAddress ? address : text, by === "password" ? { password } : { code });
      setDone(true);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this change.");
    } finally {
      setBusy(null);
    }
  }

  const informed = profile.informed.map((p) => p.user_name).join(" and ");
  return createPortal(
    <div className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-hr-nav/55 [font-family:var(--font-inter),system-ui,sans-serif] sm:items-center sm:p-4"
      role="dialog" aria-modal="true" aria-labelledby="edit-detail-title" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><BackCloses onClose={() => onClose()} />
      <form ref={formRef} onSubmit={save} noValidate className="hrms-popup success-banner-enter flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col text-hr-ink max-sm:max-w-none max-sm:rounded-b-none!">
        <header className="border-b border-hr-line bg-white text-hr-ink relative flex shrink-0 items-center justify-between px-5 py-4 max-sm:pt-6 max-sm:before:absolute max-sm:before:left-1/2 max-sm:before:top-2.5 max-sm:before:h-1 max-sm:before:w-10 max-sm:before:-translate-x-1/2 max-sm:before:rounded-full max-sm:before:bg-hr-line">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft text-lg text-hr-primary" aria-hidden>{meta.icon}</span>
            <div className="min-w-0">
              <h2 id="edit-detail-title" className="text-[15px] font-semibold">{meta.name}</h2>
              <p className="text-[12px] leading-[18px] text-hr-muted">{meta.note}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-hr-muted transition hover:bg-hr-fill" aria-label="Close"><FaXmark aria-hidden /></button>
        </header>
        {done ? (
          <div className="flex flex-col items-center px-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-8 text-center" role="status">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-hr-success text-xl text-white" aria-hidden><FaCheck /></span>
            <p className="mt-3 text-[15px] font-semibold">{meta.name} updated</p>
            <p className="mt-0.5 text-[12.5px] leading-5 text-hr-muted">
              {edit === "email" ? "Use the new email the next time you sign in. " : edit === "password" ? "Use the new password the next time you sign in. " : ""}
              {informed ? `${informed} can see this change.` : ""}
            </p>
            <button type="button" onClick={onClose} className="mt-5 h-10 w-full max-w-[220px] rounded-xl bg-hr-primary text-[13px] font-semibold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-5">
              {/* lets password managers file the new password under the right account */}
              <input type="text" name="username" autoComplete="username" value={profile.email} readOnly hidden />
              {isAddress ? (
                <>
                  {other ? (
                    <button type="button" onClick={() => setAddress({ ...EMPTY, ...other })} className="inline-flex h-9 items-center gap-2 rounded-xl bg-hr-half-soft px-3 text-[12px] font-semibold text-hr-primary transition hover:bg-hr-half-soft">
                      {edit === "current_address" ? <FaHouse aria-hidden /> : <FaLocationDot aria-hidden />} Copy my {edit === "current_address" ? "permanent" : "current"} address
                    </button>
                  ) : null}
                  <div className="grid grid-cols-2 gap-3">
                    {ADDRESS_INPUTS.map((i) => (
                      <div key={i.key} className={i.wide ? "col-span-2" : ""}>
                        <label className={label} htmlFor={`address-${i.key}`}>{i.label}</label>
                        <input id={`address-${i.key}`} value={address[i.key] ?? ""} inputMode={i.key === "zip_code" ? "numeric" : undefined} autoComplete={i.auto}
                          onChange={(e) => setAddress({ ...address, [i.key]: e.target.value })} className={field} />
                      </div>
                    ))}
                  </div>
                </>
              ) : edit === "password" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className={label} htmlFor="new-password">New password</label><PasswordInput id="new-password" value={text} onChange={setText} auto="new-password" /></div>
                  <div><label className={label} htmlFor="repeat-password">Repeat new password</label><PasswordInput id="repeat-password" value={repeat} onChange={setRepeat} auto="new-password" /></div>
                </div>
              ) : (
                <div>
                  <label className={label} htmlFor="new-value">New {meta.name.toLowerCase()}</label>
                  <input id="new-value" type={edit === "email" ? "email" : "tel"} value={text} onChange={(e) => setText(e.target.value)} autoComplete={edit === "email" ? "email" : "tel"} className={field} />
                </div>
              )}

              <section className="rounded-xl border border-hr-leave/25 bg-hr-subtle p-3.5" aria-label="Confirm it is you">
                <h3 className="flex items-center gap-2 text-[13px] font-semibold"><FaShieldHalved className="text-hr-primary" aria-hidden /> Confirm it is you, {name}</h3>
                <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-hr-leave-soft p-1">
                  {([["password", "Password"], ["code", "Email code"]] as const).map(([id, text]) => (
                    <button key={id} type="button" aria-pressed={by === id} onClick={() => { setBy(id); setError(null); }}
                      className={`h-9 rounded-lg text-[12px] font-semibold transition ${by === id ? "bg-white text-hr-primary shadow" : "text-hr-muted"}`}>{text}</button>
                  ))}
                </div>
                {by === "password" ? (
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <label className={label} htmlFor="confirm-password">Current password</label>
                      <button type="button" onClick={() => { setBy("code"); setError(null); }} className="text-[12px] font-semibold text-hr-primary hover:underline">Forgot it?</button>
                    </div>
                    <PasswordInput id="confirm-password" value={password} onChange={setPassword} auto="current-password" />
                  </div>
                ) : !mail.available ? (
                  <p className="mt-3 rounded-xl bg-hr-late-soft px-3.5 py-2.5 text-[12px] leading-5 text-hr-late-ink">{mail.reason}</p>
                ) : (
                  <div className="mt-3">
                    <p className="text-[12px] leading-5 text-hr-muted" aria-live="polite">{sentTo ? <>Code sent to <b className="font-semibold text-hr-ink">{sentTo}</b>. It works for 10 minutes.</> : <>We will email a 6-digit code to <b className="font-semibold text-hr-ink">{mail.sent_to}</b>.</>}</p>
                    <div className="mt-2.5 flex gap-2">
                      {sentTo ? <input aria-label="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" className={`${field} min-w-0 flex-1 text-center text-[16px]! font-semibold tracking-[0.35em]`} /> : null}
                      <button type="button" onClick={sendCode} disabled={busy !== null || wait > 0}
                        className={`inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-hr-half-soft px-4 text-[12.5px] font-semibold text-hr-primary transition hover:bg-hr-half-soft disabled:opacity-60 ${sentTo ? "" : "w-full"}`}>
                        <FaPaperPlane aria-hidden /> {busy === "send" ? "Sending…" : wait ? `Resend in ${wait}s` : sentTo ? "Resend" : "Send code"}
                      </button>
                    </div>
                  </div>
                )}
              </section>
              {error ? <p className="rounded-xl bg-hr-absent-soft px-3.5 py-2.5 text-[12px] text-hr-absent-ink" role="alert">{error}</p> : null}
            </div>
            <footer className="flex shrink-0 gap-2.5 border-t border-hr-line px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
              <button type="button" onClick={onClose} className="h-10 flex-1 rounded-xl border border-hr-field bg-white text-[13px] font-semibold transition hover:bg-hr-fill">Cancel</button>
              <button type="submit" disabled={busy !== null || (by === "code" && !sentTo)} className="h-10 flex-1 rounded-xl bg-hr-primary text-[13px] font-semibold text-white transition disabled:opacity-50">{busy === "save" ? "Saving…" : "Save change"}</button>
            </footer>
          </>
        )}
      </form>
    </div>,
    document.body,
  );
}
