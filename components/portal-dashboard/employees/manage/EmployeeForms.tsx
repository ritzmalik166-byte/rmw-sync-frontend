"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FaBoxOpen, FaCalendarPlus, FaCheck, FaFileArrowUp, FaPlus, FaTrashCan, FaUserPen, FaUserShield } from "react-icons/fa6";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { assetType, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { allocationDateFromMonthValue, defaultAllocationDate, formatAllocationDateLabel, isLastDayOfMonthYmd, minAllocationMonthValue, monthValueFromAllocationDate } from "@/lib/leaveScheduleDate";
import {
  EMPLOYEE_ASSET_TYPES, getOrganizationRoles, updateUserDetails, updateUserRoleAssignment, uploadEmployeeAssetsBatch, uploadEmployeeDocuments,
  type EmployeeOnboardingDocumentField, type OrgRoleRow, type OrgUserRow,
} from "@/services/adminUser";
import { getLeaveTypesForEmployee, leaveOnboardEmployee, type AllocationFrequency, type LeaveTypeRow } from "@/services/leaveManagement";
import { FormFooter, FormPanel, Spinner, Star, type FormProps } from "./employeesUi";

const PASSWORD_MIN = 8;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

/** Runs a save: checks the sign-in, shows the error, and blocks a second click meanwhile. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(run: (token: string) => Promise<void>) {
    const token = localStorage.getItem("token");
    if (!token) return setError("You are not signed in.");
    setBusy(true);
    setError(null);
    try {
      await run(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, save };
}

export function Field({ label, required = false, hint, className = "", children }: { label: string; required?: boolean; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className={LABEL}>{label}{required ? <Star /> : null}</span>
      {children}
      {hint ? <span className="mt-1 block text-[12.5px] leading-[18px] text-[#4a4d78]">{hint}</span> : null}
    </label>
  );
}

export function Actions({ busy, onClose, label, icon, disabled = false, cancelLabel = "Cancel" }: { busy: boolean; onClose?: () => void; label: string; icon: ReactNode; disabled?: boolean; cancelLabel?: string }) {
  return (
    <FormFooter>
      {onClose ? <button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>{cancelLabel}</button> : null}
      <button type="submit" className={BTN.primary} disabled={busy || disabled}>{busy ? <Spinner /> : icon}{label}</button>
    </FormFooter>
  );
}

export function EditPersonForm({ orgId, person, row, onClose, onDone }: FormProps & { row: OrgUserRow }) {
  const [f, setF] = useState({ name: String(row.user_name ?? ""), email: String(row.user_email ?? ""), phone: String(row.user_phone ?? "").trim(), password: "", confirm: "" });
  const { busy, error, setError, save } = useSave();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (f.password && f.password.length < PASSWORD_MIN) return setError(`The password must be at least ${PASSWORD_MIN} characters.`);
    if (f.password && f.password !== f.confirm) return setError("The two passwords do not match.");
    void save(async (token) => {
      await updateUserDetails(token, { user_id: person.id, org_id: orgId, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), ...(f.password ? { password: f.password } : {}) });
      onDone(`${f.name.trim()}'s details are saved.`, true);
    });
  }
  return (
    <FormPanel icon={<FaUserPen />} title="Edit details" subtitle={`${person.name} · ${person.code}`} busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Field label="Name" required><input className={FIELD} value={f.name} onChange={set("name")} required disabled={busy} /></Field>
          <Field label="Email" required><input type="email" className={FIELD} value={f.email} onChange={set("email")} required disabled={busy} /></Field>
          <Field label="Phone"><input type="tel" className={FIELD} value={f.phone} onChange={set("phone")} disabled={busy} /></Field>
          <Field label="New password" hint="Leave empty to keep the current one."><input type="password" autoComplete="new-password" className={FIELD} value={f.password} onChange={set("password")} disabled={busy} /></Field>
          {f.password ? <Field label="Repeat new password" required><input type="password" autoComplete="new-password" className={FIELD} value={f.confirm} onChange={set("confirm")} disabled={busy} /></Field> : null}
        </div>
        <Actions busy={busy} onClose={onClose} label="Save details" icon={<FaCheck aria-hidden />} />
      </form>
    </FormPanel>
  );
}

export function RoleForm({ orgId, person, row, viewerRole, onClose, onDone }: FormProps & { row: OrgUserRow; viewerRole: string }) {
  const current = String(row.role_id ?? "");
  const [roles, setRoles] = useState<OrgRoleRow[] | null>(null);
  const [picked, setPicked] = useState(current);
  const { busy, error, setError, save } = useSave();
  useEffect(() => {
    let cancelled = false;
    getOrganizationRoles(localStorage.getItem("token") ?? "", orgId)
      .then((list) => !cancelled && setRoles(list))
      .catch((e: unknown) => { if (!cancelled) { setRoles([]); setError(e instanceof Error ? e.message : "Could not load the roles."); } });
    return () => { cancelled = true; };
  }, [orgId, setError]);
  function submit(e: FormEvent) {
    e.preventDefault();
    // HR updates the role assignment itself, admins the role
    const previous = Number(viewerRole === "hr" ? (row.user_role_assignment_id ?? row.role_id) : row.role_id);
    if (Number.isNaN(previous)) return setError("Could not find this person's current role.");
    const label = roleName(roles?.find((r) => String(r.id) === picked)?.role_name);
    void save(async (token) => {
      await updateUserRoleAssignment(token, { user_id: person.id, organization_id: orgId, new_role_id: Number(picked), previous_role_id: previous });
      onDone(`${person.name} is now ${label}.`, true);
    });
  }
  return (
    <FormPanel icon={<FaUserShield />} title="Change role" subtitle={`${person.name} · now ${person.role}`} busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <fieldset disabled={busy}>
          <legend className={LABEL}>Choose the new role</legend>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
            {roles === null ? [0, 1, 2, 3, 4].map((i) => <span key={i} className="h-[54px] animate-pulse rounded-2xl bg-[#efe8f3]" />) : roles.map((r) => {
              const id = String(r.id), on = picked === id;
              return (
                <button key={id} type="button" aria-pressed={on} onClick={() => setPicked(id)}
                  className={`flex min-h-[54px] min-w-0 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition ${on ? "border-[#6b42e0] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/70 hover:border-[#5a34cb]/50"}`}>
                  <span className="min-w-0"><span className="block break-words text-[14px] font-semibold leading-5">{roleName(r.role_name)}</span>{id === current ? <span className="block text-[12px] leading-4 text-[#4a4d78]">Current role</span> : null}</span>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${on ? "bg-[#5a34cb] text-white" : "border-2 border-[#d5cbe6] bg-white"}`} aria-hidden>{on ? <FaCheck /> : null}</span>
                </button>
              );
            })}
          </div>
          {roles?.length === 0 && !error ? <p className="text-[13.5px] text-[#4a4d78]">No roles yet. Add them in Settings → Roles.</p> : null}
        </fieldset>
        <Actions busy={busy} onClose={onClose} label="Change role" icon={<FaCheck aria-hidden />} disabled={!picked || picked === current} />
      </form>
    </FormPanel>
  );
}

export function roleName(role: string | null | undefined) {
  const r = (role ?? "").trim().toLowerCase();
  if (!r) return "—";
  return r === "hr" ? "HR" : r.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Same field names as onboarding. */
