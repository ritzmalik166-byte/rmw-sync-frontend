"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdEditCalendar } from "react-icons/md";
import {
  type RegularizationBalance,
  type RegularizationReportingManager,
  type RegularizationRequestType,
  applyForRegularization,
  fetchMyRegularizationBalance,
  fetchReportingManagers,
} from "@/services/regularization";
import { type AttendanceDay, fmtDate, fmtTime } from "@/lib/employeePortal";

type Props = {
  orgId: number;
  day: AttendanceDay | null;
  maxDate: string;
  onClose: () => void;
  onSubmitted: (message: string) => void;
};

const TYPES: { id: RegularizationRequestType; label: string; hint: string }[] = [
  { id: "check_in", label: "Check-in", hint: "Missed or wrong check-in" },
  { id: "check_out", label: "Check-out", hint: "Missed or wrong check-out" },
  { id: "both", label: "Both", hint: "Correct the full day" },
];

const hhmm = (v: string | null | undefined) => (v ? String(v).slice(11, 16) : "");

export default function RegularizationModal({ orgId, day, maxDate, onClose, onSubmitted }: Props) {
  const [date, setDate] = useState(day?.date ?? maxDate);
  const [type, setType] = useState<RegularizationRequestType>(day?.check_in && !day.check_out ? "check_out" : day?.check_in ? "check_in" : "both");
  const [checkIn, setCheckIn] = useState(hhmm(day?.check_in) || "09:30");
  const [checkOut, setCheckOut] = useState(hhmm(day?.check_out) || "18:30");
  const [reason, setReason] = useState("");
  const [managerId, setManagerId] = useState<number | "">("");
  const [managers, setManagers] = useState<RegularizationReportingManager[]>([]);
  const [balance, setBalance] = useState<RegularizationBalance | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    let cancelled = false;
    Promise.all([fetchMyRegularizationBalance(token, orgId), fetchReportingManagers(token, orgId)])
      .then(([bal, mgr]) => {
        if (cancelled) return;
        setBalance(bal);
        setManagers(mgr.data);
        if (mgr.data.length === 1) setManagerId(mgr.data[0].user_id);
      })
      .catch((e: Error) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const noBalance = balance != null && (!balance.is_available || balance.remaining <= 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!managerId) return setSubmitError("Choose who should approve this request.");
    if (!reason.trim()) return setSubmitError("Please write a reason.");
    if (type === "both" && checkOut <= checkIn) return setSubmitError("Check-out must be after check-in.");
    const token = localStorage.getItem("token");
    if (!token) return setSubmitError("You are not signed in.");
    setSubmitting(true);
    try {
      const res = await applyForRegularization(token, {
        org_id: orgId,
        regularization_info: {
          request_type: type,
          action_date: date,
          reason: reason.trim(),
          reporting_manager: Number(managerId),
          ...(type !== "check_out" ? { check_in_time: checkIn } : {}),
          ...(type !== "check_in" ? { check_out_time: checkOut } : {}),
        },
      });
      onSubmitted(res.message || "Regularization request submitted.");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  }

  const field = "h-10 w-full rounded-xl border border-[#ddd3e8] bg-white px-3 text-[13px] text-[#0b0b4f] outline-none transition focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20";
  const label = "mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#4a4d78]";

  return createPortal(
    <div className="fixed inset-0 z-[100000] flex items-end justify-center bg-[#140d40]/55 sm:items-center sm:p-4 backdrop-blur-[3px] [font-family:var(--font-inter),system-ui,sans-serif]" role="dialog" aria-modal="true" aria-labelledby="reg-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="hrms-popup max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto! max-sm:max-w-none max-sm:rounded-b-none!">
        <header className="relative flex items-center justify-between hrms-popup-header px-5 py-4 max-sm:pt-6 max-sm:before:absolute max-sm:before:left-1/2 max-sm:before:top-2.5 max-sm:before:h-1 max-sm:before:w-10 max-sm:before:-translate-x-1/2 max-sm:before:rounded-full max-sm:before:bg-white/45">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-xl"><MdEditCalendar /></span>
            <div>
              <h2 id="reg-title" className="text-[17px] font-bold tracking-[-0.02em]">Request regularization</h2>
              <p className="text-[13px] text-[#d9d2fa]">
                {balance ? `${balance.remaining} of ${balance.balance} request${balance.balance === 1 ? "" : "s"} left` : "Loading your balance…"}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25" aria-label="Close"><MdClose className="text-xl" /></button>
        </header>

        <div className="space-y-4 px-5 py-5">
          {loadError ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{loadError}</p> : null}
          {noBalance ? <p className="rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">You have no regularization requests left. Ask HR to assign more.</p> : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label} htmlFor="reg-date">Date</label>
              <input id="reg-date" type="date" className={field} value={date} max={maxDate} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="reg-manager">Approver</label>
              <select id="reg-manager" className={field} value={managerId} onChange={(e) => setManagerId(e.target.value ? Number(e.target.value) : "")}>
                <option value="">Select…</option>
                {managers.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.user_name} · {m.role.replace("_", " ")}</option>
                ))}
              </select>
            </div>
          </div>

          {day && day.date === date ? (
            <p className="rounded-xl bg-[#ece5ff] px-3 py-2 text-[12.5px] text-[#3b3f6b]">
              Recorded on {fmtDate(day.date, { weekday: "short", day: "2-digit", month: "short" })}: in <b>{fmtTime(day.check_in)}</b>, out <b>{fmtTime(day.check_out)}</b>
              {day.late_by_min ? <> · late by <b>{day.late_by_min} min</b></> : null}
            </p>
          ) : null}

          <div>
            <span className={label}>What needs correcting</span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#ece5f5] p-1">
              {TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setType(t.id)} title={t.hint}
                  className={`rounded-lg py-2 text-[12.5px] font-semibold transition ${type === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className={type === "check_out" ? "opacity-40" : ""}>
              <label className={label} htmlFor="reg-in">Check-in time</label>
              <input id="reg-in" type="time" className={field} value={checkIn} disabled={type === "check_out"} onChange={(e) => setCheckIn(e.target.value)} />
            </div>
            <div className={type === "check_in" ? "opacity-40" : ""}>
              <label className={label} htmlFor="reg-out">Check-out time</label>
              <input id="reg-out" type="time" className={field} value={checkOut} disabled={type === "check_in"} onChange={(e) => setCheckOut(e.target.value)} />
            </div>
          </div>

          <div>
            <label className={label} htmlFor="reg-reason">Reason</label>
            <textarea id="reg-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Forgot to punch out, machine was not responding…"
              className="w-full resize-none rounded-xl border border-[#ddd3e8] bg-white px-3 py-2 text-[13px] text-[#0b0b4f] outline-none transition focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20" />
          </div>

          {submitError ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{submitError}</p> : null}
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#e9e0ee] px-5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-3.5 max-sm:*:h-11 max-sm:*:flex-1">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-[#ddd3e8] bg-white px-4 text-[13.5px] font-medium text-[#0b0b4f] transition hover:bg-[#f1ecff]">Cancel</button>
          <button type="submit" disabled={submitting || noBalance}
            className="h-10 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-4 text-[13.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-40">
            {submitting ? "Submitting…" : "Submit request"}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
