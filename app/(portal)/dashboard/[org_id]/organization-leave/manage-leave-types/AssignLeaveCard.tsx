"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { FaCheck, FaUserCheck, FaUserPlus } from "react-icons/fa6";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox, Spinner } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { assignLeaveInBulk, type LeavePerson } from "@/services/leaveManagement";

type Existing = "skip" | "add";
const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);
const nameOf = (p: LeavePerson) => p.name?.trim() || `Employee ${p.id}`;

function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-xl bg-hr-fill p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`min-h-9 rounded-lg px-1.5 py-1 text-[12px] font-semibold leading-4 transition ${value === o.id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>{o.label}</button>
      ))}
    </div>
  );
}

/** One numbered question of the form. */
function Step({ n, title, hint, children }: { n: number; title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-hr-line bg-white p-3.5">
      <p className="flex items-center gap-2 text-[13px] font-semibold leading-5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-hr-primary text-[11.5px] font-semibold text-white" aria-hidden>{n}</span>{title}
      </p>
      <p className="mb-3 mt-1 text-[11.5px] leading-[18px] text-hr-muted">{hint}</p>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

/** Give the chosen leave type to everyone, or to the people ticked in the list. */
export default function AssignLeaveCard({ orgId, type, typeName, all, ready, problem, reload }: {
  orgId: number; type: string; typeName: string; all: LeavePerson[]; ready: boolean; problem: string | null; reload: () => Promise<void>;
}) {
  const [days, setDays] = useState("");
  const [who, setWho] = useState<"all" | "some">("all");
  const [existing, setExisting] = useState<Existing>("skip");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const roles = useMemo(() => [...new Set(all.map((p) => p.role).filter((r): r is string => Boolean(r)))].sort(), [all]);
  const q = search.trim().toLowerCase();
  const shown = all.filter((p) => (!role || p.role === role) && (!q || `${nameOf(p)} ${p.code ?? ""}`.toLowerCase().includes(q)));
  const chosen = who === "all" ? all : all.filter((p) => picked.has(p.id));
  const had = chosen.filter((p) => p.total !== null).length;
  const getting = existing === "add" ? chosen.length : chosen.length - had;
  const amount = /^\d+$/.test(days) ? Number(days) : 0;
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id));

  const fresh = () => { setError(null); setDone(null); };
  const toggle = (ids: number[], on: boolean) => {
    fresh();
    setPicked((old) => {
      const next = new Set(old);
      for (const id of ids) if (on) next.add(id); else next.delete(id);
      return next;
    });
  };

  function review(e: FormEvent) {
    e.preventDefault();
    setDone(null);
    if (amount < 1 || amount > 365) return setError("Enter the number of days, from 1 to 365.");
    if (!chosen.length) return setError("Choose at least one person.");
    if (!getting) return setError(`Everyone you chose already has ${typeName}. Choose “Add days” to give them more.`);
    setError(null);
    setConfirming(true);
  }

  async function assign() {
    setSaving(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("You are not signed in.");
      const r = await assignLeaveInBulk(token, { org_id: orgId, leave_type_id: type, days: amount, employee_ids: chosen.map((p) => p.id), existing });
      setDone(`${plural(amount)} of ${typeName} given to ${people(r.assigned + r.added)}.${r.skipped ? ` ${people(r.skipped)} skipped.` : ""}`);
      setConfirming(false);
      setPicked(new Set());
      setDays("");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not assign the leave.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <HomeCard icon={<FaUserPlus />} iconClassName="bg-hr-success-soft text-[15px]! text-hr-success-ink" title={`Assign ${typeName}`} subtitle="Answer three questions, then assign">
      <form onSubmit={review} noValidate className="space-y-4">
        <div className="@container"><div className="grid gap-3 @min-[580px]:grid-cols-3">
          <Step n={1} title="How many days?" hint="Each person gets this many.">
            <input type="number" aria-label="Days for each person" inputMode="numeric" min={1} max={365} step={1} className={FIELD} value={days} onChange={(e) => { setDays(e.target.value); fresh(); }} placeholder="e.g. 6" />
          </Step>
          <Step n={2} title="Who gets it?" hint="Everyone, or only people you tick.">
            <Choice label="Who gets it" value={who} onChange={(v) => { setWho(v); fresh(); }} options={[{ id: "all", label: ready ? `Everyone (${all.length})` : "Everyone" }, { id: "some", label: picked.size ? `Selected (${picked.size})` : "Select people" }]} />
          </Step>
          <Step n={3} title="Already have it?" hint="Skip them, or add to their balance.">
            <Choice label="If they already have it" value={existing} onChange={(v) => { setExisting(v); fresh(); }} options={[{ id: "skip", label: "Skip them" }, { id: "add", label: "Add days" }]} />
          </Step>
        </div></div>

        {problem ? <ErrorNote>{problem} <button type="button" onClick={() => void reload()} className="ml-1 font-semibold underline">Try again</button></ErrorNote> : null}

        {who === "some" && ready ? (
          <fieldset className="min-w-0">
            <legend className="sr-only">People</legend>
            <div className={`grid gap-2 ${roles.length > 1 ? "sm:grid-cols-[minmax(0,1fr)_180px]" : ""}`}>
              <SearchBox value={search} onChange={setSearch} placeholder="Search name or code" />
              {roles.length > 1 ? (
                <select aria-label="Role" className={`${FIELD} capitalize`} value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</select>
              ) : null}
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3 text-[12px]">
              <label className="flex cursor-pointer items-center gap-2.5 py-2 pl-3 font-semibold">
                <input type="checkbox" className="h-[18px] w-[18px] accent-hr-primary" checked={allShown} disabled={!shown.length} onChange={() => toggle(shown.map((p) => p.id), !allShown)} />Select all {shown.length}
              </label>
              {picked.size ? <button type="button" onClick={() => setPicked(new Set())} className="py-2 font-semibold text-hr-primary hover:underline">Clear {picked.size}</button> : null}
            </div>
            {shown.length ? (
              <ul className="grid max-h-[380px] gap-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin] md:grid-cols-2">
                {shown.map((p) => {
                  const on = picked.has(p.id);
                  return (
                    <li key={p.id} className="min-w-0">
                      <label className={`flex h-full cursor-pointer items-center gap-2.5 rounded-xl border py-2 pl-3 pr-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-hr-primary/40 ${on ? "border-hr-primary bg-hr-fill" : "border-hr-line bg-white hover:border-hr-primary/50"}`}>
                        <input type="checkbox" className="h-[18px] w-[18px] shrink-0 accent-hr-primary outline-none" checked={on} onChange={() => toggle([p.id], !on)} />
                        <UserAvatar view={false} name={nameOf(p)} image={p.image} className="h-8 w-8 shrink-0 rounded-full text-[13.5px]" />
                        <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-semibold leading-5">{nameOf(p)}</span>
                          <span className="block truncate text-[11.5px] capitalize leading-4 text-hr-muted">{[p.code, p.role === "hr" ? "HR" : p.role].filter(Boolean).join(" · ") || "No code"}</span></span>
                        <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11.5px] font-semibold tabular-nums ${p.total === null ? "bg-hr-fill text-hr-muted" : "bg-hr-success-soft text-hr-success-ink"}`}>{p.total === null ? "None" : `${p.remaining} of ${p.total} left`}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="rounded-xl border border-dashed border-hr-field py-8 text-center text-[12.5px] text-hr-muted">No one matches.</p>}
          </fieldset>
        ) : null}

        {done ? <p role="status" className="success-banner-enter flex items-center gap-3 rounded-xl bg-hr-success-soft px-3 py-2.5 text-[13px] font-medium text-hr-success-ink"><FaCheck className="shrink-0" aria-hidden />{done}</p> : null}
        {error && !confirming ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="flex flex-col gap-3 border-t border-hr-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] leading-5 text-hr-muted" aria-live="polite">
            {ready ? chosen.length ? <><b className="text-hr-ink">{people(getting)}</b> will get leave{had ? ` · ${had} already ${had === 1 ? "has" : "have"} it` : ""}</> : "No one selected yet" : problem ? "" : "Loading employees…"}
          </p>
          <button type="submit" className={`${BTN.primary} max-sm:h-10`} disabled={!ready}><FaUserCheck aria-hidden /> Assign leave</button>
        </div>
      </form>

      {confirming ? (
        <LeaveSheet icon={<FaUserCheck />} title="Assign this leave?" subtitle={`${typeName} · ${plural(amount)} each`} busy={saving} onClose={() => { setConfirming(false); setError(null); }}
          footer={<><button type="button" className={BTN.plain} disabled={saving} onClick={() => { setConfirming(false); setError(null); }}>Cancel</button><button type="button" className={BTN.primary} disabled={saving} onClick={() => void assign()}>{saving ? <Spinner /> : <FaCheck aria-hidden />}Assign leave</button></>}>
          <div className="space-y-3 text-[13px] leading-[21px]">
            {chosen.length > had ? <p><b>{people(chosen.length - had)}</b> will start with {plural(amount)} of {typeName}.</p> : null}
            {had ? <p>{existing === "add" ? <><b>{people(had)}</b> will get {plural(amount)} on top of the balance they have.</> : <><b>{people(had)}</b> already {had === 1 ? "has" : "have"} it and will be skipped.</>}</p> : null}
            {error ? <ErrorNote>{error}</ErrorNote> : null}
          </div>
        </LeaveSheet>
      ) : null}
    </HomeCard>
  );
}
