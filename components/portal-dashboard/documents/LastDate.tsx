"use client";

import { FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Field } from "@/components/portal-dashboard/employees/manage/EmployeeForms";

export type Due = { day: string; time: string };
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** `days` from today, at 6 in the evening. */
export const dueIn = (days: number): Due => { const d = new Date(); d.setDate(d.getDate() + days); return { day: ymd(d), time: "18:00" }; };
/** For the server, or null when it is empty or not in the future. */
export const dueIso = (due: Due) => { const d = new Date(`${due.day}T${due.time}`); return d.getTime() > Date.now() ? d.toISOString() : null; };
export const DUE_ERROR = "Choose a last date and time in the future.";

export default function LastDate({ value, onChange, disabled }: { value: Due; onChange: (d: Due) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Last date" required><input type="date" className={FIELD} value={value.day} min={dueIn(0).day} required disabled={disabled} onChange={(e) => onChange({ ...value, day: e.target.value })} /></Field>
      <Field label="Time" required><input type="time" className={FIELD} value={value.time} required disabled={disabled} onChange={(e) => onChange({ ...value, time: e.target.value })} /></Field>
    </div>
  );
}
