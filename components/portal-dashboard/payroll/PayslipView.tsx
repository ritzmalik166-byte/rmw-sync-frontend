"use client";

import { useState, type ReactNode } from "react";
import { MdDownload, MdExpandLess, MdExpandMore } from "react-icons/md";
import { type Payslip, downloadPayslipPdf, fmtDays, inr, sandwichNote } from "@/services/payroll";

const KIND_META: Record<string, { label: string; cls: string }> = {
  present: { label: "Present", cls: "bg-emerald-50 text-emerald-700" },
  regularized: { label: "Regularized", cls: "bg-teal-50 text-teal-700" },
  half_day: { label: "Half day", cls: "bg-amber-50 text-amber-700" },
  short_leave: { label: "Short leave", cls: "bg-amber-50 text-amber-700" },
  absent: { label: "Absent", cls: "bg-rose-50 text-rose-700" },
  paid_leave: { label: "Paid leave", cls: "bg-sky-50 text-sky-700" },
  unpaid_leave: { label: "Unpaid leave", cls: "bg-rose-50 text-rose-700" },
  weekly_off: { label: "Weekly off", cls: "bg-slate-100 text-slate-600" },
  holiday: { label: "Holiday", cls: "bg-violet-50 text-violet-700" },
  not_joined: { label: "Before joining", cls: "bg-slate-50 text-slate-400" },
};

