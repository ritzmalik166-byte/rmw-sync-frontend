"use client";

import LastDate, { DUE_ERROR, dueIn, dueIso } from "@/components/portal-dashboard/documents/LastDate";
import { askForDocuments, fetchDocumentTypes } from "@/services/documentRequests";
import { useEffect, useState, type FormEvent } from "react";
import { FaArrowRight, FaCheck, FaEye, FaEyeSlash, FaFileArrowUp, FaUserPlus } from "react-icons/fa6";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import {
  addUserAddress, addUserExternalInformation, createEmployee, createUserBackgroundVerification, getOrganizationRoles, uploadEmployeeDocuments,
  type BackgroundVerificationInfoPayload, type BackgroundVerificationPersonRole, type EmployeeOnboardingDocumentField, type OrgRoleRow,
} from "@/services/adminUser";
import { Actions, AddRow, Field, FileField, roleName, RowCard, useSave } from "./EmployeeForms";

const PASSWORD_MIN = 8;
export type Hire = { id: string; name: string };
type StepProps = { orgId: number; hire: Hire; onNext: (message: string) => void; onSkip: () => void };

// ---------------------------------------------------------------- 1. account

function PasswordInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input type={show ? "text" : "password"} autoComplete="new-password" className={`${FIELD} pr-11!`} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
      <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={(e) => { e.preventDefault(); setShow((s) => !s); }} className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-hr-primary transition hover:bg-hr-fill">{show ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}</button>
    </span>
  );
}

export function AccountStep({ orgId, onCreated }: { orgId: number; onCreated: (hire: Hire) => void }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", code: "", role: "", password: "", confirm: "" });
  const [roles, setRoles] = useState<OrgRoleRow[] | null>(null);
  const { busy, error, setError, save } = useSave();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  useEffect(() => {
    let cancelled = false;
    getOrganizationRoles(localStorage.getItem("token") ?? "", orgId)
      .then((list) => {
        if (cancelled) return;
        setRoles(list);
        const usual = list.find((r) => String(r.role_name).trim().toLowerCase() === "employee");
        if (usual) setF((p) => ({ ...p, role: p.role || String(usual.id) }));
      })
      .catch((e: unknown) => { if (!cancelled) { setRoles([]); setError(e instanceof Error ? e.message : "Could not load the roles."); } });
    return () => { cancelled = true; };
  }, [orgId, setError]);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim()) return setError("Name and phone can't be empty.");
    if (!f.role) return setError("Choose a role.");
    if (f.password.length < PASSWORD_MIN) return setError(`The password must be at least ${PASSWORD_MIN} characters.`);
    if (f.password !== f.confirm) return setError("The two passwords do not match.");
    void save(async (token) => {
      const name = f.name.trim();
      const res = await createEmployee(token, {
        name, email: f.email.trim().toLowerCase(), password: f.password, phone: f.phone.trim(), user_role_id: Number(f.role), organization_id: orgId, emp_code: f.code.trim() || undefined,
      });
      const id = res.data?.user_id ?? res.user_id;
      if (!id) throw new Error("The account was created, but the next steps can't open. Find this person on the Employees page.");
      onCreated({ id: String(id), name });
    });
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Full name" required className="sm:col-span-2"><input className={FIELD} autoComplete="off" value={f.name} onChange={set("name")} required disabled={busy} /></Field>
        <Field label="Work email" required><input type="email" className={FIELD} autoComplete="off" value={f.email} onChange={set("email")} required disabled={busy} /></Field>
        <Field label="Phone" required><input type="tel" className={FIELD} autoComplete="off" value={f.phone} onChange={set("phone")} required disabled={busy} /></Field>
        <Field label="Employee code"><input className={FIELD} placeholder="e.g. CT120" autoComplete="off" value={f.code} onChange={(e) => setF((p) => ({ ...p, code: e.target.value.toUpperCase() }))} disabled={busy} /></Field>
        <Field label="Role" required>
          <select className={FIELD} value={f.role} onChange={set("role")} disabled={busy || !roles?.length}>
            <option value="">{roles === null ? "Loading…" : roles.length ? "Choose" : "No roles yet"}</option>
            {roles?.map((r) => <option key={r.id} value={String(r.id)}>{roleName(r.role_name)}</option>)}
          </select>
        </Field>
        <Field label="First password" required hint="At least 8 characters."><PasswordInput value={f.password} onChange={(v) => setF((p) => ({ ...p, password: v }))} disabled={busy} /></Field>
        <Field label="Repeat password" required><PasswordInput value={f.confirm} onChange={(v) => setF((p) => ({ ...p, confirm: v }))} disabled={busy} /></Field>
      </div>
      <Actions busy={busy} label="Create account" icon={<FaUserPlus aria-hidden />} />
    </form>
  );
}

