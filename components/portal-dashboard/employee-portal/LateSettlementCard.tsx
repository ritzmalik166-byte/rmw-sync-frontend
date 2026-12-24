"use client";

import { useState } from "react";
import { FaCalendarCheck, FaTriangleExclamation, FaWallet } from "react-icons/fa6";
import { MONTHS, fmtDate, postAttendancePolicy, useEmployeePortal } from "@/lib/employeePortal";

type Settlement = {
  id: number; period_year: number; period_month: number; late_count: number; penalty_days: number; status: "pending" | "settled";
  choice: "leave" | "salary" | "auto" | null; leave_days_used: number; salary_days: number; decide_by: string;
};
type SettlementData = { leave_left: number; settlements: Settlement[] };
const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/** Month-end alert: lates that became leave, with the choice between casual leave and salary. `userId` = HR view, read only. */
export default function LateSettlementCard({ orgId, userId }: { orgId: string; userId?: string | number }) {
  const { data, reload } = useEmployeePortal<SettlementData>(orgId, "late-settlements", userId ? { user_id: userId } : {});
  const [busy, setBusy] = useState<"leave" | "salary" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const pending = data?.settlements.find((s) => s.status === "pending");

  async function choose(choice: "leave" | "salary") {
    if (!pending || busy) return;
    setBusy(choice);
    setError(null);
    try {
      const after = await postAttendancePolicy<SettlementData>(orgId, `late-settlements/${pending.id}/choice`, { choice });
      const s = after.settlements.find((x) => x.id === pending.id);
      setDone(!s ? "Your lates were corrected, so nothing is deducted."
        : [s.leave_days_used ? `${days(s.leave_days_used)} of casual leave used` : "", s.salary_days ? `${days(s.salary_days)} will be deducted from your salary` : ""].filter(Boolean).join(". ") + ".");
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your choice");
    } finally {
      setBusy(null);
    }
  }

  if (done) return <p role="status" className="rounded-xl bg-[#c9ecd0] px-4 py-2.5 text-[12.5px] font-medium text-[#0a7040]">{done}</p>;
  if (!pending || !data) return null;
  const left = data.leave_left;
  const fromLeave = Math.min(left, pending.penalty_days);
  const rest = pending.penalty_days - fromLeave;
  const btn = "inline-flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition disabled:pointer-events-none disabled:opacity-50";

  return (
    <section aria-labelledby="late-alert" className="flex flex-col gap-3.5 rounded-[18px] border border-[#f3c98f] bg-[#fff1de] p-4 text-[#0b0b4f] lg:flex-row lg:items-center lg:px-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fb8c1a] text-[16.5px] text-white max-lg:hidden" aria-hidden><FaTriangleExclamation /></span>
      <div className="min-w-0 flex-1">
        <h2 id="late-alert" className="text-[14px] font-bold leading-6 tracking-[-0.02em]">
          {pending.late_count} lates in {MONTHS[pending.period_month - 1]} {pending.period_year} = {days(pending.penalty_days)} of leave
        </h2>
        <p className="mt-0.5 text-[12.5px] leading-5 text-[#5a3a12]">
          {left > 0
            ? <>Choose by <b>{fmtDate(pending.decide_by)}</b>. If nothing is chosen, casual leave is used automatically ({days(left)} left).</>
            : <>No casual leave is left, so {days(pending.penalty_days)} will be deducted from salary.</>}
        </p>
        {error ? <p role="alert" className="mt-1.5 text-[12.5px] font-semibold text-[#9c0d2e]">{error}</p> : null}
      </div>
      {!userId ? (
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          {left > 0 ? (
            <button type="button" disabled={busy !== null} onClick={() => void choose("leave")} className={`${btn} bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white hover:brightness-110`}>
              <FaCalendarCheck aria-hidden />{busy === "leave" ? "Saving…" : `Use ${days(fromLeave)} of leave${rest ? ` + ${days(rest)} salary` : ""}`}
            </button>
          ) : null}
          <button type="button" disabled={busy !== null} onClick={() => void choose("salary")} className={`${btn} border border-[#e2c9a6] bg-white hover:border-[#5a34cb] hover:text-[#5a34cb]`}>
            <FaWallet aria-hidden />{busy === "salary" ? "Saving…" : `Deduct ${days(pending.penalty_days)} of salary`}
          </button>
        </div>
      ) : null}
    </section>
  );
}
