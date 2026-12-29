"use client";

import { type FormEvent, useEffect, useState } from "react";
import { FaArrowTrendUp, FaCircleInfo, FaCircleNotch } from "react-icons/fa6";
import { Choice, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { MONTH_LONG, type SalaryBreakup, type SalaryStructure, type StructureInput, inr, payrollApi } from "@/services/payroll";
import { monthName, salaryOn } from "./salaryChange";

type Mode = "percent" | "amount" | "total" | "parts";
const PARTS = [
  { key: "basic", label: "Basic" }, { key: "hra", label: "House rent allowance" }, { key: "special_allowance", label: "Special allowance" },
] as const;
type Parts = Record<(typeof PARTS)[number]["key"], number>;

/** Older salaries can hold conveyance and medical; they count as special allowance now. */
const partsOf = (s: SalaryStructure): Parts => ({ basic: s.basic, hra: s.hra, special_allowance: s.special_allowance + s.conveyance + s.medical });
const sumOf = (p: Parts) => PARTS.reduce((n, { key }) => n + (Number(p[key]) || 0), 0);

/** A hand-set split keeps its proportions when the total changes. */
function scale(s: SalaryStructure, gross: number): Parts {
  const p = partsOf(s);
  for (const { key } of PARTS) p[key] = Math.round((p[key] * gross) / s.monthly_gross);
  const rest = gross - sumOf(p);
  if (p.special_allowance + rest >= 0) p.special_allowance += rest;
  else p.basic += rest;
  return p;
}

/** The months a salary can start from: half a year ahead, two years back. */
function startMonths() {
  const now = new Date();
  return Array.from({ length: 31 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + 6 - i, 1);
    return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`, label: `${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`, ahead: 6 - i };
  });
}

/** Set, raise or correct one employee's salary, with the result worked out by the payroll rules before saving. */
export default function SalaryForm({ orgId, userId, name, history, onClose, onSaved }: {
  orgId: string; userId: number; name: string; /** Every salary set so far, newest first. */ history: SalaryStructure[];
  onClose: () => void; onSaved: (message: string) => void;
}) {
  const [months] = useState(startMonths);
  const [from, setFrom] = useState(() => months.find((m) => m.ahead === 0)!.value);
  const base = salaryOn(history, from);
  const [mode, setMode] = useState<Mode>(history.length ? "percent" : "total");
  const [value, setValue] = useState("");
  const [parts, setParts] = useState<Record<string, string>>(() => Object.fromEntries(PARTS.map(({ key }) => [key, base ? String(partsOf(base)[key]) : ""])));
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ key: string; now: SalaryBreakup | null; next: SalaryBreakup } | null>(null);

  // before the first salary there is nothing to raise
  const shownMode: Mode = !base && (mode === "percent" || mode === "amount") ? "total" : mode;
  const n = Number(value);
  let gross = 0;
  if (shownMode === "parts") gross = PARTS.reduce((a, { key }) => a + Math.round(Number(parts[key]) || 0), 0);
  else if (value.trim() && Number.isFinite(n)) gross = Math.round(shownMode === "percent" ? base!.monthly_gross * (1 + n / 100) : shownMode === "amount" ? base!.monthly_gross + n : n);
  const ready = gross > 0 && (shownMode !== "parts" || Number(parts.basic) > 0);

  const flags = {
    pf_enabled: base?.pf_enabled ?? 1, pf_wage_mode: base?.pf_wage_mode, esi_enabled: base?.esi_enabled ?? 1, pt_enabled: base?.pt_enabled ?? 1, tds_enabled: base?.tds_enabled ?? 1,
  };
  const input: StructureInput | null = !ready ? null
    : shownMode === "parts" ? { split_mode: "custom", ...(Object.fromEntries(PARTS.map(({ key }) => [key, Math.round(Number(parts[key]) || 0)])) as Parts), ...flags }
    : base?.split_mode === "custom" ? { split_mode: "custom", ...scale(base, gross), ...flags }
    : { split_mode: "auto", monthly_gross: gross, ...flags };
  const key = input ? JSON.stringify([base?.id ?? null, input]) : "";

  useEffect(() => {
    if (!key) return;
    let stop = false;
    const [, next] = JSON.parse(key) as [number | null, StructureInput];
    const t = setTimeout(async () => {
      try {
        const [now, then] = await Promise.all([base ? payrollApi.preview(orgId, { ...partsOf(base), split_mode: "custom", ...flags }) : null, payrollApi.preview(orgId, next)]);
        if (!stop) { setPreview({ key, now: now?.breakup ?? null, next: then.breakup }); setError(null); }
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Could not work out this salary.");
      }
    }, 300);
    return () => { stop = true; clearTimeout(t); };
    // `key` covers the salary being raised and every input
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, orgId]);

  const result = preview?.key === key ? preview : null;
  const change = base ? gross - base.monthly_gross : 0;
  const startsIn = months.find((m) => m.value === from)!;
  const later = history.filter((h) => h.effective_from.slice(0, 7) > from.slice(0, 7)).at(-1);
  const replaced = history.find((h) => h.effective_from.slice(0, 7) === from.slice(0, 7));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!input || !result) return;
    setSaving(true);
    setError(null);
    try {
      // a month has one salary: a change in the same month replaces the earlier one
      await payrollApi.saveStructure(orgId, { ...input, user_id: userId, effective_from: replaced?.effective_from ?? from, remarks: remarks.trim() || undefined });
      onSaved(`${name}'s salary is ${inr(gross)} a month from ${startsIn.label}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the salary. Try again.");
      setSaving(false);
    }
  }

  const rows: [string, (b: SalaryBreakup) => number][] = [
    ["Fixed salary", (b) => b.components.gross], ["Basic", (b) => b.components.basic], ["House rent allowance", (b) => b.components.hra], ["Special allowance", (b) => b.components.special],
    ["Provident fund", (b) => b.deductions.employee_pf], ["ESI", (b) => b.deductions.esi_employee], ["Take-home", (b) => b.net_take_home], ["Cost to company", (b) => b.monthly_ctc],
  ];
  const notes = [
    startsIn.ahead < 0 && `Open payslips from ${startsIn.label} are recalculated. Closed months stay as they are.`,
    replaced && `This replaces the ${inr(replaced.monthly_gross)} salary set from ${monthName(replaced.effective_from)}.`,
    later && `The ${inr(later.monthly_gross)} salary set from ${monthName(later.effective_from)} still applies from then on.`,
  ].filter(Boolean) as string[];

  return (
    <LeaveSheet icon={<FaArrowTrendUp />} title={base ? "Change salary" : "Set salary"} subtitle={name} onClose={onClose} busy={saving}
      footer={(
        <>
          <button type="button" className={BTN.plain} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="salary-form" className={BTN.primary} disabled={!result || saving}>{saving ? <FaCircleNotch className="animate-spin" aria-hidden /> : null}{saving ? "Saving…" : "Save salary"}</button>
        </>
      )}>
      <form id="salary-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="salary-from" className={LABEL}>Starts from</label>
          <select id="salary-from" className={FIELD} value={from} onChange={(e) => setFrom(e.target.value)} disabled={saving}>
            {months.map((m) => <option key={m.value} value={m.value}>{m.label}{m.ahead === 0 ? " (this month)" : ""}</option>)}
          </select>
        </div>
        <Choice<Mode> label="How to set the salary" value={shownMode} disabled={saving} onChange={(m) => { setMode(m); setValue(""); }}
          options={[...(base ? [{ id: "percent" as const, label: "Raise by %" }, { id: "amount" as const, label: "Raise by ₹" }] : []), { id: "total", label: "New salary" }, { id: "parts", label: "Each part" }]} />
        {shownMode === "parts" ? (
          <div className="grid grid-cols-2 gap-3">
            {PARTS.map(({ key: k, label }) => (
              <div key={k}>
                <label htmlFor={`salary-${k}`} className={LABEL}>{label} (₹)</label>
                <input id={`salary-${k}`} type="number" inputMode="numeric" min={0} step={1} className={FIELD} value={parts[k]} disabled={saving} onChange={(e) => setParts((p) => ({ ...p, [k]: e.target.value }))} />
              </div>
            ))}
          </div>
        ) : (
          <div>
            <label htmlFor="salary-value" className={LABEL}>{shownMode === "percent" ? "Raise (%)" : shownMode === "amount" ? "Raise a month (₹)" : "Fixed salary a month (₹)"}</label>
            <input id="salary-value" type="number" inputMode="decimal" step={shownMode === "percent" ? "any" : 1} className={FIELD} value={value} disabled={saving} onChange={(e) => setValue(e.target.value)}
              placeholder={shownMode === "percent" ? "For example 10" : shownMode === "amount" ? "For example 3000" : "For example 30000"} />
            {base?.split_mode === "custom" && shownMode !== "total" ? null : <p className="mt-1.5 text-[11.5px] leading-[18px] text-hr-muted">{base?.split_mode === "custom" ? "The current split between basic and allowances is kept." : "Basic and allowances are split by the company payroll rules."}</p>}
          </div>
        )}

        {ready ? (
          <div aria-live="polite" className={`overflow-hidden rounded-xl border border-hr-line bg-white transition-opacity ${result ? "" : "opacity-60"}`}>
            <p className="flex items-baseline justify-between gap-3 bg-hr-half-soft px-3.5 py-2.5 text-[12.5px] font-semibold">
              <span>{base ? (change === 0 ? "No change" : `${change > 0 ? "Increase" : "Decrease"} of ${inr(Math.abs(change))}`) : "New salary"}</span>
              {base && change ? <span className={change > 0 ? "text-hr-success-ink" : "text-hr-absent-ink"}>{change > 0 ? "+" : "−"}{Math.abs((change / base.monthly_gross) * 100).toFixed(1).replace(/\.0$/, "")}%</span> : null}
            </p>
            <table className="w-full text-[12.5px] tabular-nums">
              <thead className="text-[11.5px] text-hr-muted"><tr className="*:px-3.5 *:pb-1 *:pt-2.5 *:font-medium"><th className="text-left">A month, full attendance</th>{base ? <th className="text-right">Now</th> : null}<th className="text-right">New</th></tr></thead>
              <tbody className="divide-y divide-hr-line">
                {rows.map(([label, get]) => (
                  <tr key={label} className="*:px-3.5 *:py-2">
                    <td>{label}</td>
                    {base ? <td className="text-right text-hr-muted">{result?.now ? inr(get(result.now)) : "…"}</td> : null}
                    <td className="text-right font-semibold">{result ? inr(get(result.next)) : "…"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {notes.length ? <ul className="space-y-1.5 rounded-xl bg-hr-late-soft px-3.5 py-2.5 text-[12px] leading-5 text-hr-late-ink">{notes.map((x) => <li key={x} className="flex gap-2"><FaCircleInfo className="mt-[3px] shrink-0" aria-hidden />{x}</li>)}</ul> : null}
        <div>
          <label htmlFor="salary-remarks" className={LABEL}>Note (optional)</label>
          <input id="salary-remarks" className={FIELD} maxLength={255} value={remarks} disabled={saving} onChange={(e) => setRemarks(e.target.value)} placeholder="For example yearly increment" />
        </div>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </LeaveSheet>
  );
}
