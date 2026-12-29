"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FaCheck, FaPaperPlane } from "react-icons/fa6";
import {
  buildLeaveQueryPayload, computeLeaveDays, createEmployeeLeave, fetchLeaveReviewers, finalSayNote, isUnpaidLeaveTypeId, mapReviewersToPayload,
  reviewerOptionKey, updateEmployeeLeave, validateLeaveForm,
  type EmployeeLeaveRow, type LeaveDuration, type LeaveReviewerOption, type SessionInfo,
} from "@/services/employeeLeaveManagement";
import type { AssignedLeaveBalanceRow } from "@/services/employeeLeaves";
import { HomeCard } from "../homeUi";
import { BTN, plural, ROLE_LABEL } from "./leaveUi";

const DURATIONS: { id: LeaveDuration; label: string }[] = [
  { id: "full_day", label: "Full day" }, { id: "half_day", label: "Half day" },
];
const SESSIONS: { id: SessionInfo; label: string }[] = [{ id: "session_1", label: "Morning" }, { id: "session_2", label: "Afternoon" }];

const field = "h-10 w-full rounded-xl border border-hr-field bg-white px-3 text-[13px] outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 disabled:bg-hr-fill disabled:text-hr-muted";
const label = "mb-1.5 block text-[12px] font-semibold text-hr-ink";

