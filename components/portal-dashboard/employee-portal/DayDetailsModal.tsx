"use client";

import { Fingerprint, PencilLine } from "lucide-react";
import { Button, EmptyState, Modal, SkeletonRows } from "@/components/portal-dashboard/kit";
import { DayStatusChip } from "@/components/portal-dashboard/kit/dayStatus";
import { type AttendanceDay, type PunchesData, fmtDate, fmtDuration, fmtTime, isLateDay, useEmployeePortal } from "@/lib/employeePortal";

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Punch in/out, working hours and machine punches for one calendar day. */
export default function DayDetailsModal({ orgId, day, userId, onClose, onRegularize }: {
  /** `userId` = HR view of somebody else's day. */
  orgId: string; day: AttendanceDay; userId?: string; onClose: () => void; onRegularize?: (day: AttendanceDay) => void;
}) {
  const { data, loading, error, reload } = useEmployeePortal<PunchesData>(orgId, "punches", { from: day.date, to: day.date, ...(userId ? { user_id: userId } : {}) });
  const today = localToday();
  const isFuture = day.date > today;
  const punches = [...(data?.punches ?? [])].sort((a, b) => a.punch_at.localeCompare(b.punch_at));
  const stillWorking = day.date === today && Boolean(day.check_in) && !day.check_out;
  const canRegularize = Boolean(onRegularize) && !isFuture && day.status !== "weekly_off" && day.status !== "holiday";

  const facts = [
    { k: "Late by", v: day.late_by_min > 0 ? fmtDuration(day.late_by_min) : isLateDay(day) ? "Late mark" : "On time", warn: isLateDay(day), show: Boolean(day.check_in) },
    { k: "Left early by", v: day.early_by_min > 0 ? fmtDuration(day.early_by_min) : "No", warn: day.early_by_min > 0, show: Boolean(day.check_out) },
  ].filter((f) => f.show);

  return (
    <Modal open onClose={onClose} title={fmtDate(day.date, { day: "numeric", month: "long", year: "numeric" })} subtitle={`${fmtDate(day.date, { weekday: "long" })}${day.holiday_name ? ` · ${day.holiday_name}` : ""}`}
      footer={canRegularize ? <Button variant="primary" className="w-full" onClick={() => onRegularize?.(day)}><PencilLine size={16} aria-hidden /> Request correction</Button> : null}>
      <div className="flex items-center justify-between gap-3"><DayStatusChip day={day} />{stillWorking ? <span className="text-[12px] text-hr-muted">Still checked in</span> : null}</div>
      <dl className="mt-3 grid grid-cols-3 divide-x divide-hr-line rounded-[10px] border border-hr-line text-center">
        {[["Punch in", fmtTime(day.check_in)], ["Punch out", fmtTime(day.check_out)], ["Worked", fmtDuration(day.duration_min)]].map(([k, v]) => (
          <div key={k} className="px-1 py-3"><dt className="text-[12px] leading-4 text-hr-muted">{k}</dt><dd className="mt-0.5 text-[14px] font-semibold">{v}</dd></div>
        ))}
      </dl>
      {facts.length ? (
        <dl className="mt-3 space-y-1.5">{facts.map((f) => <div key={f.k} className="flex justify-between gap-3"><dt className="text-hr-muted">{f.k}</dt><dd className={`font-semibold ${f.warn ? "text-hr-late-ink" : "text-hr-success-ink"}`}>{f.v}</dd></div>)}</dl>
      ) : null}
      {day.policy_note ? <p className={`mt-3 rounded-lg px-3 py-2.5 ${day.missed_punch_out || day.status === "absent" ? "bg-hr-late-soft text-hr-late-ink" : "bg-hr-fill"}`}>{day.policy_note}{day.regularized ? " · Corrected by regularization" : ""}</p> : null}

      <h3 className="mb-2 mt-5 font-semibold">Machine punches{punches.length ? ` (${punches.length})` : ""}</h3>
      {isFuture ? <EmptyState icon={Fingerprint} title="This day has not happened yet" />
        : loading ? <SkeletonRows />
        : error ? <EmptyState icon={Fingerprint} tone="red" title="Could not load the punches" action={<Button onClick={reload}>Try again</Button>} />
        : punches.length ? (
          <ol className="divide-y divide-hr-hairline">
            {punches.map((p) => <li key={`${p.source_table}-${p.device_log_id}`} className="flex items-center justify-between gap-3 py-2"><span className="font-semibold">{fmtTime(p.punch_at)}</span><span className="truncate text-[12px] text-hr-muted">{p.device_name ?? `Device ${p.essl_device_id ?? "–"}`}</span></li>)}
          </ol>
        ) : <EmptyState icon={Fingerprint} title="No machine punches on this day" />}
    </Modal>
  );
}
