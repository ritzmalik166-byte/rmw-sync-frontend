"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaHourglassHalf, FaMinus, FaShareFromSquare, FaXmark } from "react-icons/fa6";
import { fmtDate, type LeaveRequest } from "@/lib/employeePortal";
import { decidingReview, isSettledFor, leaveDurationLabel, type EmployeeLeaveRow, type LeaveDuration, type LeaveReviewerInfo, type LeaveStatus } from "@/services/employeeLeaveManagement";

/** One leave request, whether from the current system (`leave` set) or the older one (read-only). */
export type LeaveItem = {
  key: string; type: string; start: string; end: string; days: number; duration: string; status: LeaveStatus;
  reason: string; appliedAt: string | null; leave: EmployeeLeaveRow | null;
};

const asStatus = (v: string | null | undefined): LeaveStatus => (v === "approved" || v === "rejected" ? v : "pending");

export const fromPortal = (l: EmployeeLeaveRow): LeaveItem => ({
  key: String(l.id), type: l.leave_type_name, start: l.start_date, end: l.end_date || l.start_date, days: Number(l.leave_days) || 0,
  duration: leaveDurationLabel(l.leave_duration), status: asStatus(l.leave_status), reason: l.reason ?? "", appliedAt: l.created_at, leave: l,
});

export const fromLegacy = (l: LeaveRequest): LeaveItem => ({
  key: String(l.id), type: l.leave_type, start: l.start_date, end: l.end_date || l.start_date, days: Number(l.leave_days) || 1,
  duration: l.leave_duration ? leaveDurationLabel(l.leave_duration as LeaveDuration) : "Full day", status: asStatus(l.status),
  reason: l.reason ?? "", appliedAt: l.applied_at, leave: null,
});

export const plural = (n: number, word = "day") => `${n} ${word}${n === 1 ? "" : "s"}`;

export function dateRange(start: string, end: string) {
  const short = { day: "numeric", month: "short" } as const;
  // the year only matters when it is not the current one
  const full = end.slice(0, 4) === String(new Date().getFullYear()) && start.slice(0, 4) === end.slice(0, 4) ? short : ({ ...short, year: "numeric" } as const);
  return start === end ? fmtDate(start, full) : `${fmtDate(start, short)} – ${fmtDate(end, full)}`;
}

export const STATUS_STYLE: Record<LeaveStatus, { label: string; icon: ReactNode; pill: string; tile: string; solid: string }> = {
  pending: { label: "Pending", icon: <FaHourglassHalf />, pill: "bg-[#ffe6c4] text-[#94480a]", tile: "border-[#f8d3ab] bg-gradient-to-br from-[#ffefdd] to-[#fee0c0]", solid: "bg-[#fb7a0a] text-white" },
  approved: { label: "Approved", icon: <FaCheck />, pill: "bg-[#c9ecd0] text-[#0a7040]", tile: "border-[#bfe6cb] bg-gradient-to-br from-[#e8f8e8] to-[#d9f3e0]", solid: "bg-[#0b9a55] text-white" },
  rejected: { label: "Rejected", icon: <FaXmark />, pill: "bg-[#fdd9de] text-[#b80f36]", tile: "border-[#f9c0c9] bg-gradient-to-br from-[#ffecee] to-[#fdd9de]", solid: "bg-[#f3184a] text-white" },
};

