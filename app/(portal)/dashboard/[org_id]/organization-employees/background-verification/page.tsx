"use client";

import { EmptyIcon } from "@/components/portal-dashboard/kit";
import { ClipboardList } from "lucide-react";
import { HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FaArrowRight, FaBuilding, FaCalendarDays, FaCheck, FaEnvelope, FaHourglassHalf, FaLayerGroup, FaMagnifyingGlass, FaPhone, FaPhoneSlash, FaShieldHalved, FaSliders, FaUserCheck, FaUserTie, FaXmark } from "react-icons/fa6";
import { AREA, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox, Spinner } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { clearBgvOrgCaches, readBgvListCache, shouldRefreshBgvListCache, stableFilterKey, writeBgvListCache } from "@/lib/employeeManagementCache";
import {
  getAllUserBackgroundVerifications, updateEmployeeBackgroundVerificationStatus,
  type BackgroundVerificationEmployeeGroup, type BackgroundVerificationReferenceItem, type BackgroundVerificationStatus,
} from "@/services/adminUser";

type Status = BackgroundVerificationStatus;
/** One previous-company reference, with the employee it belongs to. `nth` of `of` counts that employee's references. */
type Check = BackgroundVerificationReferenceItem & { employeeId: number; employee: string; since: string | null; status: Status; nth: number; of: number };

const PAGE = 24;
// everything is loaded once and filtered here, so the numbers on the tiles always cover the whole organization
const CACHE_KEY = stableFilterKey({ scope: "all" });

