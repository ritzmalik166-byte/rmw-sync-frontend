"use client";

import { useState, type ReactNode } from "react";
import { CalendarX2 } from "lucide-react";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { Button, Field, Input, fieldCls } from "@/components/portal-dashboard/kit";
import { MONTHS } from "@/lib/employeePortal";
import { type SandwichRules, dayCount, sandwichExamples } from "@/lib/sandwich";
import { inr } from "@/services/payroll";
import { sandwichApi, type RulesInput, type SandwichReport, type SandwichSetup } from "@/services/sandwich";

const WHEN: [SandwichRules["applies_when"], string, string][] = [
  ["after", "The day after the break", "Off on Saturday and Sunday, absent on Monday"], ["before", "The day before the break", "Absent on Friday, off on Saturday and Sunday"],
  ["either", "Either side", "Absent on Friday or on Monday"], ["both", "Both sides", "Only when absent on Friday and on Monday"],
];
const LEAVE: [SandwichRules["leave_rule"], string, string][] = [
  ["approved_before", "Applied for and approved before the day", "Asking on the same day, or approval afterwards, is too late"], ["applied_before", "Applied for in time, approved any time", "A late approval by the manager does no harm"],
  ["approved", "Any approved leave", "Even if it was applied for afterwards"], ["none", "No leave", "Approved leave makes a sandwich as well"],
];
const VALUES: [number, string][] = [[0.25, "Quarter day"], [0.5, "Half day"], [0.75, "Three quarters of a day"], [1, "1 day"], [1.5, "1.5 days"], [2, "2 days (double)"]];
const tick = "mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-hr-primary)]", option = "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-hr-line px-3 py-2.5";

const Group = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="min-w-0"><legend className="mb-1.5 text-[12px] font-semibold text-hr-text">{title}</legend>{children}</fieldset>;

