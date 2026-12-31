"use client";

import type { ReactNode } from "react";
import {
  FaBriefcase, FaCar, FaCheck, FaCircleHalfStroke, FaFileExcel, FaFilePdf, FaHouse, FaKitMedical, FaLandmark, FaLayerGroup, FaMugHot, FaPiggyBank, FaPlane,
  FaReceipt, FaRegClock, FaShieldHeart, FaStar, FaTriangleExclamation, FaXmark,
} from "react-icons/fa6";
import { buttonCls } from "@/components/portal-dashboard/kit";
import { PAYSLIP_DOWNLOADS, type SalaryMonth, type SalaryOverview, fmtDays, inr, pfLimitText, sandwichNote } from "@/services/payroll";

export const T = {
  green: "bg-hr-success-soft text-hr-success-ink", orange: "bg-hr-late-soft text-hr-late-ink", blue: "bg-hr-half-soft text-hr-primary",
  purple: "bg-hr-half-soft text-hr-primary", red: "bg-hr-absent-soft text-hr-absent-ink", yellow: "bg-hr-late-soft text-hr-late-ink",
} as const;
export const quietBtn = buttonCls("secondary");
export const smallIcon = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";

/** Three amounts under one heading, in the page header. */
export function MoneyGroup({ title, note, items }: { title: string; note: string; items: { label: string; value: number; icon: ReactNode; solid: string }[] }) {
  return (
    <section className="@container min-w-0 rounded-xl border border-hr-line bg-white px-3.5 pb-3 pt-2.5 md:px-4 md:pb-4 md:pt-3.5">
      <header className="flex items-baseline justify-between gap-2">
        <h3 className="whitespace-nowrap text-[13.5px] font-semibold leading-6">{title}</h3>
        <p className="truncate text-[11.5px] leading-5 text-hr-muted">{note}</p>
      </header>
      <dl className="mt-2.5 grid grid-cols-3 md:mt-3.5">
        {items.map((x, i) => (
          <div key={x.label} className={`flex min-w-0 flex-col ${i ? "border-l border-hr-field pl-2.5 @min-[340px]:pl-3" : ""}`}>
            <dt className="flex flex-col gap-1.5 text-[11.5px] leading-5 text-hr-ink @min-[340px]:text-[12.5px]">
              <span className={`flex h-[23px] w-[23px] items-center justify-center rounded-lg text-[11.5px] text-white sm:h-8 sm:w-8 sm:rounded-xl sm:text-[14px] ${x.solid}`} aria-hidden>{x.icon}</span>{x.label}
            </dt>
            <dd className={`whitespace-nowrap font-medium leading-6 tabular-nums ${x.value >= 1e7 ? "text-[11.5px] @min-[340px]:text-[13px] @min-[400px]:text-[14px]" : "text-[12px] @min-[295px]:text-[13px] @min-[340px]:text-[13.5px] @min-[400px]:text-[15px]"}`}>{inr(x.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatusTag({ status }: { status: SalaryMonth["status"] }) {
  const final = status === "finalized";
  return <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-5 ${final ? T.green : T.yellow}`}>{final ? "Final" : "Provisional"}</span>;
}

/** PDF and Excel buttons for one month. `busy` is the format being prepared. */
export function SlipButtons({ label, busy, onPick, compact = false }: { label: string; busy: "pdf" | "xlsx" | null; onPick: (kind: "pdf" | "xlsx") => void; compact?: boolean }) {
  if (!PAYSLIP_DOWNLOADS) return null;
  return (
    <div className={compact ? "flex gap-1.5" : "grid grid-cols-2 gap-2 max-sm:w-full sm:flex"}>
      {([["pdf", "PDF", <FaFilePdf key="p" aria-hidden />, "text-hr-absent-ink"], ["xlsx", "Excel", <FaFileExcel key="x" aria-hidden />, "text-hr-success-ink"]] as const).map(([kind, name, icon, color]) => (
        <button key={kind} type="button" onClick={() => onPick(kind)} disabled={Boolean(busy)} aria-label={`Download ${label} payslip as ${name}`} title={`Download ${name}`}
          className={compact
            ? `flex h-9 w-9 items-center justify-center rounded-xl border border-hr-line bg-white text-[15px] max-md:h-11 max-md:w-11 transition hover:border-hr-primary active:scale-95 disabled:opacity-50 ${color} ${busy === kind ? "animate-pulse" : ""}`
            : `inline-flex h-9 items-center justify-center gap-2 max-md:h-11 whitespace-nowrap rounded-xl px-4 text-[13px] font-semibold transition active:scale-[0.98] disabled:opacity-60 ${kind === "pdf" ? "bg-hr-primary text-white" : "border border-hr-line bg-white text-hr-success-ink hover:border-hr-success"}`}>
          {icon}{compact ? null : busy === kind ? "Preparing…" : name}
        </button>
      ))}
    </div>
  );
}

function Line({ icon, tone, label, note, value, extra, minus }: { icon: ReactNode; tone: string; label: string; note?: string; value: number; extra?: number; minus?: boolean }) {
  return (
    <li className="flex items-center gap-2.5 py-2">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] ${tone}`} aria-hidden>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium leading-5">{label}</span>
        {note ? <span className="block text-[11.5px] leading-4 text-hr-muted">{note}</span> : null}
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block text-[12.5px] font-medium leading-5">{minus && value ? "− " : ""}{inr(value)}</span>
        {extra != null && extra !== value ? <span className="block text-[11.5px] leading-4 text-hr-muted">of {inr(extra)}</span> : null}
      </span>
    </li>
  );
}

const box = "min-w-0 rounded-xl border border-hr-line bg-white px-3.5 pb-1 pt-3 sm:px-4";
const total = "flex items-center justify-between gap-3 border-t border-hr-line py-2.5 text-[13px] font-semibold tabular-nums";

/** The parts below speak to the employee; `mine` is false when HR is reading somebody else's salary. */

/** The chosen month: attendance, earnings, deductions and take-home, each shown as a sum. */
export function PayslipBody({ slip: s, mine = true }: { slip: SalaryMonth; mine?: boolean }) {
  const fixed = s.calc?.structure;
  const r = s.calc?.rates ?? {};
  const sums = [
    { label: "Fixed salary", value: s.fixed_gross, sign: "", strong: false },
    { label: "Loss of pay", value: s.lop_amount, sign: "−", strong: false },
    { label: "Deductions", value: s.total_deductions, sign: "−", strong: false },
    { label: "Take-home", value: s.net_pay, sign: "=", strong: true },
  ];
  const days = [
    { k: "Present", v: s.present_days, icon: <FaCheck />, tone: T.green }, { k: "Half days", v: s.half_days, icon: <FaCircleHalfStroke />, tone: T.yellow },
    { k: "Paid leave", v: s.paid_leave_days, icon: <FaPlane />, tone: T.blue }, { k: "Offs, holidays", v: s.weekly_off_days + s.holiday_days, icon: <FaMugHot />, tone: T.purple },
    { k: "Late marks", v: s.late_count, icon: <FaRegClock />, tone: T.orange }, { k: "Absent", v: s.absent_days, icon: <FaXmark />, tone: T.red },
    ...(s.attendance?.sandwiches ? [{ k: "Sandwich", v: s.sandwich_days ?? 0, icon: <FaLayerGroup />, tone: T.red }] : []),
  ];
  const notes = [
    s.attendance?.has_records === false && "No attendance was recorded for this month, so no salary was earned.",
    s.attendance?.offs_unpaid && s.attendance.has_records !== false && "Weekly offs and holidays are not paid, because no working day was attended or on paid leave.",
    s.not_joined_days > 0 && `${fmtDays(s.not_joined_days)} days before ${mine ? "you joined" : "the joining date"} are not paid.`,
    s.attendance?.late_leave_days && `${fmtDays(s.attendance.late_leave_days)} late-mark days were covered by casual leave, so they are not deducted.`,
    sandwichNote(s),
    s.attendance?.payroll_exception && "Attended days count as full days, with no late or half-day cut.",
  ].filter(Boolean) as string[];

  return (
    <div className="@container space-y-3">
      <dl className="grid grid-cols-2 gap-2 @min-[600px]:grid-cols-4 @min-[600px]:gap-2.5">
        {sums.map((x) => (
          <div key={x.label} className={`rounded-xl border px-3.5 py-2.5 ${x.strong ? "border-hr-nav bg-hr-nav text-white" : "border-hr-line bg-hr-subtle"}`}>
            <dt className={`text-[11.5px] leading-5 ${x.strong ? "text-hr-nav-text" : "text-hr-muted"}`}>{x.label}</dt>
            <dd className="whitespace-nowrap text-[14px] font-medium leading-6 tabular-nums @min-[700px]:text-[16px]">{x.sign ? <span className={`mr-1 font-normal ${x.strong ? "text-hr-nav-text" : "text-hr-muted"}`}>{x.sign}</span> : null}{inr(x.value)}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-3 @min-[600px]:grid-cols-2">
        <section className={`flex flex-col ${box}`}>
          <h3 className="text-[13px] font-semibold leading-5">{mine ? "What you earned" : "Earnings"}</h3>
          <ul className="flex-1 divide-y divide-hr-line">
            <Line icon={<FaBriefcase />} tone={T.blue} label="Basic" value={s.earned_basic} extra={fixed?.basic} />
            <Line icon={<FaHouse />} tone={T.purple} label="House rent allowance" value={s.earned_hra} extra={fixed?.hra} />
            {s.earned_conveyance ? <Line icon={<FaCar />} tone={T.green} label="Conveyance" value={s.earned_conveyance} extra={fixed?.conveyance} /> : null}
            {s.earned_medical ? <Line icon={<FaKitMedical />} tone={T.red} label="Medical" value={s.earned_medical} extra={fixed?.medical} /> : null}
            <Line icon={<FaStar />} tone={T.yellow} label="Special allowance" value={s.earned_special} extra={fixed?.special_allowance} />
          </ul>
          <p className={total}><span>Earned salary</span><span>{inr(s.gross_earned)}</span></p>
        </section>
        <section className={`flex flex-col ${box}`}>
          <h3 className="text-[13px] font-semibold leading-5">{mine ? "What was deducted" : "Deductions"}</h3>
          <ul className="flex-1 divide-y divide-hr-line">
            <Line minus icon={<FaPiggyBank />} tone={T.orange} label="Provident fund" note={s.pf_wages ? `${r.pf_employee_rate ?? 12}% of ${inr(s.pf_wages)}` : "Not applicable"} value={s.employee_pf} />
            <Line minus icon={<FaShieldHeart />} tone={T.red} label="ESI" note={s.calc?.esi_applicable ? `${r.esi_employee_rate ?? 0.75}% of ${s.calc.esi_wages ? inr(s.calc.esi_wages) : "earned wages"}` : "Not applicable"} value={s.esi_employee} />
            {s.professional_tax ? <Line minus icon={<FaLandmark />} tone={T.blue} label="Professional tax" note={String(r.pt_state ?? "")} value={s.professional_tax} /> : null}
            {s.tds ? <Line minus icon={<FaReceipt />} tone={T.purple} label="Income tax (TDS)" note="Monthly estimate, new regime" value={s.tds} /> : null}
          </ul>
          <p className={total}><span>Total deductions</span><span>{inr(s.total_deductions)}</span></p>
        </section>
      </div>

      <section className={`${box} pb-3!`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[13px] font-semibold leading-5">Days paid</h3>
          <p className="text-[12px] leading-5 text-hr-muted"><b className="font-semibold text-hr-ink">{fmtDays(s.payable_days)}</b> of {s.pay_basis_days} days{s.lop_days ? `, ${fmtDays(s.lop_days)} lost` : ""}</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-hr-absent-soft" aria-hidden><div className="h-full rounded-full bg-hr-success" style={{ width: `${Math.min(100, (s.payable_days / (s.pay_basis_days || 1)) * 100)}%` }} /></div>
        <dl className={`mt-3 grid grid-cols-3 gap-2 ${days.length > 6 ? "@min-[600px]:grid-cols-7" : "@min-[600px]:grid-cols-6"}`}>
          {days.map((d) => (
            <div key={d.k} className="rounded-xl border border-hr-line bg-hr-subtle px-2 py-2 text-center">
              <dd className="flex items-center justify-center gap-1.5 text-[13.5px] font-medium leading-6 tabular-nums"><span className={`flex h-5 w-5 items-center justify-center rounded-md text-[10.5px] ${d.tone}`} aria-hidden>{d.icon}</span>{fmtDays(d.v)}</dd>
              <dt className="text-[11.5px] leading-4 text-hr-ink">{d.k}</dt>
            </div>
          ))}
        </dl>
      </section>
      {notes.length ? (
        <ul className="space-y-1.5 rounded-xl bg-hr-late-soft px-3.5 py-2.5 text-[12px] leading-5 text-hr-late-ink">
          {notes.map((n) => <li key={n} className="flex gap-2"><FaTriangleExclamation className="mt-[3px] shrink-0" aria-hidden />{n}</li>)}
        </ul>
      ) : null}
    </div>
  );
}

/** PF for one month, step by step. */
export function PfSteps({ slip: s, mine = true }: { slip: SalaryMonth; mine?: boolean }) {
  const r = s.calc?.rates ?? {};
  const paid = s.earned_basic + s.earned_medical + s.earned_special, base = s.calc?.pf_base ?? paid;
  if (!s.pf_wages) return <p className="rounded-xl border border-dashed border-hr-field px-4 py-8 text-center text-[12.5px] text-hr-muted">No PF for {s.period_label}. It is worked out on the basic pay and special allowance earned.</p>;
  const steps = [
    { label: "Basic + special allowance", how: `Earned for ${fmtDays(s.payable_days)} payable days, without HRA`, value: paid },
    { label: "PF wages", how: s.calc?.structure.pf_wage_mode === "actual" ? "No limit" : `Counted ${pfLimitText(s)}${base > paid + 1 ? ". At least half of the total pay counts" : ""}`, value: s.pf_wages },
    { label: mine ? "Your share" : "Employee share", how: `${r.pf_employee_rate ?? 12}% of PF wages, from ${mine ? "your" : "the"} salary`, value: s.employee_pf },
    { label: "Employer, to PF account", how: `${r.pf_employer_rate ?? 12}% less the pension part`, value: s.employer_epf },
    { label: "Employer, to pension (EPS)", how: `${r.eps_rate ?? 8.33}% of PF wages`, value: s.employer_eps },
  ];
  return (
    <>
      <ol className="space-y-2">
        {steps.map((x, i) => (
          <li key={x.label} className="flex items-center gap-3 rounded-xl border border-hr-line bg-white px-3 py-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-hr-half-soft text-[12px] font-medium text-hr-primary" aria-hidden>{i + 1}</span>
            <span className="min-w-0 flex-1"><span className="block text-[12.5px] font-semibold leading-5">{x.label}</span><span className="block text-[11.5px] leading-4 text-hr-muted">{x.how}</span></span>
            <span className="shrink-0 text-[12.5px] font-medium tabular-nums">{inr(x.value)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-3.5 py-2.5 text-[13px] font-semibold">
        <span>Added to {mine ? "your" : "the"} PF account<span className="block text-[11.5px] font-normal leading-4 text-hr-ink">{inr(s.employee_pf)} + {inr(s.employer_epf)}</span></span>
        <span className="text-[14px] font-medium tabular-nums">{inr(s.employee_pf + s.employer_epf)}</span>
      </p>
    </>
  );
}

/** The agreed salary at full attendance, up to the cost to company. */
export function FixedSalary({ data, mine = true }: { data: Pick<SalaryOverview, "breakup">; mine?: boolean }) {
  const b = data.breakup;
  if (!b) return null;
  const rows: [string, number, "+" | "−" | "=" | ""][] = [
    ["Basic", b.components.basic, ""], ["House rent allowance", b.components.hra, "+"], ...(b.components.conveyance ? [["Conveyance", b.components.conveyance, "+"] as [string, number, "+"]] : []), ...(b.components.medical ? [["Medical", b.components.medical, "+"] as [string, number, "+"]] : []), ["Special allowance", b.components.special, "+"],
    ["Fixed salary", b.components.gross, "="], ["Provident fund (PF)", b.deductions.employee_pf, "−"], ["ESI", b.deductions.esi_employee, "−"],
    ...(b.deductions.professional_tax + b.deductions.tds ? [["Taxes", b.deductions.professional_tax + b.deductions.tds, "−"] as [string, number, "−"]] : []), ["Take-home at full attendance", b.net_take_home, "="],
  ];
  return (
    <>
      <dl className="divide-y divide-hr-line tabular-nums">
        {rows.map(([k, v, sign]) => (
          <div key={k} className={`flex items-center justify-between gap-3 py-[7px] text-[12.5px] leading-5 ${sign === "=" ? "font-semibold" : ""}`}>
            <dt>{k}</dt><dd className="whitespace-nowrap font-medium">{sign === "+" || sign === "−" ? <span className="mr-1 font-normal text-hr-muted">{sign}</span> : null}{inr(v)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2.5 rounded-xl bg-hr-half-soft px-3.5 py-2.5">
        <p className="flex items-baseline justify-between gap-3 text-[12.5px] font-semibold"><span>Cost to company, a year</span><span className="text-[14px] font-medium tabular-nums">{inr(b.annual_ctc)}</span></p>
        <p className="text-[11.5px] leading-[18px] text-hr-primary">{inr(b.monthly_ctc)} a month: fixed salary plus {inr(b.employer.total)} {mine ? "your" : "the"} employer adds for PF, pension{b.employer.esi ? ", ESI" : ""} and gratuity.</p>
      </div>
    </>
  );
}