const STATUS: Record<Status, { label: string; short: string; icon: ReactNode; pill: string; card: string; tone: string }> = {
  pending: { label: "Pending", short: "Pending", icon: <FaHourglassHalf />, pill: "bg-hr-late-soft text-hr-late-ink", card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-late" },
  in_progress: { label: "In progress", short: "In progress", icon: <FaMagnifyingGlass />, pill: "bg-hr-half-soft text-hr-primary", card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-primary" },
  verified: { label: "Verified", short: "Verified", icon: <FaCheck />, pill: "bg-hr-success-soft text-hr-success-ink", card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-success" },
  failed: { label: "Failed", short: "Failed", icon: <FaXmark />, pill: "bg-hr-absent-soft text-hr-absent-ink", card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-absent" },
  unable_to_contact: { label: "Unable to contact", short: "No contact", icon: <FaPhoneSlash />, pill: "bg-hr-fill text-hr-muted", card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-muted" },
};
const STATUSES = Object.keys(STATUS) as Status[];
const TILES = [
  { id: "all" as const, short: "All checks", icon: <FaLayerGroup />, card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-leave" },
  ...STATUSES.map((id) => ({ id, ...STATUS[id] })),
];

const asStatus = (v: unknown): Status => { const s = String(v).toLowerCase() as Status; return STATUS[s] ? s : "pending"; };
const isClosed = (s: Status) => s === "verified" || s === "failed";
const roleLabel = (r: string) => (r === "hr" ? "HR" : r === "reporting_manager" ? "Reporting manager" : r);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** These dates arrive as full timestamps, so read them in local time instead of cutting the string. */
function showDate(value: string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-IN", opts) : null;
}
function localDay(value: string | null) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";
}
function worked(c: Check) {
  const my = { month: "short", year: "numeric" } as const;
  const from = showDate(c.employment_start_date, my), to = showDate(c.employment_end_date, my);
  return from || to ? `${from ?? "?"} – ${to ?? "?"}` : "Dates not given";
}

const toChecks = (groups: BackgroundVerificationEmployeeGroup[]): Check[] => groups.flatMap((g) => g.references.map((r, i) => ({
  ...r, employeeId: g.employee_id, employee: g.employee_name?.trim() || `Employee #${g.employee_id}`, since: g.member_since, status: asStatus(r.verification_status), nth: i + 1, of: g.references.length,
})));

function StatusPill({ status }: { status: Status }) {
  const s = STATUS[status];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11.5px] font-semibold ${s.pill}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{s.short}</span>;
}

export default function BackgroundVerificationPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const [groups, setGroups] = useState<BackgroundVerificationEmployeeGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<"all" | Status>("all");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [joined, setJoined] = useState("");
  const [oldest, setOldest] = useState(false);
  const [more, setMore] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [target, setTarget] = useState<Check | null>(null);

  const load = useCallback(async (force = false) => {
    const token = localStorage.getItem("token");
    if (!token || !orgId) { setLoading(false); setError(token ? "Invalid organization." : "You are not signed in."); return; }
    if (force) clearBgvOrgCaches(orgId);
    const cached = force ? null : readBgvListCache(orgId, CACHE_KEY);
    if (cached) {
      setGroups(cached);
      if (!shouldRefreshBgvListCache(orgId, CACHE_KEY)) { setLoading(false); return; }
    }
    setLoading(true);
    try {
      const { data } = await getAllUserBackgroundVerifications(token, orgId);
      const fresh = Array.isArray(data) ? data : [];
      setGroups(fresh);
      writeBgvListCache(orgId, CACHE_KEY, fresh);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the background checks.");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const checks = useMemo(() => toChecks(groups), [groups]);
  const count = (s: "all" | Status) => (s === "all" ? checks.length : checks.filter((c) => c.status === s).length);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    const time = (c: Check) => new Date(c.created_at).getTime() || 0;
    return checks
      .filter((c) => (status === "all" || c.status === status) && (!role || c.person_role === role) && (!joined || localDay(c.since) === joined)
        && (!q || `${c.employee} ${c.previous_company_name} ${c.designation ?? ""} ${c.person_name} ${c.person_contact_email}`.toLowerCase().includes(q)))
      .sort((a, b) => (oldest ? time(a) - time(b) : time(b) - time(a)));
  }, [checks, status, role, joined, query, oldest]);
  const shown = found.slice(0, limit);

  const first = loading && !checks.length;
  const open = checks.filter((c) => !isClosed(c.status)).length;
  const verified = count("verified");
  const percent = checks.length ? Math.round((verified / checks.length) * 100) : 0;
  const extra = [role, joined, oldest].filter(Boolean).length;
  const filtered = Boolean(query.trim() || role || joined);
  const reset = () => { setQuery(""); setRole(""); setJoined(""); setOldest(false); setStatus("all"); setLimit(PAGE); };

  const card = (c: Check) => {
    const closed = isClosed(c.status);
    const href = `/dashboard/${orgId}/organization-employees/background-verification/0?employee_id=${encodeURIComponent(String(c.employeeId))}`;
    const checkedBy = c.verificator_name ?? c.verification_by_name;
    const row = "flex min-w-0 items-center gap-2.5", glyph = "shrink-0 text-[12px] text-hr-primary", link = "truncate hover:text-hr-primary hover:underline";
    return (
      <li key={c.id} className="flex min-w-0 flex-col rounded-xl border border-hr-line bg-white p-3.5 transition hover:border-hr-primary/45">
        <div className="flex items-center gap-3">
          <UserAvatar name={c.employee} image={null} className="h-10 w-10 rounded-xl text-[16px]" />
          <div className="min-w-0 flex-1">
            <Link href={href} title={c.employee} className="block truncate text-[13.5px] font-semibold leading-[22px] hover:text-hr-primary">{c.employee}</Link>
            <p className="truncate text-[11.5px] leading-[18px] text-hr-muted">{c.of > 1 ? `Reference ${c.nth} of ${c.of}` : `Joined ${showDate(c.since) ?? "—"}`}</p>
          </div>
          <StatusPill status={c.status} />
        </div>

        <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-hr-fill px-3 py-2.5">
          <FaBuilding className="shrink-0 text-[15px] text-hr-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-5" title={c.previous_company_name}>{c.previous_company_name}</p>
            <p className="truncate text-[11.5px] leading-[18px] text-hr-muted">{[c.designation, worked(c)].filter(Boolean).join(" · ")}</p>
          </div>
        </div>

        <ul className="my-3 space-y-1.5 text-[12px] leading-5 text-hr-ink">
          <li className={row}><FaUserTie className={glyph} aria-label="Contact" /><span className="truncate"><span className="font-semibold">{c.person_name}</span> · {roleLabel(c.person_role)}</span></li>
          <li className={row}><FaPhone className={glyph} aria-label="Phone" />{c.person_contact_number1 ? <a href={`tel:${c.person_contact_number1.replace(/[^\d+]/g, "")}`} className={link}>{c.person_contact_number1}</a> : <span className="text-hr-muted">No phone</span>}</li>
          <li className={row}><FaEnvelope className={glyph} aria-label="Email" />{c.person_contact_email ? <a href={`mailto:${c.person_contact_email}`} title={c.person_contact_email} className={link}>{c.person_contact_email}</a> : <span className="text-hr-muted">No email</span>}</li>
          <li className={row}><FaCalendarDays className={glyph} aria-hidden /><span className="truncate">{checkedBy ? `Checked by ${checkedBy}` : `Submitted ${showDate(c.created_at) ?? "—"}`}</span></li>
        </ul>

        <div className="mt-auto grid auto-cols-fr grid-flow-col gap-2">
          <Link href={href} className={`${BTN.plain} px-2! max-lg:h-10!`} aria-label={`Details of ${c.employee}`}>Details <FaArrowRight className="text-[11px]" aria-hidden /></Link>
          {closed ? null : <button type="button" className={`${BTN.primary} px-2! max-lg:h-10!`} aria-label={`Verify ${c.employee} at ${c.previous_company_name}`} onClick={() => { setNotice(null); setTarget(c); }}><FaUserCheck aria-hidden /> Verify</button>}
        </div>
      </li>
    );
  };

  const list = "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 min-[112.5rem]:grid-cols-4";

  return (
    <div className="space-y-[14px] pb-2 text-hr-ink">
      <PageHero title={first || !checks.length ? "Background checks" : open ? `${plural(open, "check")} still open` : "Every check is finished"} text="Call the previous company, then record what they said." actions={<HeroRefresh busy={loading} onClick={() => void load(true)} />}>
        <p className="flex justify-between gap-3 text-[12px] font-semibold"><span>{first ? "Loading…" : `${verified} of ${checks.length} verified`}</span><span className="text-hr-muted">{first ? "" : `${percent}%`}</span></p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-hr-track" role="progressbar" aria-label="Verified" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><div className="h-full rounded-full bg-hr-success" style={{ width: `${percent}%` }} /></div>
      </PageHero>

      <div role="group" aria-label="Show" className="grid grid-cols-3 gap-2.5 sm:gap-[14px] xl:grid-cols-6">
        {TILES.map((t) => (
          <button key={t.id} type="button" aria-pressed={status === t.id} onClick={() => { setStatus(t.id); setLimit(PAGE); }}
            className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 xl:max-2xl:gap-2 text-left transition max-sm:flex-col max-sm:gap-1.5 max-sm:px-1.5 max-sm:text-center sm:p-3.5 ${t.card} ${status === t.id ? "!border-hr-primary ring-1 ring-hr-primary" : ""}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] text-white sm:h-10 sm:w-10 sm:text-[16px] xl:max-2xl:h-8 xl:max-2xl:w-8 ${t.tone}`} aria-hidden>{t.icon}</span>
            <span className="min-w-0 max-w-full">
              <span className="block text-[18.5px] font-semibold leading-6 tabular-nums sm:text-[21px] sm:leading-7">{first ? "–" : count(t.id)}</span>
              <span className="block truncate text-[11.5px] font-semibold leading-[18px] sm:text-[12px]">{t.short}</span>
            </span>
          </button>
        ))}
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-3 text-[13px] font-medium text-hr-success-ink">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white"><FaXmark aria-hidden /></button>
        </p>
      ) : null}
      {error ? <div className="flex flex-wrap items-center gap-2.5 *:first:flex-1"><ErrorNote>{error}</ErrorNote><button type="button" className={BTN.plain} onClick={() => void load(true)}>Try again</button></div> : null}

      <HomeCard icon={<FaShieldHalved />} iconClassName="bg-hr-half-soft text-[15px] text-hr-primary" title={status === "all" ? "All checks" : STATUS[status].label}
        subtitle={first ? "Loading…" : `${plural(found.length, "reference")} from ${plural(new Set(found.map((c) => c.employeeId)).size, "employee")}`}
        action={filtered || oldest ? <button type="button" className={`${BTN.plain} h-9! px-3!`} onClick={reset}>Clear</button> : null}>
        <div className="mb-3.5 grid grid-cols-[minmax(0,1fr)_44px] gap-2.5 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_190px_170px_160px]">
          <SearchBox className="md:col-span-3 xl:col-span-1" value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search employee, company or contact" />
          <button type="button" aria-expanded={more} aria-controls="bgv-filters" aria-label="More filters" onClick={() => setMore((v) => !v)}
            className={`relative flex h-10 items-center justify-center rounded-xl border transition md:hidden ${more ? "border-hr-primary bg-hr-primary text-white" : "border-hr-field bg-white text-hr-primary"}`}>
            <FaSliders aria-hidden />{extra ? <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-hr-absent px-1 text-[11px] font-semibold text-white">{extra}</span> : null}
          </button>
          <div id="bgv-filters" className={`${more ? "grid" : "hidden"} col-span-2 grid-cols-2 gap-2.5 md:contents`}>
            <label className="min-w-0 max-md:col-span-2"><span className="sr-only">Contact role</span>
              <select className={FIELD} value={role} onChange={(e) => { setRole(e.target.value); setLimit(PAGE); }}><option value="">All contacts</option><option value="hr">HR</option><option value="reporting_manager">Reporting manager</option></select>
            </label>
            <label className="relative min-w-0"><span className="pointer-events-none absolute -top-2 left-2.5 z-[1] rounded bg-white px-1 text-[11px] font-semibold leading-4 text-hr-muted">Joined on</span>
              <input type="date" className={FIELD} value={joined} onChange={(e) => { setJoined(e.target.value); setLimit(PAGE); }} />
            </label>
            <label className="min-w-0"><span className="sr-only">Sort by submitted date</span>
              <select className={FIELD} value={oldest ? "old" : "new"} onChange={(e) => setOldest(e.target.value === "old")}><option value="new">Newest first</option><option value="old">Oldest first</option></select>
            </label>
          </div>
        </div>

        {first ? (
          <div className={list} aria-busy="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[292px] animate-pulse rounded-xl bg-hr-fill" />)}</div>
        ) : !found.length ? (error && !checks.length ? null : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-hr-field bg-white/40 px-4 py-10 text-center">
            <EmptyIcon icon={ClipboardList} />
            <p className="mt-2 text-[13.5px] font-semibold">{!checks.length ? "No references yet" : "No checks match"}</p>
            {!checks.length ? <p className="mt-1 max-w-[400px] text-[12.5px] leading-5 text-hr-muted">They appear here once a previous company is added during onboarding.</p> : <button type="button" className={`${BTN.plain} mt-3`} onClick={reset}>Show all checks</button>}
          </div>
        )) : (
          <>
            <ul className={list}>{shown.map(card)}</ul>
            {found.length > shown.length ? (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-hr-muted"><span>Showing {shown.length} of {found.length}</span><button type="button" className={BTN.plain} onClick={() => setLimit((n) => n + PAGE)}>Show more</button></div>
            ) : null}
          </>
        )}
      </HomeCard>

      {target ? <VerifySheet key={target.id} orgId={orgId} check={target} onClose={() => setTarget(null)} onSaved={(message) => { setTarget(null); setNotice(message); void load(true); }} /> : null}
    </div>
  );
}

/** Record the outcome of the call: centred on larger screens, a bottom sheet on phones. */
function VerifySheet({ orgId, check, onClose, onSaved }: { orgId: string; check: Check; onClose: () => void; onSaved: (message: string) => void }) {
  const [status, setStatus] = useState<Status>(check.status);
  const [notes, setNotes] = useState(check.verification_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phones = [check.person_contact_number1, check.person_contact_number2].filter((p): p is string => Boolean(p));

  async function save() {
    const token = localStorage.getItem("token");
    if (!token) { setError("You are not signed in."); return; }
    setBusy(true);
    setError(null);
    try {
      await updateEmployeeBackgroundVerificationStatus(token, {
        org_id: orgId, employee_id: check.employeeId,
        verification_info: { verification_id: check.id, verification_status: status, verification_notes: notes.trim() || null },
      });
      onSaved(`${check.employee}'s check is saved as ${STATUS[status].label.toLowerCase()}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the check.");
      setBusy(false);
    }
  }

  const contact = "flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl border border-hr-leave/25 bg-white px-3 text-[12.5px] font-semibold text-hr-primary transition hover:bg-hr-fill";
  return (
    <LeaveSheet icon={<FaUserCheck />} title={check.employee} subtitle={check.previous_company_name} busy={busy} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Cancel</button><button type="button" className={BTN.primary} disabled={busy} onClick={() => void save()}>{busy ? <Spinner /> : <FaCheck aria-hidden />} Save</button></>}>
      <div className="space-y-4">
        <div className="rounded-xl bg-hr-fill p-3.5">
          <p className="text-[13px] font-semibold leading-5">{check.person_name}</p>
          <p className="text-[11.5px] leading-[18px] text-hr-muted">{roleLabel(check.person_role)} · {worked(check)}</p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {phones.map((p) => <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className={contact}><FaPhone className="shrink-0" aria-hidden /><span className="truncate">{p}</span></a>)}
            {check.person_contact_email ? <a href={`mailto:${check.person_contact_email}`} className={`${contact} ${phones.length === 1 ? "" : "sm:col-span-2"}`}><FaEnvelope className="shrink-0" aria-hidden /><span className="truncate">{check.person_contact_email}</span></a> : null}
          </div>
        </div>
        <fieldset disabled={busy}>
          <legend className={LABEL}>Result</legend>
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map((s) => (
              <label key={s} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] font-semibold leading-[18px] transition last:col-span-2 has-focus-visible:ring-2 has-focus-visible:ring-hr-primary/40 ${status === s ? "border-hr-primary bg-hr-fill" : "border-hr-line bg-white hover:border-hr-primary/50"}`}>
                <input type="radio" name="bgv-status" className="sr-only" checked={status === s} onChange={() => setStatus(s)} />
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11.5px] text-white ${STATUS[s].tone}`} aria-hidden>{STATUS[s].icon}</span>{STATUS[s].label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className={LABEL}>Notes</span><textarea className={AREA} rows={4} value={notes} disabled={busy} onChange={(e) => setNotes(e.target.value)} placeholder="What did they say? Any documents received?" /></label>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </LeaveSheet>
  );
}
