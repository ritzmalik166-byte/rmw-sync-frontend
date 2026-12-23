"use client";

import { useState } from "react";
import { FaArrowTrendDown, FaArrowTrendUp, FaCircleNotch, FaClockRotateLeft, FaFlag, FaTrashCan } from "react-icons/fa6";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { T, smallIcon } from "@/components/portal-dashboard/my-salary/salaryUi";
import { type SalaryStructure, inr, payrollApi } from "@/services/payroll";
import { monthName, salaryOn } from "./salaryChange";

/** Every salary this employee has had, newest first. */
export default function SalaryChanges({ orgId, history, canEdit, onChange, onRemoved }: {
  orgId: string; history: SalaryStructure[]; canEdit: boolean; onChange: () => void; onRemoved: (message: string) => Promise<void>;
}) {
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [today] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; });
  const current = salaryOn(history, today);

  async function remove(h: SalaryStructure) {
    setBusy(true);
    setError(null);
    try {
      await payrollApi.deleteStructure(orgId, h.id);
      await onRemoved(`The salary set from ${monthName(h.effective_from)} was removed.`);
      setAsking(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove this salary.");
    }
    setBusy(false);
  }

  return (
    <HomeCard icon={<FaClockRotateLeft />} iconClassName={`${T.purple} ${smallIcon}`} title="Salary changes" subtitle="Fixed salary a month, newest first"
      action={canEdit ? <button type="button" className={BTN.primary} onClick={onChange}><FaArrowTrendUp aria-hidden /> {history.length ? "Change salary" : "Set salary"}</button> : null}>
      {error ? <div className="mb-3"><ErrorNote>{error}</ErrorNote></div> : null}
      {history.length ? (
        <ul className="grid gap-2.5">
          {history.map((h, i) => {
            const before = history[i + 1];
            const diff = before ? h.monthly_gross - before.monthly_gross : 0;
            const upcoming = h.effective_from.slice(0, 7) > today.slice(0, 7);
            return (
              <li key={h.id} className={`rounded-2xl border p-3 ${h === current ? "border-[#5a34cb] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/60"}`}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[16px] ${!before ? T.blue : diff < 0 ? T.red : T.green}`} aria-hidden>{!before ? <FaFlag /> : diff < 0 ? <FaArrowTrendDown /> : <FaArrowTrendUp />}</span>
                  <div className="min-w-0 flex-1 basis-[180px]">
                    <p className="flex flex-wrap items-center gap-x-2 text-[14.5px] font-semibold leading-6">From {monthName(h.effective_from)}{h === current ? <span className={`rounded-lg px-2 text-[11.5px] leading-5 ${T.green}`}>Current</span> : upcoming ? <span className={`rounded-lg px-2 text-[11.5px] leading-5 ${T.yellow}`}>Upcoming</span> : null}</p>
                    <p className="text-[12.5px] leading-[18px] text-[#4a4d78] [overflow-wrap:anywhere]">{before ? (diff ? `${diff > 0 ? "Up" : "Down"} ${inr(Math.abs(diff))} (${Math.abs((diff / before.monthly_gross) * 100).toFixed(1).replace(/\.0$/, "")}%)` : "Same total") : "First salary"}{h.remarks ? ` · ${h.remarks}` : ""}</p>
                  </div>
                  <dl className="flex gap-5 text-right tabular-nums max-sm:w-full max-sm:justify-between max-sm:text-left">
                    {([["Fixed", h.monthly_gross], ["Basic", h.basic], ["CTC", h.monthly_ctc]] as const).map(([k, v]) => <div key={k}><dt className="text-[12px] leading-4 text-[#4a4d78]">{k}</dt><dd className="text-[14.5px] font-medium leading-6">{inr(v)}</dd></div>)}
                  </dl>
                  {/* the only salary can be changed, not removed */}
                  {canEdit && history.length > 1 ? <button type="button" onClick={() => { setAsking(h.id); setError(null); }} aria-label={`Remove the salary from ${monthName(h.effective_from)}`} title="Remove" className="flex h-10 w-10 items-center justify-center rounded-xl text-[14px] text-[#b80f36] transition hover:bg-[#fdd9de]"><FaTrashCan aria-hidden /></button> : null}
                </div>
                {asking === h.id ? (
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[#e9e0e6] pt-3">
                    <p className="min-w-0 flex-1 basis-[220px] text-[13.5px] leading-5">Remove this salary? Open payslips are recalculated without it.</p>
                    <button type="button" className={BTN.plain} disabled={busy} onClick={() => setAsking(null)}>Keep</button>
                    <button type="button" className={BTN.danger} disabled={busy} onClick={() => remove(h)}>{busy ? <FaCircleNotch className="animate-spin" aria-hidden /> : null} Remove</button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <HomeEmpty>No salary has been set for this employee yet.</HomeEmpty>}
    </HomeCard>
  );
}