// ---------------------------------------------------------------- 2. emergency contact

const RELATIONS = ["father", "mother", "brother", "sister", "grandfather", "grandmother", "son", "daughter", "wife", "husband"];

export function EmergencyStep({ orgId, hire, onNext }: StepProps) {
  const [f, setF] = useState({ name: "", phone: "", relation: "" });
  const { busy, error, setError, save } = useSave();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim()) return setError("Name and phone can't be empty.");
    void save(async (token) => {
      await addUserExternalInformation(token, { user_id: hire.id, org_id: orgId, emergency_contact_name: f.name.trim(), emergency_number: f.phone.trim(), relation_blood_line: f.relation });
      onNext("Emergency contact saved.");
    });
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Contact's full name" required className="sm:col-span-2 lg:col-span-1"><input className={FIELD} maxLength={150} value={f.name} required disabled={busy} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Phone" required><input type="tel" className={FIELD} maxLength={20} value={f.phone} required disabled={busy} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label={`Relation to ${hire.name}`} required>
          <select className={FIELD} value={f.relation} required disabled={busy} onChange={(e) => setF({ ...f, relation: e.target.value })}><option value="">Choose</option>{RELATIONS.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}</select>
        </Field>
      </div>
      <Actions busy={busy} label="Save and next" icon={<FaArrowRight aria-hidden />} />
    </form>
  );
}

// ---------------------------------------------------------------- 3. previous company

const newCompany = () => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, company: "", designation: "", code: "", from: "", to: "", companyEmail: "",
  person: "", role: "hr" as BackgroundVerificationPersonRole, phone: "", phone2: "", email: "",
});
type Company = ReturnType<typeof newCompany>;

const companyPayload = (r: Company): BackgroundVerificationInfoPayload => ({
  previous_company_name: r.company.trim(), person_name: r.person.trim(), person_role: r.role, person_contact_number1: r.phone.trim(), person_contact_email: r.email.trim(),
  ...(r.companyEmail.trim() ? { company_email: r.companyEmail.trim() } : {}), ...(r.code.trim() ? { employee_code: r.code.trim() } : {}), ...(r.designation.trim() ? { designation: r.designation.trim() } : {}),
  ...(r.from ? { employment_start_date: r.from } : {}), ...(r.to ? { employment_end_date: r.to } : {}), ...(r.phone2.trim() ? { person_contact_number2: r.phone2.trim() } : {}),
});

export function PreviousCompanyStep({ orgId, hire, onNext, onSkip }: StepProps) {
  const [rows, setRows] = useState<Company[]>(() => [newCompany()]);
  const { busy, error, setError, save } = useSave();
  const patch = (key: string, p: Partial<Company>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (rows.some((r) => !r.company.trim() || !r.person.trim() || !r.phone.trim())) return setError("Company, contact person and phone can't be empty.");
    if (rows.some((r) => r.from && r.to && r.to < r.from)) return setError("The last day can't be before the first day.");
    void save(async (token) => {
      const info = rows.map(companyPayload);
      await createUserBackgroundVerification(token, { org_id: orgId, employee_id: hire.id, background_verification_info: info.length === 1 ? info[0] : info });
      onNext("Previous company saved.");
    });
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {rows.map((r, i) => {
        const text = (k: "company" | "designation" | "code" | "companyEmail" | "person" | "phone" | "phone2" | "email", max: number, o: { type?: string; required?: boolean } = {}) => (
          <input type={o.type ?? "text"} required={o.required} maxLength={max} className={FIELD} value={r[k]} disabled={busy} onChange={(e) => patch(r.key, { [k]: e.target.value })} />
        );
        return (
          <RowCard key={r.key} title={rows.length > 1 ? `Company ${i + 1}` : "Company"} busy={busy} onRemove={rows.length > 1 ? () => setRows((all) => all.filter((x) => x.key !== r.key)) : undefined}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Company name" required className="sm:col-span-2">{text("company", 255, { required: true })}</Field>
              <Field label="Job title">{text("designation", 150)}</Field>
              <Field label="Employee code there">{text("code", 100)}</Field>
              <Field label="First day"><input type="date" className={FIELD} value={r.from} disabled={busy} onChange={(e) => patch(r.key, { from: e.target.value })} /></Field>
              <Field label="Last day"><input type="date" className={FIELD} min={r.from || undefined} value={r.to} disabled={busy} onChange={(e) => patch(r.key, { to: e.target.value })} /></Field>
              <Field label="Company email" className="sm:col-span-2">{text("companyEmail", 255, { type: "email" })}</Field>
            </div>
            <h4 className="mb-3 mt-5 border-t border-hr-line pt-4 text-[13px] font-semibold">Who can confirm this?</h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Name" required className="sm:col-span-2">{text("person", 250, { required: true })}</Field>
              <Field label="Their role" required><select className={FIELD} value={r.role} disabled={busy} onChange={(e) => patch(r.key, { role: e.target.value as BackgroundVerificationPersonRole })}><option value="hr">HR</option><option value="reporting_manager">Reporting manager</option></select></Field>
              <Field label="Phone" required>{text("phone", 20, { type: "tel", required: true })}</Field>
              <Field label="Email" required className="xl:col-span-3">{text("email", 255, { type: "email", required: true })}</Field>
              <Field label="Second phone">{text("phone2", 20, { type: "tel" })}</Field>
            </div>
          </RowCard>
        );
      })}
      <AddRow disabled={busy} onClick={() => setRows((all) => [...all, newCompany()])}>Add another company</AddRow>
      <Actions busy={busy} onClose={onSkip} cancelLabel="Skip, first job" label="Save and next" icon={<FaArrowRight aria-hidden />} />
    </form>
  );
}

