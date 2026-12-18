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

  const field = "h-10 w-full border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition focus:border-[#008CD3] focus:ring-1 focus:ring-[#008CD3]";
  const label = "mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500";

  return createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="reg-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="w-full max-w-lg overflow-hidden bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center bg-sky-50 text-lg text-[#008CD3]"><MdEditCalendar /></span>
            <div>
              <h2 id="reg-title" className="text-[15px] font-semibold text-slate-900">Request regularization</h2>
              <p className="text-[12px] text-slate-500">
                {balance ? `${balance.remaining} of ${balance.balance} request${balance.balance === 1 ? "" : "s"} left` : "Loading your balance…"}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 transition hover:text-slate-700" aria-label="Close"><MdClose className="text-xl" /></button>
        </header>

        <div className="space-y-4 px-5 py-5">
          {loadError ? <p className="bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{loadError}</p> : null}
          {noBalance ? <p className="bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">You have no regularization requests left. Ask HR to assign more.</p> : null}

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
            <p className="border-l-2 border-[#008CD3] bg-slate-50 px-3 py-2 text-[12.5px] text-slate-600">
              Recorded on {fmtDate(day.date, { weekday: "short", day: "2-digit", month: "short" })}: in <b>{fmtTime(day.check_in)}</b>, out <b>{fmtTime(day.check_out)}</b>
              {day.late_by_min ? <> · late by <b>{day.late_by_min} min</b></> : null}
            </p>
          ) : null}

          <div>
            <span className={label}>What needs correcting</span>
            <div className="grid grid-cols-3 border border-slate-300">
              {TYPES.map((t, i) => (
                <button key={t.id} type="button" onClick={() => setType(t.id)} title={t.hint}
                  className={`py-2 text-[12.5px] font-medium transition ${i ? "border-l border-slate-300" : ""} ${type === t.id ? "bg-[#0B1220] text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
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
              className="w-full resize-none border border-slate-300 px-3 py-2 text-[13px] text-slate-800 outline-none transition focus:border-[#008CD3] focus:ring-1 focus:ring-[#008CD3]" />
          </div>

          {submitError ? <p className="bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{submitError}</p> : null}
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button type="button" onClick={onClose} className="h-9 border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={submitting || noBalance}
            className="h-9 bg-[#008CD3] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-40">
            {submitting ? "Submitting…" : "Submit request"}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
