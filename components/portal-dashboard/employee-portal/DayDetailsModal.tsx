"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBriefcase, FaCalendarDays, FaFingerprint, FaPenToSquare, FaXmark,
} from "react-icons/fa6";
import { type AttendanceDay, type PunchesData, fmtDate, fmtDuration, fmtTime, isLateDay, useEmployeePortal } from "@/lib/employeePortal";
import { HomeStatus } from "./homeUi";

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Punch in/out, working hours and machine punches for one calendar day. */
export default function DayDetailsModal({ orgId, day, userId, onClose, onRegularize }: {
  /** `userId` = HR view of somebody else's day. */
  orgId: string; day: AttendanceDay; userId?: string; onClose: () => void; onRegularize?: (day: AttendanceDay) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { data, loading, error, reload } = useEmployeePortal<PunchesData>(orgId, "punches", { from: day.date, to: day.date, ...(userId ? { user_id: userId } : {}) });
  const today = localToday();
  const isFuture = day.date > today;
  const punches = [...(data?.punches ?? [])].sort((a, b) => a.punch_at.localeCompare(b.punch_at));
  const stillWorking = day.date === today && Boolean(day.check_in) && !day.check_out;
  const status = day.status === "pending" && day.check_in ? "present" : day.status;
  const canRegularize = Boolean(onRegularize) && !isFuture && day.status !== "weekly_off" && day.status !== "holiday";

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facts = [
    { k: "Late by", v: day.late_by_min > 0 ? fmtDuration(day.late_by_min) : isLateDay(day) ? "Late mark" : "On time", warn: isLateDay(day), show: Boolean(day.check_in) },
    { k: "Left early by", v: day.early_by_min > 0 ? fmtDuration(day.early_by_min) : "No", warn: day.early_by_min > 0, show: Boolean(day.check_out) },
  ].filter((f) => f.show);

  return createPortal(
    <div
      className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-[#140d40]/55 sm:items-center sm:p-4 backdrop-blur-[3px] [font-family:var(--font-inter),system-ui,sans-serif]"
      role="dialog" aria-modal="true" aria-labelledby="day-details-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="hrms-popup success-banner-enter flex max-h-[calc(100dvh-2rem)] w-full max-w-[460px] flex-col max-sm:max-w-none max-sm:rounded-b-none!">
        <header className="hrms-popup-header relative flex items-center gap-3 px-5 py-4 max-sm:pt-6 max-sm:before:absolute max-sm:before:left-1/2 max-sm:before:top-2.5 max-sm:before:h-1 max-sm:before:w-10 max-sm:before:-translate-x-1/2 max-sm:before:rounded-full max-sm:before:bg-white/45">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[20px]" aria-hidden><FaCalendarDays /></span>
          <div className="min-w-0 flex-1">
            <h2 id="day-details-title" className="text-[17px] font-bold leading-6 tracking-[-0.02em]">{fmtDate(day.date, { day: "numeric", month: "long", year: "numeric" })}</h2>
            <p className="text-[13px] text-[#d9d2fa]">{fmtDate(day.date, { weekday: "long" })}{day.holiday_name ? ` · ${day.holiday_name}` : ""}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
            <FaXmark aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 text-[#0b0b4f]">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <HomeStatus status={status} />
            {stillWorking ? <span className="text-[13px] font-medium text-[#4a4d78]">Still checked in</span> : null}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { k: "Punch in", v: fmtTime(day.check_in), icon: <FaArrowRightToBracket />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
              { k: "Punch out", v: fmtTime(day.check_out), icon: <FaArrowRightFromBracket />, bg: "bg-[#fdd9de]", fg: "text-[#f3184a]" },
              { k: "Working hours", v: fmtDuration(day.duration_min), icon: <FaBriefcase />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
            ].map((t) => (
              <div key={t.k} className={`rounded-2xl px-1 pb-3 pt-3.5 ${t.bg}`}>
                <span className={`flex justify-center text-[22px] ${t.fg}`} aria-hidden>{t.icon}</span>
                <p className="mt-2 text-[11px] uppercase leading-4 text-[#3b3f6b]">{t.k}</p>
                <p className="mt-0.5 text-[15.5px] font-bold leading-6 tracking-[-0.02em] tabular-nums">{t.v}</p>
              </div>
            ))}
          </div>

          {facts.length ? (
            <dl className="mt-3 grid grid-cols-2 gap-2.5">
              {facts.map((f) => (
                <div key={f.k} className="flex items-center justify-between gap-2 rounded-xl border border-[#e9e0ee] bg-white/70 px-3 py-2 text-[13px]">
                  <dt className="text-[#4a4d78]">{f.k}</dt>
                  <dd className={`font-semibold tabular-nums ${f.warn ? "text-[#d95f00]" : "text-[#0a7f45]"}`}>{f.v}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {day.policy_note ? (
            <p className={`mt-3 rounded-xl px-3.5 py-2.5 text-[13px] leading-5 ${day.missed_punch_out || day.status === "absent" ? "bg-[#ffe6c4] text-[#7d3a00]" : "bg-[#f1ecff] text-[#3b2a86]"}`}>
              {day.policy_note}{day.regularized ? " · Corrected by regularization" : ""}
            </p>
          ) : null}

          <h3 className="mb-2 mt-5 flex items-center gap-2 text-[14px] font-bold">
            <FaFingerprint className="text-[#5a34cb]" aria-hidden /> Machine punches
            {punches.length ? <span className="rounded-full bg-[#ece5ff] px-2 text-[12px] font-semibold leading-5 text-[#5a34cb]">{punches.length}</span> : null}
          </h3>
          {isFuture ? (
            <p className="rounded-xl bg-[#f3eefb] px-4 py-5 text-center text-[13.5px] text-[#4a4d78]">This day has not happened yet.</p>
          ) : loading ? (
            <div className="space-y-2" aria-busy="true" aria-label="Loading punches">{[0, 1].map((i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-[#ece5f5]" />)}</div>
          ) : error ? (
            <p className="rounded-xl bg-[#fdd9de] px-4 py-3 text-[13px] text-[#a50e30]">
              Could not load the punches. <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
            </p>
          ) : punches.length ? (
            <ol className="space-y-1.5">
              {punches.map((p) => (
                <li key={`${p.source_table}-${p.device_log_id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#e9e0ee] bg-white/70 px-3 py-2 text-[13.5px]">
                  <span className="flex items-center gap-2.5 font-semibold tabular-nums"><span className="h-2 w-2 rounded-full bg-[#7145e2]" aria-hidden />{fmtTime(p.punch_at)}</span>
                  <span className="truncate text-[12.5px] text-[#4a4d78]">{p.device_name ?? `Device ${p.essl_device_id ?? "—"}`}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-[#f3eefb] px-4 py-5 text-center text-[13.5px] text-[#4a4d78]">No machine punches on this day.</p>
          )}
        </div>

        {canRegularize ? (
          <footer className="border-t border-[#e9e0ee] px-5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-3.5">
            <button type="button" onClick={() => onRegularize?.(day)}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-[14.5px] font-semibold text-white shadow-[0_4px_10px_rgba(90,52,203,0.3)] transition hover:brightness-110">
              <FaPenToSquare aria-hidden /> Request correction
            </button>
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
