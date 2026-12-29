"use client";

import { type FormEvent, useState } from "react";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Dialog, PeopleList, dangerBtn, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { fmtDate } from "@/lib/employeePortal";
import type { MapPerson } from "@/lib/teamMap";
import { DAY_NAME, WEEK, type Shift, type ShiftInput, type ShiftSetupData, type Weekday, hours, offLabel, shiftApi } from "@/lib/shiftAttendance";

/** Runs a change. Resolves to an error message, or null when it was saved (the popup is then closed). */
export type Save = (work: Promise<ShiftSetupData>, done: string) => Promise<string | null>;
type FormProps = { orgId: string; data: ShiftSetupData; save: Save; onClose: () => void };

const PRESETS: { label: string; days: Weekday[] }[] = [
  { label: "Mon to Fri", days: ["MON", "TUE", "WED", "THU", "FRI"] },
  { label: "Tue to Sat", days: ["TUE", "WED", "THU", "FRI", "SAT"] },
  { label: "Mon to Sat", days: ["MON", "TUE", "WED", "THU", "FRI", "SAT"] },
];
const shiftTime = (hhmm: string, by: number) => {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(1439, Math.max(0, h * 60 + m + by));
  return Number.isFinite(t) ? `${((Math.floor(t / 60) + 11) % 12) + 1}:${String(t % 60).padStart(2, "0")} ${t < 720 ? "AM" : "PM"}` : "";
};