function Segmented<T extends string>({ name, options, value, onChange }: { name: string; options: { id: T; label: string }[]; value: T | ""; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={name} className="grid gap-1 rounded-xl bg-hr-fill p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`h-9 rounded-lg text-[12px] font-semibold transition ${value === o.id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** On-page form: apply for leave, or edit a pending request when `leave` is given. Remount (via `key`) to reset it. */
export default function LeaveForm({ orgId, teamId: teamParam, leave, pickedType, onPickType, balances, onCancel, onSaved }: {
  orgId: number; teamId: string; leave: EmployeeLeaveRow | null; pickedType: string; onPickType: (id: string) => void;
  balances: AssignedLeaveBalanceRow[]; onCancel: () => void; onSaved: (message: string) => void;
}) {
  const teamId = leave ? (leave.team_id != null ? String(leave.team_id) : "") : teamParam.trim();
  const [duration, setDuration] = useState<LeaveDuration>(leave?.leave_duration ?? "full_day");
  const [start, setStart] = useState(leave?.start_date ?? "");
  const [endInput, setEnd] = useState(leave?.end_date ?? "");
  const [session, setSession] = useState<SessionInfo | "">(leave?.session_info ?? "");
  const [reason, setReason] = useState(leave?.reason ?? "");
  const existingKeys = useMemo(() => leave?.reviewers_info.map((r) => `${r.reviewer_id}-${r.approval_role}`) ?? [], [leave]);
  const [reviewers, setReviewers] = useState<LeaveReviewerOption[] | null>(null);
  const [reviewerKeys, setReviewerKeys] = useState<string[]>(existingKeys);
  const [reviewerError, setReviewerError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadReviewers = useCallback(async () => {
    try {
      // the server only offers the approvers this person may use: manager and HR, HR and admin, or admin alone
      const rows = await fetchLeaveReviewers(localStorage.getItem("token") ?? "", orgId, teamId || null);
      setReviewers(rows);
      setReviewerError(null);
      setReviewerKeys((prev) => {
        if (prev.length) return prev;
        if (rows.some((r) => r.approval_role === "admin")) return rows.map(reviewerOptionKey);
        const first = rows.find((r) => r.approval_role === "reporting_manager") ?? rows[0];
        return first ? [reviewerOptionKey(first)] : [];
      });
    } catch (e) {
      setReviewers([]);
      setReviewerError(e instanceof Error ? e.message : "Could not load approvers");
    }
  }, [orgId, teamId]);
  useEffect(() => { void Promise.resolve().then(loadReviewers); }, [loadReviewers]);

  const typeId = pickedType || String((balances.find((b) => Number(b.remaining_leaves ?? 0) > 0) ?? balances.find((b) => isUnpaidLeaveTypeId(b.leave_type_id)))?.leave_type_id ?? "");
  const unpaid = typeId !== "" && isUnpaidLeaveTypeId(typeId);
  const selected = balances.find((b) => String(b.leave_type_id) === typeId);
  const remaining = unpaid || !selected ? undefined : Number(selected.remaining_leaves ?? 0);
  const single = duration !== "full_day";
  const end = single ? start : endInput && endInput >= start ? endInput : start;
  const days = start ? computeLeaveDays(duration, start, end) : 0;
  const tooMany = remaining != null && days > remaining;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return setError("You are not signed in.");
    const invalid = validateLeaveForm({
      leave_type_id: typeId === "" ? null : Number(typeId), leave_duration: duration, start_date: start, end_date: end, reason,
      session_info: session, leave_days: days, selectedReviewerKeys: reviewerKeys, remainingBalance: remaining,
    });
    if (invalid) return setError(invalid.replace("reviewer", "approver"));
    const query = buildLeaveQueryPayload({
      team_id: teamId ? Number(teamId) : null, leave_type_id: Number(typeId), leave_duration: duration, start_date: start, end_date: end,
      session_info: session || null, reason,
    });
    // approvers already on a request stay on it; only newly ticked ones are sent
    const newReviewers = mapReviewersToPayload(reviewers ?? [], reviewerKeys.filter((k) => !existingKeys.includes(k)));
    setError(null);
    setSaving(true);
    try {
      if (leave) {
        await updateEmployeeLeave(token, orgId, leave.id, { ...query, ...(newReviewers.length ? { leave_reviewer: newReviewers } : {}) });
        onSaved("Your leave request was updated.");
      } else {
        const res = await createEmployeeLeave(token, orgId, { leave_query: [query], leave_reviewer: newReviewers });
        onSaved(res.message || "Leave request sent for approval.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the request");
      setSaving(false);
    }
  }

  const approverRows = [
    ...(leave?.reviewers_info ?? []).map((r) => ({ key: `${r.reviewer_id}-${r.approval_role}`, name: r.reviewer_name, role: r.approval_role, locked: true })),
    ...(reviewers ?? []).map((r) => ({ key: reviewerOptionKey(r), name: r.reviewer_name, role: r.approval_role, locked: false })).filter((r) => !existingKeys.includes(r.key)),
  ];

  const sayNote = finalSayNote(approverRows.filter((r) => reviewerKeys.includes(r.key)).map((r) => r.role));

  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col" icon={<FaPaperPlane />} iconClassName="bg-hr-leave-soft text-[14px]! text-hr-primary"
      title={leave ? "Edit leave request" : "Apply for leave"} subtitle={leave ? "You can edit this until an approver responds" : "Sent to your approvers for a decision"}>
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
        <fieldset>
          <legend className={label}>Leave type</legend>
          {balances.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
              {balances.map((b) => {
                const id = String(b.leave_type_id);
                const free = isUnpaidLeaveTypeId(id);
                const left = Number(b.remaining_leaves ?? 0);
                const on = id === typeId;
                return (
                  <button key={id} type="button" aria-pressed={on} disabled={!free && left <= 0 && !on} onClick={() => onPickType(id)}
                    className={`relative rounded-xl border px-3 py-2 text-left transition disabled:opacity-50 ${on ? "border-hr-primary bg-hr-half-soft ring-1 ring-hr-primary" : "border-hr-field bg-white hover:border-hr-primary/60"}`}>
                    <span className="block truncate pr-5 text-[12.5px] font-semibold leading-5">{b.leave_type_name ?? `Leave ${id}`}</span>
                    <span className="block text-[11.5px] leading-[18px] text-hr-muted">{free ? "No balance needed" : `${plural(left)} left`}</span>
                    {on ? <span className="absolute right-2.5 top-2.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-hr-primary text-[11px] text-white" aria-hidden><FaCheck /></span> : null}
                  </button>
                );
              })}
            </div>
          ) : <p className="text-[12.5px] text-hr-muted">Loading your leave types…</p>}
        </fieldset>

        <div className="grid flex-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
        <div><span className={label}>Duration</span><Segmented name="Duration" options={DURATIONS} value={duration} onChange={setDuration} /></div>

        <div className={`grid gap-3 ${duration === "half_day" ? "" : "grid-cols-2"}`}>
          <div>
            <label className={label} htmlFor="leave-start">{single ? "Date" : "From"}</label>
            <input id="leave-start" type="date" required className={field} value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          {duration === "full_day" ? (
            <div>
              <label className={label} htmlFor="leave-end">To</label>
              <input id="leave-end" type="date" required className={field} value={end} min={start || undefined} disabled={!start} onChange={(e) => setEnd(e.target.value)} />
            </div>
          ) : <Segmented name="Half" options={SESSIONS} value={session} onChange={setSession} />}
        </div>

        <div className={`flex flex-1 flex-col items-center justify-center rounded-xl px-4 py-3 text-center ${tooMany ? "bg-hr-absent-soft text-hr-absent-ink" : start ? "bg-hr-half-soft" : "bg-hr-fill"}`} aria-live="polite">
          {start ? (
            <>
              <p className="text-[20px] font-semibold leading-8 tabular-nums">{plural(days)}</p>
              <p className="text-[12.5px] leading-5">
                {tooMany ? <>Only {plural(remaining ?? 0)} left. Choose fewer days or unpaid leave.</>
                  : remaining != null ? <>{plural(remaining - days)} left after approval</> : unpaid ? "Unpaid leave" : null}
              </p>
            </>
          ) : <p className="text-[12.5px] leading-5 text-hr-muted">Choose a date to see how many days you will use.</p>}
        </div>
        </div>

        <div className="flex flex-col">
          <label className={label} htmlFor="leave-reason">Reason</label>
          <textarea id="leave-reason" rows={3} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Family function" className={`${field} h-auto min-h-[96px] flex-1 resize-none py-2.5`} />
        </div>
        </div>

        <fieldset>
          <legend className={label}>Send to</legend>
          {reviewerError ? (
            <p className="flex items-center justify-between gap-3 rounded-xl bg-hr-absent-soft px-3 py-2.5 text-[12px] text-hr-absent-ink">{reviewerError}<button type="button" onClick={() => void loadReviewers()} className="font-semibold underline">Try again</button></p>
          ) : reviewers === null ? <p className="text-[12.5px] text-hr-muted">Loading approvers…</p>
            : approverRows.length === 0 ? <p className="rounded-xl bg-hr-late-soft px-3 py-2.5 text-[12px] text-hr-late-ink">No approvers found. Ask HR to add you to a team.</p> : null}
          {approverRows.length ? (
            <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
              {approverRows.map((r) => {
                const on = reviewerKeys.includes(r.key);
                return (
                  <label key={r.key} className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${on ? "border-hr-line bg-hr-fill" : "border-hr-field bg-white"} ${r.locked ? "" : "cursor-pointer hover:border-hr-primary/60"}`}>
                    <input type="checkbox" checked={on} disabled={r.locked} className="h-[18px] w-[18px] shrink-0 accent-hr-primary"
                      onChange={() => setReviewerKeys((p) => (on ? p.filter((k) => k !== r.key) : [...p, r.key]))} />
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-semibold leading-5">{r.name}</span>
                      <span className="block text-[11.5px] leading-[18px] text-hr-muted">{ROLE_LABEL[r.role] ?? r.role}{r.locked ? " · already sent" : ""}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          ) : null}
          {sayNote ? <p className="mt-2 text-[11.5px] leading-[18px] text-hr-muted">{sayNote}</p> : null}
        </fieldset>
        {error ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{error}</p> : null}
        <div className="mt-auto flex justify-end gap-2 border-t border-hr-line pt-3.5 max-sm:*:h-10 max-sm:*:flex-1">
          <button type="button" onClick={onCancel} disabled={saving} className={BTN.plain}>{leave ? "Cancel edit" : "Clear"}</button>
          <button type="submit" disabled={saving || typeId === "" || reviewers === null} className={BTN.primary}>{saving ? "Saving…" : leave ? "Save changes" : "Send request"}</button>
        </div>
      </form>
    </HomeCard>
  );
}