export default function SandwichForm({ orgId, setup, start, rules, onClose, onSaved }: {
  orgId: string; setup: SandwichSetup; /** First day of the new rules, as suggested. */ start: string; rules: RulesInput; onClose: () => void; onSaved: (s: SandwichSetup, text: string) => void;
}) {
  const [v, setV] = useState<RulesInput>(rules), [from, setFrom] = useState(start), [find, setFind] = useState("");
  const [busy, setBusy] = useState<"save" | "try" | null>(null), [error, setError] = useState<string | null>(null), [tried, setTried] = useState<SandwichReport | null>(null);
  const set = (part: Partial<RulesInput>) => { setV((o) => ({ ...o, ...part })); setTried(null); };
  const [y, m] = setup.today.split("-").map(Number), last = m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 };
  const q = find.trim().toLowerCase(), left = new Set(v.exempt_user_ids);
  const people = setup.people.filter((p) => !q || `${p.user_name} ${p.emp_code ?? ""}`.toLowerCase().includes(q));

  const run = async (kind: "save" | "try", work: () => Promise<void>) => { setBusy(kind); setError(null); try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(null); } };
  const save = () => run("save", async () => onSaved(await sandwichApi.save(orgId, v, from), v.enabled ? "The policy is saved." : "The policy is switched off from that day."));
  const attempt = () => run("try", async () => setTried(await sandwichApi.preview(orgId, last.year, last.month, v)));
  const whole = (key: "notice_days" | "min_off_days" | "max_days" | "free_per_month", label: string, min: number, max: number, note: string) => (
    <Field label={label} htmlFor={`sw-${key}`}><Input id={`sw-${key}`} type="number" inputMode="numeric" min={min} max={max} value={Number.isNaN(v[key]) ? "" : v[key]} onChange={(e) => set({ [key]: e.target.value === "" ? NaN : Number(e.target.value) })} /><p className="mt-1 text-[12px] leading-[18px] text-hr-muted">{note}</p></Field>
  );
  const flag = (key: "count_weekly_offs" | "count_holidays" | "half_day_counts", label: string) => <label className={option}><input type="checkbox" className={tick} checked={Boolean(v[key])} onChange={(e) => set({ [key]: e.target.checked ? 1 : 0 })} /><b className="font-semibold leading-6">{label}</b></label>;
  const choose = <K extends "applies_when" | "leave_rule">(key: K, list: [RulesInput[K], string, string][]) => (
    <div className="grid gap-2 md:grid-cols-2">{list.map(([id, label, note]) => <label key={id} className={option}><input type="radio" name={key} className={tick} checked={v[key] === id} onChange={() => set({ [key]: id } as Partial<RulesInput>)} /><span><b className="font-semibold">{label}</b><span className="block text-[12px] leading-[18px] text-hr-muted">{note}</span></span></label>)}</div>
  );
  const ready = [v.notice_days, v.min_off_days, v.max_days, v.free_per_month].every(Number.isFinite);

  return (
    <LeaveSheet wide icon={<CalendarX2 size={17} />} title={setup.versions.length ? "Change the sandwich policy" : "Create the sandwich policy"} subtitle="Only for your organization. Earlier months keep the rules they had." onClose={onClose} busy={Boolean(busy)}
      footer={<><button type="button" className={BTN.plain} onClick={onClose} disabled={Boolean(busy)}>Cancel</button><button type="button" className={BTN.primary} onClick={save} disabled={Boolean(busy) || !from || !ready || !v.policy_name.trim()}>{busy === "save" ? "Saving…" : "Save"}</button></>}>
      <div className="space-y-5 text-[13px]">
        <label className={option}><input type="checkbox" className={tick} checked={Boolean(v.enabled)} onChange={(e) => set({ enabled: e.target.checked ? 1 : 0 })} /><span><b className="font-semibold">The sandwich policy is switched on</b><span className="block text-[12px] leading-[18px] text-hr-muted">Switched off, weekly offs and holidays are always paid.</span></span></label>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" htmlFor="sw-name"><Input id="sw-name" value={v.policy_name} maxLength={80} onChange={(e) => set({ policy_name: e.target.value })} /></Field>
          <Field label="In force from" htmlFor="sw-from"><Input id="sw-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><p className="mt-1 text-[12px] leading-[18px] text-hr-muted">Absences from this day on follow these rules.</p></Field>
        </div>
        {v.enabled ? (
          <>
            <Group title="Which absence makes a sandwich">{choose("applies_when", WHEN)}</Group>
            <Group title="Which leave keeps the break paid">{choose("leave_rule", LEAVE)}</Group>
            <Group title="What counts"><div className="grid gap-2 md:grid-cols-3">{flag("count_weekly_offs", "Weekly offs")}{flag("count_holidays", "Holidays")}{flag("half_day_counts", "A half day off is an absence")}</div></Group>
            <div className="grid gap-4 md:grid-cols-2">
              {v.leave_rule === "approved_before" || v.leave_rule === "applied_before" ? whole("notice_days", "Apply this many days ahead", 0, 60, "1 means the day before at the latest.") : null}
              <Field label="Pay lost for each day of the break" htmlFor="sw-value"><select id="sw-value" className={fieldCls} value={v.day_value} onChange={(e) => set({ day_value: Number(e.target.value) })}>{VALUES.map(([n, label]) => <option key={n} value={n}>{label}</option>)}</select><p className="mt-1 text-[12px] leading-[18px] text-hr-muted">The missed working day is counted as before, on top of this.</p></Field>
              {whole("min_off_days", "Shortest break that counts, in days", 1, 10, "1 includes a single holiday in the middle of a week.")}
              {whole("max_days", "Most days for one break", 0, 31, "0 means no limit.")}
              {whole("free_per_month", "Sandwiches forgiven in a month", 0, 31, "The first ones of each month cost nothing.")}
            </div>
            <Group title={`People this does not apply to${left.size ? ` (${left.size})` : ""}`}>
              <div className="rounded-lg border border-hr-line p-2.5">
                <Input aria-label="Search people" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name or code" />
                <ul className="mt-2 max-h-[180px] overflow-y-auto">{people.map((p) => <li key={p.user_id}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-1"><input type="checkbox" className={tick} checked={left.has(p.user_id)} onChange={() => { const next = new Set(left); if (!next.delete(p.user_id)) next.add(p.user_id); set({ exempt_user_ids: [...next] }); }} /><span className="min-w-0 flex-1 truncate font-medium">{p.user_name}</span><span className="text-[12px] text-hr-muted">{p.emp_code}</span></label></li>)}</ul>
                {people.length ? null : <p className="py-4 text-center text-hr-muted">No one matches your search.</p>}
              </div>
            </Group>
            {ready ? (
              <section aria-label="Example" className="rounded-xl bg-hr-half-soft px-4 py-3" aria-live="polite">
                <h3 className="font-semibold">With these rules, without accepted leave</h3>
                <ul className="mt-1.5 space-y-1.5">{sandwichExamples(v).map((x) => <li key={x.when} className="flex items-baseline justify-between gap-4"><span>{x.when}</span><b className="shrink-0 font-semibold">{dayCount(x.lost)} of pay lost</b></li>)}</ul>
              </section>
            ) : null}
            <div>
              <Button onClick={attempt} disabled={Boolean(busy) || !ready}>{busy === "try" ? "Working it out…" : `Try it on ${MONTHS[last.month - 1]} ${last.year}`}</Button>
              <p className="mt-1.5 text-[12px] leading-[18px] text-hr-muted">Shows who would have been affected. Nothing is saved.</p>
              {tried ? (
                <div role="status" className="mt-2 rounded-lg border border-hr-line px-3 py-2.5">
                  <p className="font-semibold">{tried.totals.people ? `${tried.totals.people} ${tried.totals.people === 1 ? "person" : "people"}, ${dayCount(tried.totals.days)}, about ${inr(tried.totals.amount)}` : "Nobody would have been affected."}</p>
                  {tried.people.length ? <ul className="mt-1.5 max-h-[180px] divide-y divide-hr-hairline overflow-y-auto">{tried.people.map((p) => <li key={p.user_id} className="flex justify-between gap-3 py-1.5"><span className="min-w-0 truncate">{p.user_name}</span><span className="shrink-0 tabular-nums">{dayCount(p.days)}</span></li>)}</ul> : null}
                </div>
              ) : null}
            </div>
          </>
        ) : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </LeaveSheet>
  );
}
