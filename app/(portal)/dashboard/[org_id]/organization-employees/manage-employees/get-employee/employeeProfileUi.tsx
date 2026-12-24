"use client";

import { type ReactNode, useEffect, useMemo } from "react";
import {
  FaCheck, FaChevronLeft, FaChevronRight, FaCircleInfo, FaFileArrowUp, FaFilePdf, FaPlus, FaTrashCan, FaTriangleExclamation, FaXmark,
} from "react-icons/fa6";
import type { BackgroundVerificationPersonRole } from "@/services/adminUser";
import type { AttendanceHistoryRow } from "@/services/attendanceHistory";
import { type CalculatedAttendanceStatus, type MonthCalendarCell, formatCalculatedStatusLabel } from "@/lib/attendanceRules";
import { attendanceRuleLabels } from "@/lib/attendancePolicy";
import { type RulesData, useEmployeePortal } from "@/lib/employeePortal";
import { AREA, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { DAY_STYLE } from "@/components/portal-dashboard/employee-portal/historyUi";
import { type AddressDraft, type BankInfoForm, type ReferenceEditForm, formatAssetFileSize, formatLabel, formatTime, formatWorkingTime } from "./employeeProfileLib";

/** Building blocks for one employee's profile. They follow My Info on the employee dashboard. */

export const TONE = {
  purple: "bg-[#ece5ff] text-[#5a34cb]", blue: "bg-[#deecfd] text-[#0b70e0]", green: "bg-[#d9f3e0] text-[#0a7f45]",
  orange: "bg-[#fee0c0] text-[#a84a00]", yellow: "bg-[#fdedbd] text-[#855400]", red: "bg-[#fdd9de] text-[#c4123b]", grey: "bg-[#e9e5f1] text-[#4a4d78]",
} as const;
export type Tone = keyof typeof TONE;

export const QUIET = "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#e0d6ea] bg-white/80 px-3.5 text-[13px] font-semibold text-[#23265a] transition hover:bg-white hover:text-[#5a34cb] disabled:opacity-60";
export const MINI = "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e0d6ea] bg-white px-2.5 text-[11.5px] font-semibold text-[#23265a] transition hover:border-[#5a34cb]/50 hover:text-[#5a34cb] disabled:opacity-60";
export const MINI_RED = "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#fdd9de] px-2.5 text-[11.5px] font-semibold text-[#b80f36] transition hover:bg-[#fbc6ce] disabled:opacity-60";
export const LINK = "inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5a34cb] hover:underline";
// 16px on phones, so iOS does not zoom into the field
export const INPUT = `${FIELD} max-sm:text-[16px]`;
export const TEXT = `${AREA} max-sm:text-[16px]`;

export function Fact({ icon, tone, label, value }: { icon: ReactNode; tone: Tone; label: string; value: ReactNode }) {
  const empty = value == null || value === "" || value === "—";
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2.5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${TONE[tone]}`} aria-hidden>{icon}</span>
      <div className="min-w-0">
        <dt className="text-[11.5px] leading-4 text-[#4a4d78]">{label}</dt>
        <dd className={`mt-0.5 text-[13px] leading-5 [overflow-wrap:anywhere] ${empty ? "font-medium text-[#5c5f82]" : "font-semibold"}`}>{empty ? "Not added" : value}</dd>
      </div>
    </div>
  );
}

/** One record in a list: icon or picture, two lines of text, a state on the right and buttons below. */
export function Row({ icon, tone = "purple", picture, title, sub, note, pill, actions }: {
  icon?: ReactNode; tone?: Tone; picture?: ReactNode; title: ReactNode; sub?: ReactNode; note?: ReactNode; pill?: ReactNode; actions?: ReactNode;
}) {
  return (
    <li className="min-w-0 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2.5">
      <div className="flex items-center gap-3">
        {picture ?? <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13px] ${TONE[tone]}`} aria-hidden>{icon}</span>}
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold leading-5 [overflow-wrap:anywhere]">{title}</p>
          {sub ? <p className="text-[11.5px] leading-[18px] text-[#4a4d78] [overflow-wrap:anywhere]">{sub}</p> : null}
        </div>
        {pill}
      </div>
      {note ? <p className="mt-2 rounded-lg bg-[#f6f2ff] px-2.5 py-1.5 text-[12px] leading-5 text-[#3b3f6b] [overflow-wrap:anywhere]">{note}</p> : null}
      {actions ? <div className="mt-2.5 flex flex-wrap gap-1.5">{actions}</div> : null}
    </li>
  );
}

