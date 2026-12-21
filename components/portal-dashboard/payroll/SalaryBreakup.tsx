"use client";

import type { ReactNode } from "react";
import { type PayrollRates, type SalaryBreakup as Breakup, inr } from "@/services/payroll";

function Row({ label, hint, value, strong, tone }: { label: ReactNode; hint?: ReactNode; value: ReactNode; strong?: boolean; tone?: "minus" | "plus" }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? "font-semibold text-slate-900" : "text-slate-700"}`}>
      <div className="min-w-0">
        <p className="text-[13px]">{label}</p>
        {hint ? <p className="text-[11.5px] font-normal text-slate-400">{hint}</p> : null}
      </div>
      <p className={`shrink-0 text-[13.5px] tabular-nums ${tone === "minus" ? "text-rose-600" : tone === "plus" ? "text-emerald-700" : ""}`}>
        {tone === "minus" ? "− " : ""}{value}
      </p>
    </div>
  );
}

/**
 * Monthly salary structure at full attendance: earnings, employee deductions (EPF / ESI / PT / TDS),
 * net take-home and the employer's PF/ESI on top (CTC).
 */
export default function SalaryBreakup({ breakup, rates, pfWageMode, compact = false }: {
  breakup: Breakup; rates?: PayrollRates | null; pfWageMode?: string; compact?: boolean;
}) {
  const c = breakup.components;
  const d = breakup.deductions;
  const e = breakup.employer;
  const ceiling = rates?.pf_wage_ceiling ?? 15000;
  const capped = pfWageMode !== "actual" && c.basic > ceiling;
  const pfHint = breakup.pf.pf_wages
    ? `${rates?.pf_employee_rate ?? 12}% of PF wages ${inr(breakup.pf.pf_wages)}${capped ? ` (basic capped at ${inr(ceiling)})` : " (basic)"}`
    : "PF not applicable";

  return (
    <div className={`grid gap-5 ${compact ? "" : "lg:grid-cols-3"}`}>
      <div>
        <h3 className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">Earnings (monthly)</h3>
        <div className="divide-y divide-slate-100">
          <Row label="Basic salary" hint="50% of gross — PF is calculated on this" value={inr(c.basic)} />
          <Row label="House rent allowance (HRA)" value={inr(c.hra)} />
          <Row label="Conveyance allowance" value={inr(c.conveyance)} />
          <Row label="Medical allowance" value={inr(c.medical)} />
          <Row label="Special allowance" value={inr(c.special)} />
          <Row label="Gross salary" value={inr(c.gross)} strong />
        </div>
      </div>
      <div>
        <h3 className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">Deductions (from your salary)</h3>
        <div className="divide-y divide-slate-100">
          <Row label="Provident fund (EPF)" hint={pfHint} value={inr(d.employee_pf)} tone="minus" />
          <Row label="ESI" hint={breakup.esi_applicable ? `${rates?.esi_employee_rate ?? 0.75}% of gross` : `Not applicable (gross above ${inr(rates?.esi_wage_limit ?? 21000)})`} value={inr(d.esi_employee)} tone="minus" />
          <Row label="Professional tax" hint={rates?.pt_enabled ? rates?.pt_state : `None in ${rates?.pt_state || "this state"}`} value={inr(d.professional_tax)} tone="minus" />
          <Row label="Income tax (TDS)" hint={d.tds ? `New regime estimate · ${inr(breakup.tds_annual.total)} a year` : "Nil — income within ₹12 lakh rebate"} value={inr(d.tds)} tone="minus" />
          <Row label="Total deductions" value={inr(d.total)} strong />
        </div>
        <div className="mt-3 flex items-center justify-between border border-sky-200 bg-sky-50 px-3 py-3">
          <span className="text-[13px] font-semibold text-sky-900">Net take-home</span>
          <span className="text-xl font-bold tabular-nums text-[#008CD3]">{inr(breakup.net_take_home)}</span>
        </div>
      </div>
      <div>
        <h3 className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">Paid by employer (on top)</h3>
        <div className="divide-y divide-slate-100">
          <Row label="EPS — pension" hint={`${rates?.eps_rate ?? 8.33}% of wages up to ${inr(ceiling)}`} value={inr(e.eps)} tone="plus" />
          <Row label="EPF — employer share" hint="12% minus EPS" value={inr(e.epf)} tone="plus" />
          <Row label="EDLI insurance" hint={`${rates?.edli_rate ?? 0.5}%`} value={inr(e.edli)} tone="plus" />
          <Row label="PF admin charges" hint={`${rates?.pf_admin_rate ?? 0.5}%`} value={inr(e.pf_admin)} tone="plus" />
          {breakup.esi_applicable ? <Row label="ESI — employer" hint={`${rates?.esi_employer_rate ?? 3.25}%`} value={inr(e.esi)} tone="plus" /> : null}
          <Row label="Cost to company (month)" value={inr(breakup.monthly_ctc)} strong />
          <Row label="Cost to company (year)" value={inr(breakup.annual_ctc)} strong />
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
          Your PF account receives {inr(d.employee_pf + e.epf)} a month (your {inr(d.employee_pf)} + employer {inr(e.epf)}); {inr(e.eps)} goes to your pension (EPS).
        </p>
      </div>
    </div>
  );
}
