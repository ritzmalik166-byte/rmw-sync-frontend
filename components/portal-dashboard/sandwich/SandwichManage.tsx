"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarX2, Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { Button, DataTable, EmptyState, IconTile, SectionCard, SkeletonRows, StatusChip, fieldCls } from "@/components/portal-dashboard/kit";
import { MONTHS, fmtDate } from "@/lib/employeePortal";
import { breakDates, dayCount, sandwichGuide } from "@/lib/sandwich";
import { inr, payrollApi } from "@/services/payroll";
import { sandwichApi, type RulesInput, type RulesVersion, type SandwichReport, type SandwichSetup } from "@/services/sandwich";
import SandwichForm from "./SandwichForm";

const long = (d: string) => fmtDate(d, { day: "numeric", month: "long", year: "numeric" });
const monthName = (p: { year: number; month: number }) => `${MONTHS[p.month - 1]} ${p.year}`;
/** New rules normally start with a month, so that nobody is judged by them for days that have passed. */
function nextStart(today: string) {
  if (today.endsWith("-01")) return today;
  const [y, m] = today.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

/** Management side of the sandwich policy: the rules of this organization, and who lost pay through them. */
export default function SandwichManage({ orgId }: { orgId: string }) {
  const [setup, setSetup] = useState<SandwichSetup | null>(null), [error, setError] = useState<string | null>(null), [note, setNote] = useState<string | null>(null);
  const [form, setForm] = useState<{ rules: RulesInput; start: string } | null>(null), [removing, setRemoving] = useState<RulesVersion | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(() => sandwichApi.setup(orgId).then((d) => { setSetup(d); setError(null); }, (e: Error) => setError(e.message)), [orgId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  if (!setup) return error ? <div className="hrms-card p-5 text-hr-ink"><EmptyState icon={TriangleAlert} tone="red" title="Could not load the sandwich policy" action={<Button onClick={load}>Try again</Button>}>{error}</EmptyState></div> : <div className="hrms-card p-5"><SkeletonRows count={4} /></div>;
  const { current, versions, today, can_edit: edit } = setup;
  const on = Boolean(current?.enabled), planned = versions.filter((v) => v.effective_from > today).at(-1), shown = on ? current : planned?.enabled ? planned : null;
  const open = () => { setNote(null); setError(null); setForm({ rules: current ?? versions[0] ?? setup.defaults, start: nextStart(today) }); };
  const act = async (work: () => Promise<void>) => { setBusy(true); setError(null); try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const remove = (v: RulesVersion) => act(async () => { setSetup(await sandwichApi.remove(orgId, v.id)); setNote(`The rules planned from ${long(v.effective_from)} are removed.`); }).then(() => setRemoving(null));
  const recalculate = () => act(async () => {
    for (const m of setup.recalculate ?? []) await payrollApi.runPayroll(orgId, m.year, m.month);
    setNote("The payslips are calculated again with the new rules.");
    setSetup({ ...setup, recalculate: [] });
  });

  return (
    <div className="space-y-4 text-hr-ink">
      <section className="hrms-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
        <IconTile icon={CalendarX2} tone={on ? "green" : "gray"} size="lg" />
        <div className="min-w-0 flex-1 basis-[240px]">
          <h2 className="flex flex-wrap items-center gap-2 text-[16px] font-semibold leading-6">{current?.policy_name ?? "No sandwich policy yet"} <StatusChip tone={on ? "green" : "gray"}>{on ? "On" : "Off"}</StatusChip></h2>
          <p className="text-[13px] leading-5 text-hr-muted">{on ? `In force since ${long(current!.effective_from)}.` : "Weekly offs and holidays are paid, whatever happens next to them."}{planned ? ` ${planned.enabled ? "New rules start" : "It is switched off"} on ${long(planned.effective_from)}.` : ""}</p>
        </div>
        {edit ? <Button variant="primary" onClick={open}>{versions.length ? <Pencil size={15} aria-hidden /> : <Plus size={16} aria-hidden />} {versions.length ? "Change the policy" : "Create the policy"}</Button> : null}
      </section>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {note ? <p role="status" className="rounded-xl bg-hr-success-soft px-4 py-2.5 text-[13px] font-medium text-hr-success-ink">{note}</p> : null}
      {setup.recalculate?.length ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hr-late/25 bg-hr-late-soft px-4 py-2.5 text-[13px] font-medium text-hr-late-ink">
          <span className="min-w-0 flex-1 basis-[240px]">The payslips of {setup.recalculate.map(monthName).join(" and ")} were calculated before this change. Calculate them again to use the new rules.</span>
          <Button disabled={busy} onClick={recalculate}>{busy ? "Calculating…" : "Calculate again"}</Button>
        </div>
      ) : null}

      {shown ? (
        <SectionCard title="The rules in plain words" subtitle={on ? "Employees see the same text on their Rules & policy page" : `From ${long(shown.effective_from)}`}>
          <dl className="mt-3.5 grid gap-x-8 gap-y-4 md:grid-cols-2">{sandwichGuide(shown).map((x) => <div key={x.title}><dt className="text-[13px] font-semibold leading-5">{x.title}</dt><dd className="mt-0.5 text-[13px] leading-5 text-hr-text">{x.text}</dd></div>)}</dl>
          {shown.exempt_user_ids.length ? <p className="mt-3.5 border-t border-hr-hairline pt-3 text-[12.5px] leading-5 text-hr-muted">Does not apply to {shown.exempt_user_ids.map((id) => setup.people.find((p) => p.user_id === id)?.user_name ?? "a former employee").join(", ")}.</p> : null}
        </SectionCard>
      ) : null}

      {versions.some((v) => v.enabled) ? <Tracker key={JSON.stringify(versions)} orgId={orgId} today={today} /> : null}

      {versions.length ? (
        <SectionCard flush title="Changes" subtitle="Each month follows the rules that were in force then">
          <DataTable label="Changes to the policy" rows={versions} keyOf={(v) => String(v.id)} columns={[
            { id: "from", head: "From", cell: (v) => long(v.effective_from) },
            { id: "state", head: "State", phone: "aside", cell: (v) => <StatusChip tone={v.effective_from > today ? "blue" : v.id === current?.id && v.enabled ? "green" : "gray"}>{v.effective_from > today ? "Planned" : v.id === current?.id ? (v.enabled ? "In force" : "Switched off") : "Earlier"}</StatusChip> },
            { id: "name", head: "Policy", cell: (v) => (v.enabled ? v.policy_name : "Switched off") },
            { id: "by", head: "Saved by", cell: (v) => `${v.updated_by_name ?? "Unknown"}, ${fmtDate(v.updated_at.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}` },
          ]} actions={edit ? (v) => (v.effective_from > today ? <><Button onClick={() => { setNote(null); setForm({ rules: v, start: v.effective_from }); }}>Change</Button><Button aria-label={`Remove the rules planned from ${long(v.effective_from)}`} onClick={() => setRemoving(v)}><Trash2 size={15} aria-hidden /></Button></> : null) : undefined} />
        </SectionCard>
      ) : null}

      {form ? <SandwichForm orgId={orgId} setup={setup} rules={toInput(form.rules, setup.defaults)} start={form.start} onClose={() => setForm(null)} onSaved={(s, text) => { setForm(null); setSetup(s); setNote(text); }} /> : null}
      {removing ? <LeaveSheet icon={<Trash2 size={16} />} title="Remove the planned rules?" onClose={() => setRemoving(null)} busy={busy} footer={<><button type="button" className={BTN.plain} onClick={() => setRemoving(null)} disabled={busy}>Cancel</button><button type="button" className={BTN.danger} disabled={busy} onClick={() => remove(removing)}>Remove</button></>}><p className="text-[13px] leading-5">The rules from {long(removing.effective_from)} will not start. What is in force today stays as it is.</p></LeaveSheet> : null}
    </div>
  );
}

/** Only the rules themselves: without the id, dates and names of a saved version. */
const toInput = (from: RulesInput, defaults: RulesInput) => Object.fromEntries(Object.keys(defaults).map((k) => [k, from[k as keyof RulesInput]])) as RulesInput;

function Tracker({ orgId, today }: { orgId: string; today: string }) {
  const [y, m] = today.split("-").map(Number);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(y, m - 1 - i, 1); return { year: d.getFullYear(), month: d.getMonth() + 1 }; });
  const [at, setAt] = useState(0), [state, setState] = useState<{ at: number; data: SandwichReport | null; error: string | null } | null>(null);
  const { year, month } = months[at];
  useEffect(() => {
    let here = true;
    sandwichApi.report(orgId, year, month).then((data) => here && setState({ at, data, error: null }), (e: Error) => here && setState({ at, data: null, error: e.message }));
    return () => { here = false; };
  }, [orgId, year, month, at]);
  const now = state?.at === at ? state : null, r = now?.data;
  return (
    <SectionCard flush title="Sandwich days" subtitle={r?.in_force ? `${r.totals.people} ${r.totals.people === 1 ? "person" : "people"}, ${dayCount(r.totals.days)}, about ${inr(r.totals.amount)} of pay${at === 0 ? " so far" : ""}` : "Who lost pay through the policy"}
      action={<select aria-label="Month" className={`${fieldCls} w-auto!`} value={at} onChange={(e) => setAt(Number(e.target.value))}>{months.map((x, i) => <option key={i} value={i}>{monthName(x)}</option>)}</select>}>
      {now?.error ? <div className="px-5 pb-4"><ErrorNote>{now.error}</ErrorNote></div> : !r ? <div className="px-5 pb-4"><SkeletonRows count={3} /></div>
        : !r.people.length ? <div className="px-5 pb-4"><EmptyState icon={CalendarX2} tone="green" title={r.in_force ? "No sandwich days in this month" : "The policy was not in force in this month"} /></div>
        : <DataTable label={`Sandwich days in ${monthName(r)}`} rows={r.people} keyOf={(p) => String(p.user_id)} openLabel="Attendance"
          hrefOf={(p) => `/dashboard/${orgId}/attendance-management/manage-attendance/0?employee_id=${p.user_id}`} columns={[
            { id: "name", head: "Employee", cell: (p) => <>{p.user_name}<span className="block text-[12px] font-normal text-hr-muted">{[p.emp_code, p.department_name].filter(Boolean).join(" · ")}</span></> },
            { id: "why", head: "Break and reason", cell: (p) => <ul className="space-y-1">{p.items.map((s) => <li key={s.from}>{breakDates(s)}<span className="block text-[12px] text-hr-muted">{s.note}{s.waived ? ", not charged" : ""}</span></li>)}</ul> },
            { id: "days", head: "Days", phone: "aside", className: "text-right tabular-nums", cell: (p) => <b className="font-semibold">{dayCount(p.days)}</b> },
            { id: "amount", head: "Pay, about", className: "text-right tabular-nums", cell: (p) => (p.amount == null ? "No salary set" : inr(p.amount)) },
          ]} />}
    </SectionCard>
  );
}
