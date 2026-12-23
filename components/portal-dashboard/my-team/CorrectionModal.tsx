"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaClipboardCheck, FaXmark } from "react-icons/fa6";
import { type AttendanceQueryCategory, type AttendanceQueryRow, correctAttendanceQuery, raiseAttendanceQuery } from "@/services/attendanceQueries";

const ISSUES: { id: AttendanceQueryCategory; label: string }[] = [
  { id: "forget_punch_in", label: "Forgot punch in" },
  { id: "forget_punch_out", label: "Forgot punch out" },
  { id: "late_punch_in", label: "Late punch in" },
];
const field = "w-full rounded-xl border border-[#ddd3e8] bg-white px-3 text-[14px] text-[#0b0b4f] outline-none transition focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20";
const label = "mb-1.5 block text-[13px] font-semibold text-[#23265a]";

/** Raise an attendance correction, or edit a pending one when `row` is given. */
export default function CorrectionModal({ orgId, row, onClose, onSaved }: {
  orgId: number; row: AttendanceQueryRow | null; onClose: () => void; onSaved: () => void;
}) {
  const savedDate = row ? String(row.attendance_date ?? "").slice(0, 10) : "";
  const [category, setCategory] = useState<AttendanceQueryCategory>((row?.category as AttendanceQueryCategory) ?? "forget_punch_in");
  const [date, setDate] = useState(savedDate);
  const [message, setMessage] = useState(row?.query_message ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const token = localStorage.getItem("token");
    const text = message.trim();
    if (!token) return setError("You are not signed in.");
    if (!date) return setError("Choose the attendance date.");
    if (!text) return setError("Please describe what happened.");
    setSaving(true);
    try {
      if (row) {
        const body: Parameters<typeof correctAttendanceQuery>[1] = { org_id: orgId, query_id: row.id };
        if (category !== row.category) body.category = category;
        if (text !== row.query_message) body.query_message = text;
        if (date !== savedDate) body.attendance_date = date;
        if (Object.keys(body).length === 2) return setError("You have not changed anything yet.");
        await correctAttendanceQuery(token, body);
      } else {
        await raiseAttendanceQuery(token, { org_id: orgId, category, query_message: text, attendance_date: date });
      }
      setDone(true);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this request.");
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-[#140d40]/55 backdrop-blur-[3px] [font-family:var(--font-inter),system-ui,sans-serif] sm:items-center sm:p-4"
      role="dialog" aria-modal="true" aria-labelledby="correction-title" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="hrms-popup success-banner-enter max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto! max-sm:max-w-none max-sm:rounded-b-none!">
        <header className="hrms-popup-header relative flex items-center justify-between px-5 py-4 max-sm:pt-6 max-sm:before:absolute max-sm:before:left-1/2 max-sm:before:top-2.5 max-sm:before:h-1 max-sm:before:w-10 max-sm:before:-translate-x-1/2 max-sm:before:rounded-full max-sm:before:bg-white/45">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-lg" aria-hidden><FaClipboardCheck /></span>
            <div>
              <h2 id="correction-title" className="text-[17px] font-bold tracking-[-0.02em]">{row ? "Edit correction" : "Attendance correction"}</h2>
              <p className="text-[13px] text-[#d9d2fa]">{row ? "You can edit it while it is pending" : "Report a missed or late punch"}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25" aria-label="Close"><FaXmark aria-hidden /></button>
        </header>
        {done ? (
          <div className="flex flex-col items-center px-5 py-9 text-center text-[#0b0b4f]" role="status">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0b9a55] text-xl text-white" aria-hidden><FaCheck /></span>
            <p className="mt-3 text-[17px] font-bold">{row ? "Changes saved" : "Request sent"}</p>
            <p className="mt-0.5 text-[13.5px] text-[#4a4d78]">You can follow its status in Corrections.</p>
            <button type="button" onClick={onClose} className="mt-5 h-11 w-full max-w-[220px] rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-[14px] font-semibold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="space-y-4 px-5 py-5">
              <div>
                <span className={label}>What happened</span>
                <div className="grid gap-1 rounded-xl bg-[#ece5f5] p-1 min-[420px]:grid-cols-3">
                  {ISSUES.map((t) => (
                    <button key={t.id} type="button" onClick={() => setCategory(t.id)} aria-pressed={category === t.id}
                      className={`h-10 rounded-lg px-1 text-[13px] font-semibold transition ${category === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div><label className={label} htmlFor="correction-date">Attendance date</label><input id="correction-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${field} h-11`} /></div>
              <div><label className={label} htmlFor="correction-note">Explanation</label><textarea id="correction-note" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Include the times if you know them" className={`${field} resize-none py-2.5`} /></div>
              {error ? <p className="rounded-xl bg-[#fdd9de] px-3.5 py-2.5 text-[13px] text-[#a50e30]" role="alert">{error}</p> : null}
            </div>
            <footer className="flex gap-2.5 border-t border-[#e9e0ee] px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
              <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl border border-[#ddd3e8] bg-white text-[14px] font-semibold text-[#0b0b4f] transition hover:bg-[#f1ecff]">Cancel</button>
              <button type="submit" disabled={saving} className="h-11 flex-1 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-[14px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50">{saving ? "Saving…" : row ? "Save changes" : "Send request"}</button>
            </footer>
          </>
        )}
      </form>
    </div>,
    document.body,
  );
}