function Tile({ label, value, tone }: { label: string; value: ReactNode; tone?: "good" | "bad" | "brand" }) {
  const color = tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-600" : tone === "brand" ? "text-[#008CD3]" : "text-slate-900";
  return (
    <div className="border border-slate-200 bg-white px-3 py-2.5">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}

const time = (v: string | null) => (v ? v.slice(11, 16) : "—");

/** Full payslip for one month: attendance → payable days, earnings, deductions, net pay, employer PF, day-by-day log. */
export default function PayslipView({ slip, orgId, userId }: { slip: Payslip; orgId: string; userId?: number | string }) {
  const [showDays, setShowDays] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = slip.calc?.structure;
  const r = slip.calc?.rates ?? {};
  const days = slip.attendance?.days ?? [];

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      await downloadPayslipPdf(orgId, slip.period_year, slip.period_month, userId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const earnings: [string, number | undefined, number][] = [
    ["Basic", s?.basic, slip.earned_basic],
    ["House rent allowance", s?.hra, slip.earned_hra],
    ["Conveyance allowance", s?.conveyance, slip.earned_conveyance],
    ["Medical allowance", s?.medical, slip.earned_medical],
    ["Special allowance", s?.special_allowance, slip.earned_special],
  ];
  const deductions: [string, string, number][] = [
    ["Provident fund (EPF)", `12% of PF wages ${inr(slip.pf_wages)}`, slip.employee_pf],
    ["ESI", slip.calc?.esi_applicable ? "0.75% of gross earned" : "Not applicable", slip.esi_employee],
    ["Professional tax", r.pt_enabled ? String(r.pt_state ?? "") : "Not applicable", slip.professional_tax],
    ["Income tax (TDS)", slip.tds ? "New regime, monthly estimate" : "Nil", slip.tds],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#008CD3]">Salary slip</p>
          <h2 className="text-xl font-semibold text-slate-900">{slip.period_label}</h2>
          <p className="text-[11.5px] text-slate-500">
            {slip.employee?.name} · {slip.employee?.emp_code ?? "—"} · {slip.payslip_no}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-[11px] font-semibold ${slip.status === "finalized" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {slip.status === "finalized" ? "Final" : "Provisional — not yet finalized by HR"}
          </span>
          <button type="button" onClick={download} disabled={downloading}
            className="inline-flex h-9 items-center gap-1.5 bg-[#008CD3] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0077b3] disabled:opacity-60">
            <MdDownload className="text-base" /> {downloading ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </div>
      {error ? <p className="border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{error}</p> : null}

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <Tile label="Days in month" value={slip.days_in_month} />
        <Tile label="Present" value={fmtDays(slip.present_days)} tone="good" />
        <Tile label="Half days" value={fmtDays(slip.half_days)} />
        <Tile label="Paid leave" value={fmtDays(slip.paid_leave_days)} />
        <Tile label="Weekly off / hol." value={fmtDays(slip.weekly_off_days + slip.holiday_days)} />
        <Tile label="Absent" value={fmtDays(slip.absent_days)} tone={slip.absent_days ? "bad" : undefined} />
        <Tile label="Late marks" value={slip.late_count} />
        <Tile label="Late deduction" value={`${fmtDays(slip.late_deduction_days)} d`} tone={slip.late_deduction_days ? "bad" : undefined} />
        <Tile label="Unpaid leave" value={fmtDays(slip.unpaid_leave_days)} tone={slip.unpaid_leave_days ? "bad" : undefined} />
        <Tile label="Regularized" value={fmtDays(slip.regularized_days)} />
        {slip.attendance?.sandwiches ? <Tile label="Sandwich days" value={`${fmtDays(slip.sandwich_days)} d`} tone={slip.sandwich_days ? "bad" : undefined} /> : null}
        <Tile label="Loss of pay" value={`${fmtDays(slip.lop_days)} d`} tone={slip.lop_days ? "bad" : undefined} />
        <Tile label="Payable days" value={`${fmtDays(slip.payable_days)} / ${slip.pay_basis_days}`} tone="brand" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border border-slate-200 bg-white">
          <header className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <span>Earnings</span><span className="w-24 text-right">Fixed</span><span className="w-24 text-right">Earned</span>
          </header>
          {earnings.map(([label, fixed, earned]) => (
            <div key={label} className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-slate-100 px-4 py-2 text-[12px]">
              <span className="text-slate-700">{label}</span>
              <span className="w-24 text-right tabular-nums text-slate-400">{inr(fixed)}</span>
              <span className="w-24 text-right tabular-nums text-slate-900">{inr(earned)}</span>
            </div>
          ))}
          <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-2.5 text-[12.5px] font-semibold">
            <span>Gross earnings</span>
            <span className="w-24 text-right tabular-nums text-slate-500">{inr(slip.fixed_gross)}</span>
            <span className="w-24 text-right tabular-nums">{inr(slip.gross_earned)}</span>
          </div>
          {slip.lop_amount ? (
            <p className="border-t border-slate-100 px-4 py-2 text-[11.5px] text-rose-600">
              Loss of pay {inr(slip.lop_amount)} — earned = fixed × {fmtDays(slip.payable_days)} ÷ {slip.pay_basis_days} days
            </p>
          ) : null}
        </section>

        <section className="border border-slate-200 bg-white">
          <header className="flex justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <span>Deductions</span><span>Amount</span>
          </header>
          {deductions.map(([label, hint, amount]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 border-b border-slate-100 px-4 py-2">
              <div>
                <p className="text-[12px] text-slate-700">{label}</p>
                <p className="text-[11px] text-slate-400">{hint}</p>
              </div>
              <span className="text-[12px] tabular-nums text-slate-900">{inr(amount)}</span>
            </div>
          ))}
          <div className="flex justify-between px-4 py-2.5 text-[12.5px] font-semibold">
            <span>Total deductions</span><span className="tabular-nums">{inr(slip.total_deductions)}</span>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border border-sky-200 bg-sky-50 px-4 py-3">
        <div>
          <p className="text-[12px] font-semibold text-sky-900">Net pay (take home)</p>
          <p className="text-[11.5px] text-sky-800/80">Gross earned {inr(slip.gross_earned)} − deductions {inr(slip.total_deductions)}</p>
        </div>
        <p className="text-2xl font-bold tabular-nums text-[#008CD3]">{inr(slip.net_pay)}</p>
      </div>

      <section className="border border-slate-200 bg-white px-4 py-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Employer contributions (not deducted from salary)</h3>
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-3">
          {([
            ["EPS — pension 8.33%", slip.employer_eps], ["EPF — employer 3.67%", slip.employer_epf], ["EDLI 0.5%", slip.employer_edli],
            ["PF admin 0.5%", slip.employer_pf_admin], ["ESI 3.25%", slip.employer_esi], ["Cost to company", slip.ctc_month],
          ] as [string, number][]).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-slate-500">{k}</dt><dd className="tabular-nums font-medium text-slate-900">{inr(v)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[11px] text-slate-500">
          PF account credit this month: {inr(slip.employee_pf + slip.employer_epf)} (employee {inr(slip.employee_pf)} + employer {inr(slip.employer_epf)}); pension (EPS) {inr(slip.employer_eps)}.
        </p>
      </section>

      <ul className="space-y-1 text-[11.5px] leading-relaxed text-slate-500">
        <li>• Loss-of-pay days = absent days + {String(r.half_day_lop ?? 0.5)} per half day + unpaid leave + {String(r.late_deduction_days ?? 1)} day for every {String(r.lates_per_deduction ?? 3)} late marks. Approved regularizations count as present; approved paid leave is paid.</li>
        <li>• EPF is {String(r.pf_employee_rate ?? 12)}% of earned basic{s?.pf_wage_mode === "actual" ? "" : `, capped at ${inr(Number(r.pf_wage_ceiling ?? 15000))} PF wages`}. The employer adds 12%: EPS 8.33% (pension) on wages up to {inr(Number(r.pf_wage_ceiling ?? 15000))} and the rest to EPF.</li>
        {slip.attendance?.late_leave_days ? <li>• {fmtDays(slip.attendance.late_leave_days)} day(s) of leave from late marks were covered by casual leave, so they are not deducted here.</li> : null}
        {slip.sandwich_days ? <li>• {sandwichNote(slip)}</li> : null}
        {slip.attendance?.payroll_exception ? <li>• Payroll exception: attended days count as full days (no late or half-day deduction).</li> : null}
        {slip.attendance?.offs_unpaid ? <li className="text-rose-600">• Weekly offs and holidays are not paid this month because no working day was attended or on paid leave.</li> : null}
        {slip.attendance?.has_records === false ? <li className="text-rose-600">• No attendance was recorded for this month.</li> : null}
      </ul>

      {days.length ? (
        <section className="border border-slate-200 bg-white">
          <button type="button" onClick={() => setShowDays((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-left">
            <span className="text-[12.5px] font-semibold text-slate-900">Day-by-day attendance used for this payslip</span>
            {showDays ? <MdExpandLess className="text-xl text-slate-500" /> : <MdExpandMore className="text-xl text-slate-500" />}
          </button>
          {showDays ? (
            <div className="max-h-[420px] overflow-auto border-t border-slate-100">
              <table className="w-full text-[11.5px]">
                <thead className="sticky top-0 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <tr><th className="px-4 py-2">Date</th><th className="px-2 py-2">Counted as</th><th className="px-2 py-2">In</th><th className="px-2 py-2">Out</th><th className="px-2 py-2 text-right">LOP</th><th className="px-4 py-2">Note</th></tr>
                </thead>
                <tbody>
                  {days.map((d) => {
                    const meta = KIND_META[d.kind] ?? { label: d.kind, cls: "bg-slate-50 text-slate-600" };
                    return (
                      <tr key={d.date} className="border-t border-slate-100">
                        <td className="whitespace-nowrap px-4 py-1.5 tabular-nums text-slate-700">{d.date.slice(8)} {d.weekday ?? ""}</td>
                        <td className="px-2 py-1.5">
                          <span className={`px-1.5 py-0.5 text-[11px] font-medium ${meta.cls}`}>{meta.label}</span>
                          {d.late ? <span className="ml-1 bg-orange-50 px-1.5 py-0.5 text-[11px] font-medium text-orange-700">Late {d.late_by_min ? `${d.late_by_min}m` : ""}</span> : null}
                        </td>
                        <td className="px-2 py-1.5 tabular-nums text-slate-600">{time(d.check_in)}</td>
                        <td className="px-2 py-1.5 tabular-nums text-slate-600">{time(d.check_out)}</td>
                        <td className={`px-2 py-1.5 text-right tabular-nums ${d.lop ? "font-semibold text-rose-600" : "text-slate-300"}`}>{d.lop ? fmtDays(d.lop) : "0"}</td>
                        <td className="px-4 py-1.5 text-slate-500">{d.note ?? ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
