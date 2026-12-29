"use client";

import { useEffect, useState } from "react";
import { Button, Field, FilterTabs, Input, Modal, fieldCls } from "@/components/portal-dashboard/kit";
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

  const problem = "rounded-lg bg-hr-absent-soft px-3 py-2 text-hr-absent-ink";
  return (
    <Modal open wide onClose={onClose} title="Request a correction" subtitle={balance ? `${balance.remaining} of ${balance.balance} request${balance.balance === 1 ? "" : "s"} left` : "Loading your balance…"}
      footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="regularization-form" variant="primary" disabled={submitting || noBalance}>{submitting ? "Submitting…" : "Submit request"}</Button></>}>
      <form id="regularization-form" onSubmit={submit} className="space-y-4">
        {loadError ? <p className={problem} role="alert">{loadError}</p> : null}
        {noBalance ? <p className="rounded-lg bg-hr-late-soft px-3 py-2 text-hr-late-ink">You have no correction requests left. Ask HR to assign more.</p> : null}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Date" htmlFor="reg-date"><Input id="reg-date" type="date" value={date} max={maxDate} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
          <Field label="Approver" htmlFor="reg-manager">
            <select id="reg-manager" className={fieldCls} value={managerId} onChange={(e) => setManagerId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">Select…</option>
              {managers.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_name} · {m.role.replace("_", " ")}</option>)}
            </select>
          </Field>
        </div>
        {day && day.date === date ? (
          <p className="rounded-lg bg-hr-fill px-3 py-2">
            Recorded on {fmtDate(day.date, { weekday: "short", day: "2-digit", month: "short" })}: in <b>{fmtTime(day.check_in)}</b>, out <b>{fmtTime(day.check_out)}</b>{day.late_by_min ? <>, late by <b>{day.late_by_min} min</b></> : null}
          </p>
        ) : null}
        <div>
          <p className="mb-1.5 text-[12px] font-semibold leading-4 text-hr-text">What needs correcting</p>
          <FilterTabs label="What needs correcting" value={type} onChange={setType} options={TYPES} />
          <p className="mt-1 text-[12px] text-hr-muted">{TYPES.find((t) => t.id === type)?.hint}</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Check-in time" htmlFor="reg-in"><Input id="reg-in" type="time" value={checkIn} disabled={type === "check_out"} onChange={(e) => setCheckIn(e.target.value)} /></Field>
          <Field label="Check-out time" htmlFor="reg-out"><Input id="reg-out" type="time" value={checkOut} disabled={type === "check_in"} onChange={(e) => setCheckOut(e.target.value)} /></Field>
        </div>
        <Field label="Reason" htmlFor="reg-reason">
          <textarea id="reg-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: forgot to punch out, the machine was not responding" className={`${fieldCls} resize-none py-2.5`} />
        </Field>
        {submitError ? <p className={problem} role="alert">{submitError}</p> : null}
      </form>
    </Modal>
  );
}