const DOCS: { field: EmployeeOnboardingDocumentField; label: string }[] = [
  { field: "user_image", label: "Photo" }, { field: "user_passport_photo", label: "Passport-size photo" }, { field: "user_pan_card", label: "PAN card" },
  { field: "user_aadhar_front", label: "Aadhaar, front" }, { field: "user_aadhar_back", label: "Aadhaar, back" }, { field: "user_passbook", label: "Bank passbook" },
];

/** One file to attach, with a small preview once it is chosen. */
export function FileField({ label, hint = "Choose a file, up to 5 MB", required = false, accept, file, disabled, onPick, onProblem, types }: {
  label: string; hint?: string; required?: boolean; accept: string; file: File | null | undefined; disabled: boolean; types: RegExp; onPick: (f: File | null) => void; onProblem: (m: string | null) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  function change(f: File | null) {
    if (url) URL.revokeObjectURL(url);
    setUrl(f ? URL.createObjectURL(f) : null);
    onPick(f);
  }
  const small = "relative z-10 text-[12.5px] font-semibold hover:underline";
  return (
    <div className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3 transition focus-within:outline-2 focus-within:outline-[#5a34cb] ${file ? "border-[#bfe6cb] bg-[#eaf8ec]" : "border-dashed border-[#cdbfe6] bg-white/60 hover:border-[#5a34cb] hover:bg-[#f6f2ff]"}`}>
      {file && url && file.type.startsWith("image/") ? <img src={url} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-white object-cover" /> : (
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[18px] ${file ? "bg-[#0b9a55] text-white" : "bg-[#ece5ff] text-[#5a34cb]"}`} aria-hidden>{file ? <FaCheck /> : <FaFileArrowUp />}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold leading-5">{label}{required ? <Star /> : null}</p>
        <p className="truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{file ? file.name : hint}</p>
        {file ? <p className="flex gap-3">{url ? <a href={url} target="_blank" rel="noreferrer" className={`${small} text-[#5a34cb]`}>View</a> : null}<button type="button" disabled={disabled} onClick={() => change(null)} className={`${small} text-[#b80f36]`}>Remove</button></p> : null}
      </div>
      <input type="file" aria-label={label} accept={accept} disabled={disabled} className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        const problem = f.size > MAX_FILE_BYTES ? `${label}: the file must be 5 MB or smaller.` : !types.test(f.type) ? `${label}: this type of file can't be used.` : null;
        onProblem(problem);
        if (!problem) change(f);
      }} />
    </div>
  );
}

export function DocumentsForm({ orgId, person, onClose, onDone }: FormProps) {
  const [files, setFiles] = useState<Partial<Record<EmployeeOnboardingDocumentField, File>>>({});
  const { busy, error, setError, save } = useSave();
  const added = DOCS.filter((d) => files[d.field]).length;
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!added) return setError("Choose at least one file.");
    void save(async (token) => {
      await uploadEmployeeDocuments(token, { org_id: orgId, employee_user_id: person.id, files });
      onDone(`Documents uploaded for ${person.name}.`, true);
    });
  }
  return (
    <FormPanel icon={<FaFileArrowUp />} title="Add documents" subtitle={`${person.name} · ${added ? `${added} file${added === 1 ? "" : "s"} chosen` : "add one or more files"}`} busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {DOCS.map((d) => (
            <FileField key={d.field} label={d.label} accept="image/png,image/jpeg,application/pdf" types={/^(image\/(png|jpeg)|application\/pdf)$/} file={files[d.field]} disabled={busy} onProblem={setError}
              onPick={(f) => setFiles((p) => { const next = { ...p }; if (f) next[d.field] = f; else delete next[d.field]; return next; })} />
          ))}
        </div>
        <p className="text-[13px] text-[#4a4d78]">PNG, JPG or PDF. The files are kept in this person&apos;s documents; a photo added here does not change their profile picture.</p>
        <Actions busy={busy} onClose={onClose} label="Upload documents" icon={<FaFileArrowUp aria-hidden />} />
      </form>
    </FormPanel>
  );
}

