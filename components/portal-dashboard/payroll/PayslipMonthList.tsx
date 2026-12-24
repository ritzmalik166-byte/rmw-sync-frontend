"use client";

import { useState } from "react";
import { MdDownload, MdLock, MdVisibility } from "react-icons/md";
import { type PayslipMonth, type SalaryOverview, downloadPayslipPdf, fmtDays, inr } from "@/services/payroll";
import { fmtDate } from "@/lib/employeePortal";

/**
 * Payslip months, newest first. The current month is shown locked: its final salary appears
 * only after the month ends (from the 1st of the next month).
 */
export default function PayslipMonthList({ overview, orgId, userId, selected, onView }: {
  overview: SalaryOverview; orgId: string; userId?: number | string;
  selected?: { year: number; month: number } | null; onView: (m: PayslipMonth) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cur = overview.current_month;

  const download = async (m: PayslipMonth) => {
    const key = `${m.year}-${m.month}`;
    setBusy(key);
    setError(null);
    try {
      await downloadPayslipPdf(orgId, m.year, m.month, userId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      {error ? <p className="mb-2 border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{error}</p> : null}
      <ul className="divide-y divide-slate-100 border border-slate-200 bg-white">
        {overview.structure ? (
          <li className="flex items-center gap-3 bg-slate-50 px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-slate-200 text-slate-500"><MdLock /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-slate-700">{cur.label}</p>
              <p className="text-[11.5px] text-slate-500">Month in progress · final salary and payslip on {fmtDate(cur.payslip_available_from, { day: "numeric", month: "short", year: "numeric" })}</p>
            </div>
          </li>
        ) : null}
        {overview.payslips.map((m) => {
          const key = `${m.year}-${m.month}`;
          const active = selected?.year === m.year && selected?.month === m.month;
          return (
            <li key={key} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${active ? "bg-sky-50/70" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-slate-900">{m.label}</p>
                <p className="text-[11.5px] text-slate-500">
                  {m.status === "not_generated"
                    ? "Ready — calculated when you open it"
                    : `${fmtDays(m.payable_days)} payable days${m.lop_days ? ` · ${fmtDays(m.lop_days)} LOP` : ""} · ${m.status === "finalized" ? "Final" : "Provisional"}`}
                </p>
              </div>
              {m.net_pay != null ? <p className="text-[13px] font-semibold tabular-nums text-slate-900">{inr(m.net_pay)}</p> : null}
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onView(m)}
                  className={`inline-flex h-8 items-center gap-1 border px-2.5 text-[11.5px] font-medium transition ${active ? "border-[#008CD3] bg-[#008CD3] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-[#008CD3] hover:text-[#008CD3]"}`}>
                  <MdVisibility /> View
                </button>
                <button type="button" onClick={() => download(m)} disabled={busy === key}
                  className="inline-flex h-8 items-center gap-1 border border-slate-300 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 transition hover:border-[#008CD3] hover:text-[#008CD3] disabled:opacity-50">
                  <MdDownload /> {busy === key ? "…" : "PDF"}
                </button>
              </div>
            </li>
          );
        })}
        {!overview.payslips.length ? (
          <li className="px-4 py-6 text-center text-[12px] text-slate-500">
            {overview.structure ? "Your first payslip will appear after your first full month." : "No salary structure assigned yet."}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