export function Pill({ value, tone }: { value: unknown; tone?: Tone }) {
  const t = String(value ?? "").toLowerCase();
  const auto: Tone = /reject|fail|damaged|lost|absent/.test(t) ? "red" : /pending|unable/.test(t) ? "orange" : /progress/.test(t) ? "purple"
    : /inactive|returned|cancel/.test(t) ? "grey" : /approved|verified|active|assigned|resolved|completed|present/.test(t) ? "green" : "grey";
  return <span className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-[18px] ${TONE[tone ?? auto]}`}>{formatLabel(value)}</span>;
}

/** Shown in place of an empty list, and opens the form that fills it. */
export function AddTile({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[#cdbff5] bg-[#f6f2ff] p-3.5 text-left transition hover:border-[#5a34cb] active:scale-[0.99]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#5a34cb] text-[15px] text-white" aria-hidden>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-5">{title}</span>
        <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{text}</span>
      </span>
      <FaPlus className="shrink-0 text-[13px] text-[#5a34cb]" aria-hidden />
    </button>
  );
}

export function Notice({ done, error, onClear }: { done?: string | null; error?: string | null; onClear?: () => void }) {
  if (!done && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={`mb-3 flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12px] leading-5 ${error ? "bg-[#fdd9de] text-[#a50e30]" : "bg-[#d9f3e0] text-[#0a6b3b]"}`}>
      {error ? <FaTriangleExclamation className="shrink-0" aria-hidden /> : <FaCheck className="shrink-0" aria-hidden />}
      <span className="min-w-0 flex-1">{error ?? done}</span>
      {onClear && !error ? <button type="button" onClick={onClear} aria-label="Dismiss" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg hover:bg-white/50"><FaXmark aria-hidden /></button> : null}
    </p>
  );
}

export function Loading({ rows = 2 }: { rows?: number }) {
  return <div className="space-y-2" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-[54px] animate-pulse rounded-xl bg-[#efe8f3]" />)}</div>;
}

export function Field({ label, required, hint, full, children }: { label: string; required?: boolean; hint?: string; full?: boolean; children: ReactNode }) {
  return (
    <label className={`block min-w-0 ${full ? "sm:col-span-2" : ""}`}>
      <span className={LABEL}>{label}{required ? <span className="text-[#c4123b]"> *</span> : null}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11.5px] leading-4 text-[#5c5f82]">{hint}</span> : null}
    </label>
  );
}

/** One file, with a small preview for pictures. */
export function FileField({ label, required, hint, file, onPick, webp, disabled }: {
  label: string; required?: boolean; hint?: string; file: File | null | undefined; onPick: (f: File | null) => void; webp?: boolean; disabled?: boolean;
}) {
  const preview = useMemo(() => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}{required ? <span className="text-[#c4123b]"> *</span> : null}</p>
      <div className={`flex items-center gap-2 rounded-xl border border-dashed p-2 transition focus-within:ring-2 focus-within:ring-[#6b42e0]/30 ${file ? "border-[#a9dcb9] bg-[#eef9f0]" : "border-[#cdbff5] bg-[#f6f2ff] hover:border-[#5a34cb]"}`}>
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
          {preview ? <img src={preview} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
            : <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[14px] ${file ? TONE.red : TONE.purple}`} aria-hidden>{file ? <FaFilePdf /> : <FaFileArrowUp />}</span>}
          <span className="min-w-0">
            <span className="block truncate text-[12.5px] font-semibold leading-5">{file ? file.name : "Choose a file"}</span>
            <span className="block text-[11.5px] leading-4 text-[#4a4d78]">{file ? formatAssetFileSize(file.size) : hint ?? "Image or PDF, up to 5 MB"}</span>
          </span>
          <input type="file" aria-label={label} disabled={disabled} accept={`image/png,image/jpeg,image/jpg,${webp ? "image/webp," : ""}application/pdf`} className="sr-only"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }} />
        </label>
        {file ? <button type="button" disabled={disabled} onClick={() => onPick(null)} aria-label={`Remove ${file.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] text-[#b80f36] hover:bg-[#fdd9de]"><FaTrashCan aria-hidden /></button> : null}
      </div>
    </div>
  );
}

/** Choose one item from a list, used for shifts and office IPs. */
export function PickList({ label, value, onChange, options }: { label: string; value: string; onChange: (id: string) => void; options: { id: string; title: string; sub: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-2">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)}
            className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${on ? "border-[#5a34cb] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white hover:border-[#5a34cb]/50"}`}>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${on ? "bg-[#5a34cb] text-white" : "border-2 border-[#d5cbe6]"}`} aria-hidden>{on ? <FaCheck /> : null}</span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold leading-5 [overflow-wrap:anywhere]">{o.title}</span>
              <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{o.sub}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function AddressForm({ draft, disabled = false, onChange }: { draft: AddressDraft; disabled?: boolean; onChange: (field: keyof AddressDraft, value: string | boolean) => void }) {
  const fields: [keyof AddressDraft, string, number][] = [
    ["house_number", "House no.", 100], ["street", "Street", 255], ["city", "City", 100], ["district", "District", 100], ["state", "State", 100], ["country", "Country", 100], ["zip_code", "PIN / ZIP", 20],
  ];
  return (
    <fieldset disabled={disabled} className="min-w-0 rounded-2xl border border-[#e9e0ee] bg-white/70 p-3.5 disabled:opacity-70">
      <legend className="px-1.5 text-[13px] font-bold">{formatLabel(draft.address_type)} address</legend>
      <div className="grid gap-3 min-[420px]:grid-cols-2">
        {fields.map(([id, label, max]) => <Field key={id} label={label} required><input value={String(draft[id])} maxLength={max} onChange={(e) => onChange(id, e.target.value)} className={INPUT} /></Field>)}
        <label className="flex items-center gap-2.5 self-end pb-2.5 text-[12.5px] font-medium">
          <input type="checkbox" checked={draft.is_from_village} onChange={(e) => onChange("is_from_village", e.target.checked)} className="h-4 w-4 accent-[#5a34cb]" /> From a village
        </label>
        {draft.is_from_village ? <Field label="Village name" required full><input value={draft.village_name} maxLength={255} onChange={(e) => onChange("village_name", e.target.value)} className={INPUT} /></Field> : null}
      </div>
    </fieldset>
  );
}

export function BankFields({ form, onChange }: { form: BankInfoForm; onChange: (patch: Partial<BankInfoForm>) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Account holder name" required full><input value={form.account_holder_name} onChange={(e) => onChange({ account_holder_name: e.target.value })} className={INPUT} /></Field>
      <Field label="Bank name" required><input value={form.bank_name} onChange={(e) => onChange({ bank_name: e.target.value })} className={INPUT} /></Field>
      <Field label="Branch" required><input value={form.bank_branch} onChange={(e) => onChange({ bank_branch: e.target.value })} className={INPUT} /></Field>
      <Field label="Account number" required full><input value={form.account_number} inputMode="numeric" onChange={(e) => onChange({ account_number: e.target.value })} className={INPUT} /></Field>
      <Field label="IFSC code" required><input value={form.ifsc_code} maxLength={11} onChange={(e) => onChange({ ifsc_code: e.target.value.toUpperCase() })} className={INPUT} /></Field>
      <Field label="UAN number"><input value={form.uan_number} onChange={(e) => onChange({ uan_number: e.target.value })} className={INPUT} /></Field>
    </div>
  );
}

export function ReferenceFields({ form, onChange }: { form: ReferenceEditForm; onChange: (patch: Partial<ReferenceEditForm>) => void }) {
  const input = (id: Exclude<keyof ReferenceEditForm, "person_role">, type = "text") => <input type={type} value={form[id]} onChange={(e) => onChange({ [id]: e.target.value })} className={INPUT} />;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Previous company" required full>{input("previous_company_name")}</Field>
      <Field label="Company email">{input("company_email", "email")}</Field>
      <Field label="Employee code there">{input("employee_code")}</Field>
      <Field label="Designation" full>{input("designation")}</Field>
      <Field label="Worked from">{input("employment_start_date", "date")}</Field>
      <Field label="Worked until">{input("employment_end_date", "date")}</Field>
      <Field label="Contact person" required>{input("person_name")}</Field>
      <Field label="Contact's role" required>
        <select value={form.person_role} onChange={(e) => onChange({ person_role: e.target.value as BackgroundVerificationPersonRole })} className={INPUT}>
          <option value="hr">HR</option><option value="reporting_manager">Reporting manager</option>
        </select>
      </Field>
      <Field label="Phone" required>{input("person_contact_number1", "tel")}</Field>
      <Field label="Second phone">{input("person_contact_number2", "tel")}</Field>
      <Field label="Contact email" required full>{input("person_contact_email", "email")}</Field>
    </div>
  );
}

type Kind = keyof typeof DAY_STYLE;
const KIND: Record<CalculatedAttendanceStatus, Kind> = {
  present: "present", present_full_day: "present", late: "late", half_day: "half_day", short_leave: "half_day", on_leave: "leave", absent: "absent", weekly_off: "weekly_off", holiday: "holiday", future: "upcoming",
};
const kindOf = (s: string | undefined): Kind => KIND[s as CalculatedAttendanceStatus] ?? "none";
const LEGEND: Kind[] = ["present", "late", "half_day", "leave", "absent", "weekly_off", "holiday"];

export function MonthCalendar({ year, month, cells, selected, onSelect, onMonth }: {
  year: number; month: number; cells: MonthCalendarCell[]; selected: number | null; onSelect: (day: number) => void; onMonth: (month: number, year: number) => void;
}) {
  const now = new Date();
  const thisYear = now.getFullYear(), thisMonth = now.getMonth() + 1;
  const isNow = year === thisYear && month === thisMonth;
  const last = year > thisYear || (year === thisYear && month >= thisMonth);
  const step = (by: number) => { const d = new Date(year, month - 1 + by, 1); onMonth(d.getMonth() + 1, d.getFullYear()); };
  const years = [...new Set([year, ...Array.from({ length: 5 }, (_, i) => thisYear - i)])].sort((a, b) => b - a);
  const select = "h-9 rounded-xl border border-[#e0d6ea] bg-white/80 px-2.5 text-[13px] font-semibold outline-none focus:border-[#6b42e0] max-sm:text-[16px]";
  return (
    <div className="@container">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" onClick={() => step(-1)} aria-label="Previous month" className={`${QUIET} w-9 shrink-0 px-0!`}><FaChevronLeft aria-hidden /></button>
        <div className="flex min-w-0 gap-2">
          <select value={month} aria-label="Month" onChange={(e) => onMonth(Number(e.target.value), year)} className={select}>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1} disabled={year === thisYear && i + 1 > thisMonth}>{new Date(2000, i, 1).toLocaleDateString("en-IN", { month: "long" })}</option>)}
          </select>
          <select value={year} aria-label="Year" onChange={(e) => { const y = Number(e.target.value); onMonth(y === thisYear ? Math.min(month, thisMonth) : month, y); }} className={select}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button type="button" onClick={() => step(1)} disabled={last} aria-label="Next month" className={`${QUIET} w-9 shrink-0 px-0!`}><FaChevronRight aria-hidden /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pb-0.5 text-center text-[11px] font-semibold uppercase leading-4 text-[#4a4d78]">{d}</span>)}
        {Array.from({ length: (new Date(year, month - 1, 1).getDay() + 6) % 7 }, (_, i) => <span key={`lead-${i}`} aria-hidden />)}
        {cells.filter((c) => c.day != null).map((c) => {
          const day = c.day as number, today = isNow && day === now.getDate();
          // someone who has not punched in yet today is not absent
          const kind: Kind = today && c.status === "absent" ? "today" : kindOf(c.status);
          const s = DAY_STYLE[kind], label = kind === "today" || kind === "absent" || kind === "none" ? s.label : formatCalculatedStatusLabel(c.status);
          return (
            <button key={day} type="button" onClick={() => onSelect(day)} disabled={kind === "upcoming"} aria-pressed={selected === day} aria-label={`${day}, ${label}`} title={label}
              className={`flex h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border transition focus-visible:outline-2 focus-visible:outline-[#5a34cb] enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_5px_12px_rgba(88,70,140,0.18)] @min-[480px]:h-[52px] ${s.cell} ${selected === day ? "ring-2 ring-[#5a34cb]" : today ? "ring-1 ring-[#5a34cb]" : ""}`}>
              <span className={`text-[12.5px] font-bold leading-4 tabular-nums ${kind === "upcoming" ? "text-[#5c5f82]" : ""}`}>{day}</span>
              {kind !== "upcoming" ? <span className={`text-[10px] leading-3 @min-[560px]:hidden ${s.text}`} aria-hidden>{s.icon}</span> : null}
              {kind !== "upcoming" ? <span className={`hidden max-w-full truncate px-1 text-[11px] font-semibold leading-4 @min-[560px]:block ${s.text}`} aria-hidden>{kind === "present" ? "Present" : label}</span> : null}
            </button>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[11.5px] text-[#4a4d78] @min-[560px]:hidden">
        {LEGEND.map((k) => <li key={k} className="inline-flex items-center gap-1.5"><span className={`text-[10px] ${DAY_STYLE[k].text}`} aria-hidden>{DAY_STYLE[k].icon}</span>{DAY_STYLE[k].label}</li>)}
      </ul>
    </div>
  );
}

export function DayRecord({ row, status }: { row: AttendanceHistoryRow; status: string }) {
  const date = new Date(String(row.attendance_date || row.attendance_history));
  // still at work: the day is judged after the last punch
  const working = !row.check_out && Boolean(row.check_in) && date.toDateString() === new Date().toDateString();
  const kind: Kind = working ? "today" : kindOf(status);
  const s = DAY_STYLE[kind];
  return (
    <li className="flex items-center gap-3 rounded-xl border border-[#e9e0ee] bg-white/60 p-1.5 pr-3">
      <span className={`flex h-[42px] w-[44px] shrink-0 flex-col items-center justify-center rounded-xl border ${s.cell}`}>
        <span className="text-[14px] font-bold leading-5 tabular-nums">{date.getDate()}</span>
        <span className="text-[10.5px] font-semibold uppercase leading-3 text-[#4a4d78]">{date.toLocaleDateString("en-IN", { weekday: "short" })}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-1.5 text-[12.5px] font-semibold leading-5 ${s.text}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{working ? "At work today" : kind === "none" || kind === "absent" ? s.label : formatCalculatedStatusLabel(status)}</p>
        <p className="text-[11.5px] leading-[18px] tabular-nums text-[#23265a]">In {formatTime(row.check_in)} · {working ? "Not out yet" : `Out ${formatTime(row.check_out)}`}</p>
      </div>
      {working ? null : <span className="shrink-0 text-[12.5px] font-bold tabular-nums">{formatWorkingTime(row.working_time)}</span>}
    </li>
  );
}

/** The company's own attendance rules, closed until asked for. */
export function AttendanceRules({ orgId }: { orgId: string }) {
  const { data } = useEmployeePortal<RulesData>(orgId, "rules");
  const when = { in: "Punch in, ", out: "Punch out, ", half_leave: "", month: "" };
  return (
    <details className="mt-3 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2.5 text-[12px]">
      <summary className="cursor-pointer font-semibold text-[#5a34cb]"><FaCircleInfo className="mr-1.5 inline" aria-hidden />How days are counted</summary>
      <dl className="mt-2 space-y-1.5">
        {attendanceRuleLabels(data?.policy).map((r) => (
          <div key={`${r.group}${r.label}`} className="leading-5"><dt className="inline font-semibold">{r.group ? when[r.group] : ""}{r.label}: </dt><dd className="inline text-[#4a4d78]">{r.value}</dd></div>
        ))}
      </dl>
    </details>
  );
}

export type ActivityItem = { key: string; title: string; text: string; time: number; when: string; icon: ReactNode; tone: Tone };