const FREQUENCIES: { id: AllocationFrequency; label: string }[] = [
  { id: "monthly", label: "Every month" }, { id: "quarterly", label: "Every 3 months" }, { id: "half_yearly", label: "Every 6 months" }, { id: "yearly", label: "Every year" },
];
type Save = ReturnType<typeof useSave>;
type BodyProps = { orgId: number; personId: string; save: Save; onCancel: () => void; cancelLabel?: string; submitLabel?: string };

const newSchedule = () => ({ key: uid(), type: "", frequency: "monthly" as AllocationFrequency, days: "1", carry: false, maxCarry: "0", first: defaultAllocationDate() });
type Schedule = ReturnType<typeof newSchedule>;
const wholeFrom = (v: string, min: number) => v.trim() !== "" && Number.isInteger(Number(v)) && Number(v) >= min;

export function RowCard({ title, onRemove, busy, children }: { title: string; onRemove?: () => void; busy: boolean; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#e9e0ee] bg-white/60 p-3.5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[14.5px] font-bold">{title}</h3>
        {onRemove ? <button type="button" onClick={onRemove} disabled={busy} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#b80f36] hover:underline"><FaTrashCan aria-hidden /> Remove</button> : null}
      </div>
      {children}
    </div>
  );
}

export const AddRow = ({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: ReactNode }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#b9a5ee] bg-[#f6f2ff] text-[13.5px] font-semibold text-[#5a34cb] transition hover:bg-[#ece5ff] disabled:opacity-50"><FaPlus aria-hidden />{children}</button>
);

export function ScheduleLeaveForm({ orgId, person, leaveTypesHref, onClose, onDone }: FormProps & { leaveTypesHref?: string }) {
  const save = useSave();
  return (
    <FormPanel icon={<FaCalendarPlus />} title="Schedule leave" subtitle={`Add leave days to ${person.name}'s balance automatically`} busy={save.busy} onClose={onClose}>
      <ScheduleLeaveFields orgId={orgId} personId={person.id} save={save} leaveTypesHref={leaveTypesHref} onCancel={onClose} onSaved={(message) => onDone(message ?? `Leave schedule saved for ${person.name}.`)} />
    </FormPanel>
  );
}

export function ScheduleLeaveFields({ orgId, personId, leaveTypesHref, save: { busy, error, setError, save }, onCancel, cancelLabel, submitLabel = "Save schedule", onSaved }: BodyProps & { leaveTypesHref?: string; onSaved: (message?: string) => void }) {
  const [types, setTypes] = useState<LeaveTypeRow[] | null>(null);
  const [rows, setRows] = useState<Schedule[]>(() => [newSchedule()]);
  useEffect(() => {
    let cancelled = false;
    getLeaveTypesForEmployee(localStorage.getItem("token") ?? "", orgId)
      .then((list) => !cancelled && setTypes(list))
      .catch((e: unknown) => { if (!cancelled) { setTypes([]); setError(e instanceof Error ? e.message : "Could not load the leave types."); } });
    return () => { cancelled = true; };
  }, [orgId, setError]);
  const patch = (key: string, p: Partial<Schedule>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));
  function submit(e: FormEvent) {
    e.preventDefault();
    for (const r of rows) {
      if (!r.type) return setError("Choose a leave type.");
      if (!wholeFrom(r.days, 1)) return setError("Days each time must be a whole number, 1 or more.");
      if (!isLastDayOfMonthYmd(r.first)) return setError("Choose the first month.");
      if (r.carry && !wholeFrom(r.maxCarry, 0)) return setError("The carry-forward limit must be a whole number, 0 or more.");
    }
    if (new Set(rows.map((r) => r.type)).size !== rows.length) return setError("Each leave type can be added only once.");
    void save(async (token) => {
      const res = await leaveOnboardEmployee(token, {
        org_id: orgId, employee_id: personId,
        leave_assign_info: rows.map((r) => ({
          leave_type_id: Number(r.type), allocation_frequency: r.frequency, leaves_per_cycle: Number(r.days), carry_forward: r.carry, next_allocation_date: r.first,
          ...(r.carry ? { max_carry_forward: Number(r.maxCarry) } : {}),
        })),
      });
      onSaved(res.message);
    });
  }
  return (
    <div className="space-y-4">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {types === null ? <div className="h-[150px] animate-pulse rounded-2xl bg-[#efe8f3]" aria-busy="true" /> : !types.length ? (
        <>{error ? null : <p className="rounded-2xl border border-dashed border-[#ddd3e2] py-8 text-center text-[14px] text-[#4a4d78]">There are no leave types yet. {leaveTypesHref ? <Link href={leaveTypesHref} className="font-semibold text-[#5a34cb] hover:underline">Add a leave type</Link> : null}</p>}<FormFooter><button type="button" className={BTN.plain} onClick={onCancel}>{cancelLabel ?? "Close"}</button></FormFooter></>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {rows.map((r, i) => (
            <RowCard key={r.key} title={rows.length > 1 ? `Leave ${i + 1}` : "Leave"} busy={busy} onRemove={rows.length > 1 ? () => setRows((all) => all.filter((x) => x.key !== r.key)) : undefined}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="Leave type" required>
                  <select className={FIELD} value={r.type} disabled={busy} onChange={(e) => patch(r.key, { type: e.target.value })}>
                    <option value="">Choose</option>
                    {types.map((t) => <option key={t.id} value={String(t.id)} disabled={rows.some((x) => x.key !== r.key && x.type === String(t.id))}>{t.leave_type_name}</option>)}
                  </select>
                </Field>
                <Field label="How often" required>
                  <select className={FIELD} value={r.frequency} disabled={busy} onChange={(e) => patch(r.key, { frequency: e.target.value as AllocationFrequency })}>{FREQUENCIES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
                </Field>
                <Field label="Days each time" required><input type="number" min={1} step={1} className={FIELD} value={r.days} disabled={busy} onChange={(e) => patch(r.key, { days: e.target.value })} /></Field>
                <Field label="First month" required hint={`Added on ${formatAllocationDateLabel(r.first)}`}>
                  <input type="month" className={FIELD} min={minAllocationMonthValue()} value={monthValueFromAllocationDate(r.first)} disabled={busy}
                    onChange={(e) => { const next = allocationDateFromMonthValue(e.target.value); if (next) patch(r.key, { first: next }); }} />
                </Field>
              </div>
              <div className="mt-3.5 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium"><input type="checkbox" className="h-4 w-4 cursor-pointer accent-[#5a34cb]" checked={r.carry} disabled={busy} onChange={(e) => patch(r.key, { carry: e.target.checked })} /> Carry unused days forward</label>
                {r.carry ? <label className="flex items-center gap-2 text-[13.5px]">up to <input type="number" min={0} step={1} aria-label="Most days to carry forward" className={`${FIELD} w-20!`} value={r.maxCarry} disabled={busy} onChange={(e) => patch(r.key, { maxCarry: e.target.value })} /> days</label> : null}
              </div>
            </RowCard>
          ))}
          {rows.length < types.length ? <AddRow disabled={busy} onClick={() => setRows((all) => [...all, newSchedule()])}>Add another leave type</AddRow> : null}
          <Actions busy={busy} onClose={onCancel} cancelLabel={cancelLabel} label={submitLabel} icon={<FaCheck aria-hidden />} />
        </form>
      )}
    </div>
  );
}

const newAsset = () => ({ key: uid(), name: "", type: "laptop", serial: "", condition: "", given: "", notes: "", file: null as File | null });
type AssetDraft = ReturnType<typeof newAsset>;

export function AssignAssetsForm({ orgId, person, onClose, onDone }: FormProps) {
  const save = useSave();
  return (
    <FormPanel icon={<FaBoxOpen />} title="Assign assets" subtitle={`Laptops, phones and other equipment for ${person.name}`} busy={save.busy} onClose={onClose}>
      <AssignAssetsFields orgId={orgId} personId={person.id} save={save} onCancel={onClose} onSaved={(n) => onDone(`${n} asset${n === 1 ? "" : "s"} assigned to ${person.name}.`)} />
    </FormPanel>
  );
}

export function AssignAssetsFields({ orgId, personId, save: { busy, error, setError, save }, onCancel, cancelLabel, submitLabel = "Assign", onSaved }: BodyProps & { onSaved: (count: number) => void }) {
  const [rows, setRows] = useState<AssetDraft[]>(() => [newAsset()]);
  const patch = (key: string, p: Partial<AssetDraft>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (rows.some((r) => !r.name.trim())) return setError("Every asset needs a name.");
    void save(async (token) => {
      await uploadEmployeeAssetsBatch(token, {
        org_id: orgId,
        items: rows.map((r, i) => ({
          employee_id: personId, asset_name: r.name.trim(), asset_type: r.type, asset_summary: r.notes.trim() || null, handover_date_time: r.given || null,
          serial_number: r.serial.trim() || null, asset_condition: r.condition || null, image_field: `asset_image_${i}`, file: r.file,
        })),
      });
      onSaved(rows.length);
    });
  }
  return (
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {rows.map((r, i) => (
          <RowCard key={r.key} title={rows.length > 1 ? `Asset ${i + 1}` : "Asset"} busy={busy} onRemove={rows.length > 1 ? () => setRows((all) => all.filter((x) => x.key !== r.key)) : undefined}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Name" required className="xl:col-span-2"><input className={FIELD} maxLength={250} placeholder="e.g. Dell Latitude 5420" value={r.name} disabled={busy} onChange={(e) => patch(r.key, { name: e.target.value })} /></Field>
              <Field label="Type" required><select className={FIELD} value={r.type} disabled={busy} onChange={(e) => patch(r.key, { type: e.target.value })}>{EMPLOYEE_ASSET_TYPES.map((t) => <option key={t} value={t}>{assetType(t).label}</option>)}</select></Field>
              <Field label="Condition"><select className={FIELD} value={r.condition} disabled={busy} onChange={(e) => patch(r.key, { condition: e.target.value })}><option value="">Not set</option><option value="new">New</option><option value="good">Good</option><option value="fair">Fair</option></select></Field>
              <Field label="Serial number"><input className={FIELD} maxLength={120} value={r.serial} disabled={busy} onChange={(e) => patch(r.key, { serial: e.target.value })} /></Field>
              <Field label="Given on"><input type="datetime-local" className={FIELD} value={r.given} disabled={busy} onChange={(e) => patch(r.key, { given: e.target.value })} /></Field>
              <Field label="Notes" className="sm:col-span-2"><input className={FIELD} maxLength={600} placeholder="Colour, what comes with it…" value={r.notes} disabled={busy} onChange={(e) => patch(r.key, { notes: e.target.value })} /></Field>
              <div className="sm:col-span-2 xl:col-span-4"><FileField label="Photo or receipt (optional)" accept="image/png,image/jpeg,image/webp,application/pdf" types={/^(image\/(png|jpeg|webp)|application\/pdf)$/} file={r.file} disabled={busy} onProblem={setError} onPick={(file) => patch(r.key, { file })} /></div>
            </div>
          </RowCard>
        ))}
        <AddRow disabled={busy} onClick={() => setRows((all) => [...all, newAsset()])}>Add another asset</AddRow>
        <Actions busy={busy} onClose={onCancel} cancelLabel={cancelLabel} label={submitLabel} icon={<FaCheck aria-hidden />} />
      </form>
  );
}