export function StatusPill({ status, plain = false }: { status: LeaveStatus; plain?: boolean }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold ${s.pill}`}>
      {plain ? null : <span className="text-[10px]" aria-hidden>{s.icon}</span>}{s.label}
    </span>
  );
}

export function DateTile({ date, status }: { date: string; status: LeaveStatus }) {
  return (
    <span className={`flex h-[42px] w-[42px] shrink-0 flex-col items-center justify-center rounded-xl border ${STATUS_STYLE[status].tile}`}>
      <span className="text-[15px] font-bold leading-5 tabular-nums">{Number(date.slice(8, 10))}</span>
      <span className="text-[10.5px] font-semibold uppercase leading-3 text-[#4a4d78]">{fmtDate(date, { month: "short" })}</span>
    </span>
  );
}

export function LeaveTile({ item, onOpen }: { item: LeaveItem; onOpen: () => void }) {
  return (
    <li className="flex">
      <button type="button" onClick={onOpen}
        className="flex w-full min-w-0 flex-col rounded-2xl border border-[#e9e0ee] bg-white/60 p-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#5a34cb]/50 hover:bg-[#f6f2ff] hover:shadow-[0_5px_12px_rgba(88,70,140,0.14)] focus-visible:outline-2 focus-visible:outline-[#5a34cb] sm:p-3">
        <span className="flex w-full items-start justify-between gap-1"><DateTile date={item.start} status={item.status} /><StatusPill status={item.status} plain /></span>
        <span className="mt-2.5 block w-full truncate text-[13px] font-semibold leading-5">{item.type}</span>
        <span className="mt-0.5 block text-[11.5px] leading-[18px] text-[#4a4d78]">{dateRange(item.start, item.end)}</span>
        <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{item.duration === "Full day" ? plural(item.days) : item.duration}</span>
      </button>
    </li>
  );
}

type Review = Pick<LeaveReviewerInfo, "reviewer_id" | "reviewer_name" | "approval_role" | "query_status" | "review_comment">;

/** Who has to approve, what each of them decided, and whose decision counts. */
export function ApproverList({ reviewers }: { reviewers: Review[] }) {
  const final = decidingReview(reviewers);
  return (
    <ul className="space-y-2">
      {reviewers.map((r) => {
        const skipped = isSettledFor(r, reviewers);
        const s = r.query_status === "forwarded" ? { label: "Forwarded", icon: <FaShareFromSquare />, solid: "bg-[#0b62c8] text-white" } : STATUS_STYLE[r.query_status];
        return (
          <li key={`${r.reviewer_id}-${r.approval_role}`} className="flex items-start gap-2.5">
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] ${skipped ? "bg-[#d6cee3] text-[#4a4d78]" : s.solid}`} aria-hidden>{skipped ? <FaMinus /> : s.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12.5px] leading-5">
                <span className="font-semibold">{r.reviewer_name}</span>
                <span className="text-[11.5px] text-[#4a4d78]">{skipped ? "No longer needed" : r.query_status === "pending" ? "Waiting" : s.label}</span>
              </p>
              <p className="text-[11.5px] leading-[18px] text-[#4a4d78]">{ROLE_LABEL[r.approval_role] ?? r.approval_role}{r === final ? <span className="font-semibold text-[#5a34cb]"> · This decision counts</span> : null}</p>
              {r.review_comment ? <p className="mt-1 break-words rounded-lg bg-[#f1ecff] px-2.5 py-1.5 text-[11.5px] leading-[18px]">“{r.review_comment}”</p> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export const ROLE_LABEL: Record<string, string> = { reporting_manager: "Reporting manager", hr: "HR", admin: "Admin", asset_manager: "Asset manager" };

/** Themed popup: centred on larger screens, a bottom sheet on phones. */
export function LeaveSheet({ icon, title, subtitle, onClose, children, footer, busy = false, wide = false }: {
  icon: ReactNode; title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; busy?: boolean; wide?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus?.();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title}
      className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-[#140d40]/55 backdrop-blur-[3px] [font-family:var(--font-inter),system-ui,sans-serif] sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className={`hrms-popup success-banner-enter flex max-h-[calc(100dvh-2rem)] w-full ${wide ? "max-w-[840px]" : "max-w-[540px]"} flex-col text-[#0b0b4f] max-sm:max-w-none max-sm:rounded-b-none!`}>
        <header className="hrms-popup-header relative flex shrink-0 items-center gap-3 px-5 py-4 max-sm:pt-6 max-sm:before:absolute max-sm:before:left-1/2 max-sm:before:top-2.5 max-sm:before:h-1 max-sm:before:w-10 max-sm:before:-translate-x-1/2 max-sm:before:rounded-full max-sm:before:bg-white/45">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[16.5px]" aria-hidden>{icon}</span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-bold leading-6 tracking-[-0.02em]">{title}</h2>
            {subtitle ? <p className="text-[12px] leading-[18px] text-[#d9d2fa]">{subtitle}</p> : null}
          </div>
          <button ref={closeRef} type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"><FaXmark aria-hidden /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="flex shrink-0 justify-end gap-2 border-t border-[#e9e0ee] px-5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-3.5 max-sm:*:h-10 max-sm:*:flex-1">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

export const BTN = {
  plain: "inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#ddd3e8] bg-white px-4 text-[12.5px] font-semibold transition hover:bg-[#f1ecff] disabled:opacity-50",
  primary: "inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-4 text-[12.5px] font-semibold text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)] transition hover:brightness-110 disabled:opacity-50",
  danger: "inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-[#d8123f] px-4 text-[12.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50",
};
