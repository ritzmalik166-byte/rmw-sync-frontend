"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaHourglassHalf, FaMinus, FaShareFromSquare, FaXmark } from "react-icons/fa6";
import { X } from "lucide-react";
import { buttonCls } from "@/components/portal-dashboard/kit";
import { useBackToClose } from "@/components/portal-dashboard/kit/useBackToClose";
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
  pending: { label: "Pending", icon: <FaHourglassHalf />, pill: "bg-hr-late-soft text-hr-late-ink", tile: "border-hr-late/25 bg-hr-late-soft", solid: "bg-hr-late text-white" },
  approved: { label: "Approved", icon: <FaCheck />, pill: "bg-hr-success-soft text-hr-success-ink", tile: "border-hr-success/25 bg-hr-success-soft", solid: "bg-hr-success text-white" },
  rejected: { label: "Rejected", icon: <FaXmark />, pill: "bg-hr-absent-soft text-hr-absent-ink", tile: "border-hr-absent/25 bg-hr-absent-soft", solid: "bg-hr-absent text-white" },
};

export function StatusPill({ status, plain = false }: { status: LeaveStatus; plain?: boolean }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-semibold ${s.pill}`}>
      {plain ? null : <span className="text-[10px]" aria-hidden>{s.icon}</span>}{s.label}
    </span>
  );
}

export function DateTile({ date, status }: { date: string; status: LeaveStatus }) {
  return (
    <span className={`flex h-[42px] w-[42px] shrink-0 flex-col items-center justify-center rounded-xl border ${STATUS_STYLE[status].tile}`}>
      <span className="text-[15px] font-semibold leading-5 tabular-nums">{Number(date.slice(8, 10))}</span>
      <span className="text-[10.5px] font-semibold uppercase leading-3 text-hr-muted">{fmtDate(date, { month: "short" })}</span>
    </span>
  );
}

export function LeaveTile({ item, onOpen }: { item: LeaveItem; onOpen: () => void }) {
  return (
    <li className="flex">
      <button type="button" onClick={onOpen}
        className="flex w-full min-w-0 flex-col rounded-xl border border-hr-line bg-white p-2.5 text-left transition hover:border-hr-primary/50 hover:bg-hr-subtle focus-visible:outline-2 focus-visible:outline-hr-primary sm:p-3">
        <span className="flex w-full items-start justify-between gap-1"><DateTile date={item.start} status={item.status} /><StatusPill status={item.status} plain /></span>
        <span className="mt-2.5 block w-full truncate text-[13px] font-semibold leading-5">{item.type}</span>
        <span className="mt-0.5 block text-[11.5px] leading-[18px] text-hr-muted">{dateRange(item.start, item.end)}</span>
        <span className="block text-[11.5px] leading-[18px] text-hr-muted">{item.duration === "Full day" ? plural(item.days) : item.duration}</span>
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
        const s = r.query_status === "forwarded" ? { label: "Forwarded", icon: <FaShareFromSquare />, solid: "bg-hr-primary text-white" } : STATUS_STYLE[r.query_status];
        return (
          <li key={`${r.reviewer_id}-${r.approval_role}`} className="flex items-start gap-2.5">
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] ${skipped ? "bg-hr-idle text-hr-muted" : s.solid}`} aria-hidden>{skipped ? <FaMinus /> : s.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12.5px] leading-5">
                <span className="font-semibold">{r.reviewer_name}</span>
                <span className="text-[11.5px] text-hr-muted">{skipped ? "No longer needed" : r.query_status === "pending" ? "Waiting" : s.label}</span>
              </p>
              <p className="text-[11.5px] leading-[18px] text-hr-muted">{ROLE_LABEL[r.approval_role] ?? r.approval_role}{r === final ? <span className="font-semibold text-hr-primary"> · This decision counts</span> : null}</p>
              {r.review_comment ? <p className="mt-1 break-words rounded-lg bg-hr-fill px-2.5 py-1.5 text-[11.5px] leading-[18px]">“{r.review_comment}”</p> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export const ROLE_LABEL: Record<string, string> = { reporting_manager: "Reporting manager", hr: "HR", admin: "Admin", asset_manager: "Asset manager" };

/** A popup in the look of the kit's Modal: centred on larger screens, a sheet from the bottom on phones. The back button closes it. */
export function LeaveSheet({ icon, title, subtitle, onClose, children, footer, busy = false, wide = false }: {
  icon: ReactNode; title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; busy?: boolean; wide?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useBackToClose(true, () => { if (!busy) onClose(); });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null, before = document.body.style.overflow;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; previous?.focus?.(); };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title}
      className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-hr-nav/50 [font-family:var(--font-inter),system-ui,sans-serif] md:items-center md:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className={`hrms-sheet flex max-h-[90dvh] w-full ${wide ? "md:max-w-[840px]" : "md:max-w-[540px]"} flex-col overflow-hidden rounded-t-2xl bg-white text-hr-ink shadow-[0_24px_60px_rgba(16,24,40,.25)] md:rounded-xl`}>
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-hr-field md:hidden" aria-hidden />
        <header className="flex shrink-0 items-center gap-3 px-5 pb-3 pt-3 md:pt-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-hr-half-soft text-[15px] text-hr-primary" aria-hidden>{icon}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold leading-6 [overflow-wrap:anywhere]">{title}</h2>
            {subtitle ? <p className="text-[12px] leading-[18px] text-hr-muted">{subtitle}</p> : null}
          </div>
          <button ref={closeRef} type="button" onClick={onClose} disabled={busy} aria-label="Close" className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-hr-muted transition-colors hover:bg-hr-fill"><X size={18} aria-hidden /></button>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 ${footer ? "pb-5" : "pb-[calc(20px+env(safe-area-inset-bottom))]"}`}>{children}</div>
        {footer ? <footer className="flex shrink-0 justify-end gap-2 border-t border-hr-line px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 max-md:*:flex-1">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

export const BTN = { plain: buttonCls("secondary"), primary: buttonCls("primary"), danger: buttonCls("danger") };
