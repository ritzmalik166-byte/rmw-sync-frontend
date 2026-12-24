"use client";

import type { ReactNode } from "react";
import { FaCalendarDays, FaClock, FaCodeCompare, FaFileInvoice, FaScissors, FaWallet } from "react-icons/fa6";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { PageHero } from "@/components/portal-dashboard/home/PageHero";
import { PayslipBody } from "@/components/portal-dashboard/my-salary/salaryUi";
import { fmtDate } from "@/lib/employeePortal";
import type { ShiftSalaryData } from "@/lib/shiftAttendance";
import { type PayslipDay, fmtDays, inr } from "@/services/payroll";
import { HeroArt, Notice, TestTag, UsedShifts } from "./shiftUi";

const REASON: Record<string, string> = { absent: "Absent", half_day: "Half day", short_leave: "Short leave", unpaid_leave: "Unpaid leave", weekly_off: "Weekly off not paid", holiday: "Holiday not paid", present: "Late", paid_leave: "Leave" };

/** Signed difference in rupees. */
export function Difference({ value }: { value: number }) {
  return <span className={`whitespace-nowrap font-semibold tabular-nums ${value > 0 ? "text-[#0a7f45]" : value < 0 ? "text-[#b80f36]" : "text-[#4a4d78]"}`}>{value ? `${value > 0 ? "+" : "−"} ${inr(Math.abs(value))}` : "Same"}</span>;
}

/** One person's salary for a month from their shift, next to the current calculation. */
export default function ShiftSalaryView({ data, hr = false, actions }: { data: ShiftSalaryData; hr?: boolean; actions: ReactNode }) {
  const { slip, current, period } = data;
  const costly: PayslipDay[] = (slip?.attendance?.days ?? []).filter((d) => d.lop > 0 || d.late);
  const rows: [string, ReactNode, ReactNode][] = slip && current ? [
    ["Days paid", fmtDays(current.payable_days), fmtDays(slip.payable_days)], ["Days lost", fmtDays(current.lop_days), fmtDays(slip.lop_days)], ["Take-home", inr(current.net_pay), inr(slip.net_pay)],
  ] : [];
  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero keepFacts eyebrow={<TestTag />} title={hr ? data.employee.user_name : "Shift based salary calculation"} text={hr ? [data.employee.emp_code, data.employee.department_name, "shift based salary"].filter(Boolean).join(" · ") : "Your salary, worked out from the days and hours of your own shift."} art={<HeroArt src="/portal/employee/art-vault.svg" />}
        facts={[{ label: "Take-home", value: slip ? inr(slip.net_pay) : "—", icon: <FaWallet /> }, { label: "Days paid", value: slip ? fmtDays(slip.payable_days) : "—", icon: <FaCalendarDays /> }, { label: "Days lost", value: slip ? fmtDays(slip.lop_days) : "—", icon: <FaScissors /> }]} actions={<div className="flex w-full flex-wrap gap-2.5">{actions}</div>} />
      {period.in_progress ? <Notice><b className="font-semibold">Estimate.</b> {period.label} is not over yet, so the days still to come are counted as worked.</Notice> : null}
      {slip ? (
        <div className="grid items-start gap-[14px] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <HomeCard icon={<FaFileInvoice />} iconClassName="bg-[#ece5ff] text-[#5a34cb]" title={`${period.label} salary`} subtitle="Shift based, for testing only"><PayslipBody slip={slip} /></HomeCard>
          <div className="grid items-start gap-[14px] md:max-xl:grid-cols-2">
            <HomeCard icon={<FaCodeCompare />} iconClassName="bg-[#deecfd] text-[#0b62c8]" title="Compared with now" subtitle="The same punches, both ways">
              {current ? (
                <table className="w-full text-[12.5px] leading-5 tabular-nums">
                  <thead><tr className="text-left text-[11.5px] text-[#4a4d78]"><th className="pb-1.5 font-medium"><span className="sr-only">Figure</span></th><th className="pb-1.5 text-right font-medium">Current</th><th className="pb-1.5 text-right font-medium">Shift based</th></tr></thead>
                  <tbody>{rows.map(([k, a, b]) => <tr key={k} className="border-t border-[#f0e8f0]"><th scope="row" className="py-2 text-left font-medium">{k}</th><td className="py-2 text-right">{a}</td><td className="py-2 text-right font-semibold">{b}</td></tr>)}</tbody>
                  <tfoot><tr className="border-t border-[#e9e0e6]"><th scope="row" className="pt-2.5 text-left font-semibold">Difference</th><td colSpan={2} className="pt-2.5 text-right text-[13.5px]"><Difference value={slip.net_pay - current.net_pay} /></td></tr></tfoot>
                </table>
              ) : <HomeEmpty>There is no current payslip for this month.</HomeEmpty>}
            </HomeCard>
            <HomeCard icon={<FaScissors />} iconClassName="bg-[#fdd9de] text-[#c4123b]" title="Days that cost pay" subtitle={slip.late_deduction_days ? `${slip.late_count} late marks cost ${fmtDays(slip.late_deduction_days)} extra ${slip.late_deduction_days === 1 ? "day" : "days"}` : "Absences, half days and late marks"}>
              {costly.length ? (
                <ul className="max-h-[360px] divide-y divide-[#f0e8f0] overflow-y-auto pr-2.5 [scrollbar-width:thin]">
                  {costly.map((d) => (
                    <li key={d.date} className="flex items-start justify-between gap-3 py-2 text-[12.5px] leading-5">
                      <span className="min-w-0"><b className="font-semibold">{fmtDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</b> · {REASON[d.kind] ?? d.kind}{d.note ? <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{d.note}</span> : null}</span>
                      <span className="shrink-0 font-semibold text-[#b80f36] tabular-nums">{d.lop ? `− ${fmtDays(d.lop)} day` : "Late"}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="rounded-xl bg-[#eef9f0] px-3.5 py-3 text-[12.5px] text-[#0a6b3b]">No pay was lost this month.</p>}
            </HomeCard>
            <HomeCard className="md:max-xl:col-span-2" icon={<FaClock />} iconClassName="bg-[#ffe6c4] text-[#94480a]" title="Shift" subtitle="What this month is judged by"><UsedShifts shifts={data.shifts} /></HomeCard>
          </div>
        </div>
      ) : <div className="hrms-card p-4"><HomeEmpty>No salary was set for {period.label}. {hr ? "Add it on the Payroll page." : "Please contact HR."}</HomeEmpty></div>}
    </div>
  );
}