/** Add a shift, or change one. */
export function ShiftForm({ orgId, shift, save, onClose }: Omit<FormProps, "data"> & { shift: Shift | null }) {
  const [f, setF] = useState<ShiftInput>(shift ?? { shift_name: "", start_time: "09:30", end_time: "18:30", working_days: PRESETS[0].days, late_after_min: 15, half_day_after_min: 60, early_out_min: 10 });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ShiftInput>) => setF((old) => ({ ...old, ...patch }));
  const toggle = (d: Weekday) => set({ working_days: WEEK.filter((x) => (x === d ? !f.working_days.includes(d) : f.working_days.includes(x))) });
  const limits = [
    { key: "late_after_min", label: "Late after", note: shiftTime(f.start_time, f.late_after_min) },
    { key: "half_day_after_min", label: "Half day after", note: shiftTime(f.start_time, f.half_day_after_min) },
    { key: "early_out_min", label: "May leave early by", note: shiftTime(f.end_time, -f.early_out_min) },
  ] as const;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { shift_name, start_time, end_time, working_days, late_after_min, half_day_after_min, early_out_min } = f;
    const body = { shift_name, start_time, end_time, working_days, late_after_min, half_day_after_min, early_out_min };
    const problem = await save(shift ? shiftApi.update(orgId, shift.id, body) : shiftApi.create(orgId, body), shift ? "Shift saved" : "Shift added. Now choose who works it.");
    if (problem) { setError(problem); setBusy(false); }
  }

  return (
    <Dialog title={shift ? "Edit shift" : "New shift"} subtitle="Working days, hours and late limits" onClose={onClose}
      footer={<><button type="button" className={plainBtn} onClick={onClose}>Cancel</button><button type="submit" form="shift-form" className={primaryBtn} disabled={busy}>{busy ? "Saving…" : shift ? "Save shift" : "Add shift"}</button></>}>
      <form id="shift-form" onSubmit={submit} className="space-y-4">
        <div><label className={LABEL} htmlFor="shift-name">Name</label><input id="shift-name" data-autofocus className={FIELD} value={f.shift_name} maxLength={80} placeholder="For example: Creative (Tue to Sat)" onChange={(e) => set({ shift_name: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={LABEL} htmlFor="shift-start">Starts</label><input id="shift-start" type="time" required className={FIELD} value={f.start_time} onChange={(e) => set({ start_time: e.target.value })} /></div>
          <div><label className={LABEL} htmlFor="shift-end">Ends</label><input id="shift-end" type="time" required className={FIELD} value={f.end_time} onChange={(e) => set({ end_time: e.target.value })} /></div>
        </div>
        <fieldset>
          <legend className={LABEL}>Working days</legend>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => {
              const on = p.days.join() === f.working_days.join();
              return <button key={p.label} type="button" aria-pressed={on} onClick={() => set({ working_days: p.days })} className={`h-9 rounded-lg px-3 text-[12px] font-semibold transition ${on ? "bg-hr-primary text-white" : "bg-hr-fill text-hr-primary hover:bg-hr-half-soft"}`}>{p.label}</button>;
            })}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {WEEK.map((d) => {
              const on = f.working_days.includes(d);
              return <button key={d} type="button" aria-pressed={on} aria-label={`${DAY_NAME[d]}, ${on ? "working day" : "weekly off"}`} onClick={() => toggle(d)} className={`flex h-11 min-w-0 flex-col items-center justify-center rounded-lg text-[11.5px] font-semibold leading-4 transition ${on ? "bg-hr-primary text-white" : "border border-dashed border-hr-late/25 bg-hr-late-soft text-hr-late-ink"}`}>{d[0] + d.slice(1).toLowerCase()}<span className="text-[11px] font-medium leading-3">{on ? "Work" : "Off"}</span></button>;
            })}
          </div>
          <p className="mt-1.5 text-[12px] text-hr-muted">Weekly off: <b className="font-semibold text-hr-ink">{offLabel(f.working_days)}</b></p>
        </fieldset>
        <fieldset>
          <legend className={LABEL}>Limits, in minutes</legend>
          <div className="grid gap-2.5 min-[420px]:grid-cols-3">
            {limits.map((x) => (
              <div key={x.key} className="max-[419px]:grid max-[419px]:grid-cols-[1fr_96px] max-[419px]:items-center">
                <label htmlFor={`shift-${x.key}`} className="mb-1 block text-[12px] leading-4 text-hr-ink">{x.label}<span className="block text-[11.5px] font-semibold text-hr-primary tabular-nums">{x.note}</span></label>
                <input id={`shift-${x.key}`} type="number" inputMode="numeric" min={0} max={180} className={FIELD} value={f[x.key]} onChange={(e) => set({ [x.key]: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </fieldset>
        {shift?.people ? <p className="rounded-xl bg-hr-late-soft px-3.5 py-2.5 text-[12px] leading-5 text-hr-late-ink">This changes every day already calculated with this shift, including past months. If the timing changes from a certain date, add a new shift and move people to it from that date.</p> : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </Dialog>
  );
}

export type AssignTo = { target: "department" | "employee"; ids: number[]; shift_id?: number | null };

/** Put departments or people on a shift from a date. */
export function AssignForm({ orgId, data, to, save, onClose }: FormProps & { to: AssignTo }) {
  const isDept = to.target === "department";
  const [ids, setIds] = useState(to.ids);
  const [shiftId, setShiftId] = useState<number | null | undefined>(to.shift_id);
  const [from, setFrom] = useState(data.today);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fixed = to.ids.length > 0;
  const names = isDept ? data.departments.filter((d) => ids.includes(d.id)).map((d) => d.department_name) : data.people.filter((p) => ids.includes(p.user_id)).map((p) => p.user_name);
  const ownShift = isDept ? data.people.filter((p) => ids.includes(p.department_id ?? 0) && p.source === "employee").length : 0;
  const options = [...data.shifts.map((s) => ({ id: s.id as number | null, title: s.shift_name, note: `${hours(s)}, off ${offLabel(s.working_days)}` })), ...(isDept ? [] : [{ id: null, title: "Same as their department", note: "Removes their own shift from this date" }])];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ids.length) return setError("Choose who works this shift.");
    if (shiftId === undefined) return setError("Choose a shift.");
    setBusy(true);
    const problem = await save(shiftApi.assign(orgId, { target: to.target, ids, shift_id: shiftId, effective_from: from }), `Shift set for ${names.length === 1 ? names[0] : `${names.length} ${isDept ? "departments" : "people"}`} from ${fmtDate(from)}`);
    if (problem) { setError(problem); setBusy(false); }
  }

  return (
    <Dialog title={isDept ? "Department shift" : "Employee shift"} subtitle={fixed ? names.slice(0, 4).join(", ") + (names.length > 4 ? ` and ${names.length - 4} more` : "") : "Only for people who differ from their department"} onClose={onClose}
      footer={<><button type="button" className={plainBtn} onClick={onClose}>Cancel</button><button type="submit" form="assign-form" className={primaryBtn} disabled={busy}>{busy ? "Saving…" : "Set shift"}</button></>}>
      <form id="assign-form" onSubmit={submit} className="space-y-4">
        {fixed ? null : <div><span className={LABEL}>Employees</span><PeopleList short value={ids} onChange={setIds} choices={data.people.map((p) => ({ person: p as unknown as MapPerson, note: [p.department_name, data.shifts.find((s) => s.id === p.shift_id)?.shift_name ?? "No shift"].filter(Boolean).join(" · ") }))} /></div>}
        <fieldset>
          <legend className={LABEL}>Shift</legend>
          <div className="space-y-1.5">
            {options.map((o) => (
              <label key={o.id ?? "department"} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition focus-within:ring-2 focus-within:ring-hr-primary/40 ${shiftId === o.id ? "border-hr-primary bg-hr-fill" : "border-hr-leave/25 bg-white hover:border-hr-primary/50"}`}>
                <input type="radio" name="shift" checked={shiftId === o.id} onChange={() => setShiftId(o.id)} className="h-4 w-4 shrink-0 accent-hr-primary" />
                <span className="min-w-0"><span className="block text-[13px] font-semibold leading-5 [overflow-wrap:anywhere]">{o.title}</span><span className="block text-[11.5px] leading-[18px] text-hr-muted">{o.note}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className={LABEL} htmlFor="assign-from">Starts from</label>
          <input id="assign-from" type="date" required className={FIELD} value={from} onChange={(e) => setFrom(e.target.value)} />
          <p className="mt-1.5 text-[12px] leading-[18px] text-hr-muted">{from && from < data.today ? "The date is in the past: days since then are calculated again with this shift." : "Earlier days keep the shift they had."}</p>
        </div>
        {ownShift ? <p className="rounded-xl bg-hr-fill px-3.5 py-2.5 text-[12px] leading-5 text-hr-primary">{ownShift === 1 ? "1 person has their own shift and keeps it." : `${ownShift} people have their own shift and keep it.`}</p> : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </Dialog>
  );
}

/** Ask before something is removed. */
export function Confirm({ title, text, action, work, done, save, onClose }: { title: string; text: string; action: string; work: () => Promise<ShiftSetupData>; done: string; save: Save; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); const problem = await save(work(), done); if (problem) { setError(problem); setBusy(false); } };
  return (
    <Dialog title={title} onClose={onClose} footer={<><button type="button" className={plainBtn} onClick={onClose}>Cancel</button><button type="button" className={dangerBtn} onClick={run} disabled={busy}>{busy ? "Working…" : action}</button></>}>
      <p className="text-[13px] leading-[21px]">{text}</p>{error ? <div className="mt-3"><ErrorNote>{error}</ErrorNote></div> : null}
    </Dialog>
  );
}