// ---------------------------------------------------------------- 6. documents

const DOCS: { field: EmployeeOnboardingDocumentField; label: string; required?: boolean }[] = [
  { field: "user_passport_photo", label: "Passport-size photo", required: true }, { field: "user_aadhar_front", label: "Aadhaar, front", required: true }, { field: "user_aadhar_back", label: "Aadhaar, back", required: true },
  { field: "user_pan_card", label: "PAN card", required: true }, { field: "user_10th_marksheet", label: "10th marksheet", required: true }, { field: "user_12th_marksheet", label: "12th marksheet", required: true },
  { field: "user_higher_education_marksheet", label: "Degree or graduation", required: true }, { field: "user_other_certificate", label: "Diploma or certificate" }, { field: "user_appointment_letter", label: "Appointment or offer letter" },
  { field: "user_resignation_letter", label: "Old company resignation" }, { field: "user_previous_company_leaving_letter", label: "Old company relieving letter" }, { field: "user_other_document", label: "Any other document" },
];

export function DocumentsStep({ orgId, hire, onNext }: StepProps) {
  const [files, setFiles] = useState<Partial<Record<EmployeeOnboardingDocumentField, File>>>({});
  /** Already on the server, when a later part of saving failed. */
  const [sent, setSent] = useState<EmployeeOnboardingDocumentField[]>([]);
  const [later, setLater] = useState(false);
  const [due, setDue] = useState(() => dueIn(7));
  const { busy, error, setError, save } = useSave();
  const needed = DOCS.filter((d) => d.required), ready = needed.filter((d) => files[d.field] || sent.includes(d.field)).length;
  function submit(e: FormEvent) {
    e.preventDefault();
    const missing = needed.filter((d) => !files[d.field] && !sent.includes(d.field));
    if (missing.length && !later) return setError(`Still needed: ${missing.map((m) => m.label).join("; ")}. Or let ${hire.name} upload them later.`);
    const due_at = dueIso(due);
    if (missing.length && !due_at) return setError(DUE_ERROR);
    void save(async (token) => {
      const chosen = DOCS.filter((d) => files[d.field]).map((d) => d.field);
      if (chosen.length) {
        await uploadEmployeeDocuments(token, { org_id: orgId, employee_user_id: hire.id, files });
        setSent((s) => [...s, ...chosen]);
        setFiles({});
      }
      if (!missing.length) return onNext("Documents uploaded.");
      const types = await fetchDocumentTypes(orgId);
      const documents = types.filter((t) => t.files.some((f) => missing.some((m) => m.field === f.field))).map((t) => t.id);
      await askForDocuments(orgId, { user_ids: [Number(hire.id)], documents, due_at: due_at!, skip_existing: false });
      onNext(`${hire.name} was asked to upload the missing documents.`);
    });
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-hr-fill px-4 py-3 text-[12.5px]">
        <p><b className="font-semibold tabular-nums">{ready} of {needed.length}</b> needed files added</p>
        <p className="text-hr-muted">PNG, JPG, WebP or PDF, up to 5 MB each</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {DOCS.map((d) => (
          <FileField key={d.field} label={d.label} required={d.required} hint={d.required ? "Choose a file" : "Only if they have it"} accept="image/png,image/jpeg,image/webp,application/pdf" types={/^(image\/(png|jpeg|webp)|application\/pdf)$/} file={files[d.field]} disabled={busy} onProblem={setError}
            onPick={(f) => setFiles((p) => { const next = { ...p }; if (f) next[d.field] = f; else delete next[d.field]; return next; })} />
        ))}
      </div>
      {ready < needed.length ? (
        <div className="space-y-3 rounded-xl border border-hr-line bg-hr-subtle p-4">
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] font-semibold"><input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-hr-primary" checked={later} disabled={busy} onChange={(e) => { setLater(e.target.checked); setError(null); }} /><span>{hire.name} will upload the missing documents later<span className="block text-[12px] font-normal leading-[18px] text-hr-muted">They see a countdown on their home page. You are told when they upload, or when the last date passes.</span></span></label>
          {later ? <div className="max-w-[420px]"><LastDate value={due} onChange={setDue} disabled={busy} /></div> : null}
        </div>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Actions busy={busy} label={later && ready < needed.length ? "Ask them and continue" : "Upload and continue"} icon={<FaFileArrowUp aria-hidden />} />
    </form>
  );
}

// ---------------------------------------------------------------- 7. address

const emptyAddress = { house: "", street: "", city: "", district: "", state: "", country: "", pin: "", village: null as string | null };
type Address = typeof emptyAddress;
const ADDRESS_FIELDS = [["house", "House number"], ["street", "Street or area"], ["city", "City"], ["district", "District"], ["state", "State"], ["country", "Country"], ["pin", "PIN code"]] as const;

function AddressFields({ title, value, onChange, busy, wide }: { title: string; value: Address; onChange: (a: Address) => void; busy: boolean; wide: boolean }) {
  return (
    <RowCard title={title} busy={busy}>
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${wide ? "xl:grid-cols-4" : ""}`}>
        {ADDRESS_FIELDS.map(([k, label]) => <Field key={k} label={label} required><input className={FIELD} value={value[k]} required disabled={busy} onChange={(e) => onChange({ ...value, [k]: e.target.value })} /></Field>)}
        <div className="flex min-w-0 flex-col justify-end">
          <label className="flex h-10 cursor-pointer items-center gap-2.5 text-[12.5px] font-medium"><input type="checkbox" className="h-4 w-4 cursor-pointer accent-hr-primary" checked={value.village !== null} disabled={busy} onChange={(e) => onChange({ ...value, village: e.target.checked ? "" : null })} /> Lives in a village</label>
        </div>
        {value.village !== null ? <Field label="Village name" required className={wide ? "sm:col-span-2 xl:col-span-4" : "sm:col-span-2"}><input className={FIELD} value={value.village} required disabled={busy} onChange={(e) => onChange({ ...value, village: e.target.value })} /></Field> : null}
      </div>
    </RowCard>
  );
}

const addressPayload = <T extends "permanent" | "current">(a: Address, address_type: T) => ({
  address_type, country: a.country.trim(), state: a.state.trim(), district: a.district.trim(), city: a.city.trim(), is_from_village: a.village !== null, village_name: a.village?.trim() ?? null,
  street: a.street.trim(), house_number: a.house.trim(), zip_code: a.pin.trim(),
});
const incomplete = (a: Address) => ADDRESS_FIELDS.some(([k]) => !a[k].trim()) || (a.village !== null && !a.village.trim());

export function AddressStep({ orgId, hire, onNext, onSkip }: StepProps) {
  const [permanent, setPermanent] = useState<Address>(emptyAddress);
  const [current, setCurrent] = useState<Address>(emptyAddress);
  const [same, setSame] = useState(false);
  const { busy, error, setError, save } = useSave();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (incomplete(permanent) || (!same && incomplete(current))) return setError("Fill in every address box, or skip this step.");
    void save(async (token) => {
      await addUserAddress(token, { employee_id: hire.id, org_id: orgId, address_info: [addressPayload(permanent, "permanent"), addressPayload(same ? permanent : current, "current")] });
      onNext("Address saved.");
    });
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-hr-fill px-4 py-3 text-[13px] font-semibold"><input type="checkbox" className="h-4 w-4 shrink-0 cursor-pointer accent-hr-primary" checked={same} disabled={busy} onChange={(e) => setSame(e.target.checked)} /> They live at their permanent address</label>
      <div className={`grid grid-cols-1 gap-4 ${same ? "" : "xl:grid-cols-2"}`}>
        <AddressFields title="Permanent address" value={permanent} onChange={setPermanent} busy={busy} wide={same} />
        {same ? null : <AddressFields title="Current address" value={current} onChange={setCurrent} busy={busy} wide={false} />}
      </div>
      <Actions busy={busy} onClose={onSkip} cancelLabel="Skip this" label="Finish" icon={<FaCheck aria-hidden />} />
    </form>
  );
}
