"use client";

import { FaArrowLeft, FaCalendarDays, FaChevronRight, FaCodeCompare, FaUsers, FaWallet } from "react-icons/fa6";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { count } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeePortal } from "@/lib/employeePortal";
import type { SalaryListData, ShiftSalaryData } from "@/lib/shiftAttendance";
import { fmtDays, inr } from "@/services/payroll";
import { CheckNotice, useListFilter } from "./ShiftAttendanceList";
import ShiftSalaryView, { Difference } from "./ShiftSalaryView";
import { HeroArt, Loading, MonthStepper, Notice, TestTag, chip } from "./shiftUi";

type Month = { year: number; month: number };
type Props = { orgId: string; period: Month; onPeriod: (p: Month) => void };

/** HR: one employee's shift based salary. */
export function ShiftSalaryEmployee({ orgId, period, onPeriod, userId, onBack }: Props & { userId: string; onBack: () => void }) {
  const { data, loading, error, reload } = useEmployeePortal<ShiftSalaryData>(orgId, `/shift-attendance/manage/salary/${userId}`, period);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <Loading />;
  return (
    <>
      {error ? <div className="mb-4"><ErrorBlock message={error} onRetry={reload} /></div> : null}
      <ShiftSalaryView hr data={data} actions={<><HeroButton icon={<FaArrowLeft />} onClick={onBack}>All</HeroButton><MonthStepper {...period} onChange={onPeriod} /><HeroRefresh busy={loading} onClick={reload} /></>} />
    </>
  );
}

/** HR: everyone's shift based salary next to the current one. */
export default function ShiftSalaryList({ orgId, period, onPeriod, onOpen }: Props & { onOpen: (userId: number) => void }) {
  const { data, loading, error, reload } = useEmployeePortal<SalaryListData>(orgId, "/shift-attendance/manage/salary", period);
  const { list, controls, toCheck, showCheck } = useListFilter(data?.employees ?? []);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <Loading />;
  const both = data.employees.filter((e) => e.salary && e.current);
  const net = data.employees.reduce((t, e) => t + (e.salary?.net_pay ?? 0), 0);
  const difference = both.reduce((t, e) => t + e.salary!.net_pay - e.current!.net_pay, 0);
  const changed = both.filter((e) => e.salary!.net_pay !== e.current!.net_pay).length;
  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero keepFacts eyebrow={<TestTag />} title="Shift based salary calculation" text="Everyone's pay, worked out from their own shift. Payslips and payroll are unchanged." art={<HeroArt src="/portal/employee/art-vault.svg" />}
        facts={[{ label: "Take-home", value: inr(net), icon: <FaWallet /> }, { label: "Difference", value: `${difference < 0 ? "−" : difference > 0 ? "+" : ""}${inr(Math.abs(difference))}`, icon: <FaCodeCompare /> }, { label: "Pay changes", value: count(changed, "person", "people"), icon: <FaUsers /> }]}
        actions={<><MonthStepper {...period} onChange={onPeriod} /><HeroRefresh busy={loading} onClick={reload} /></>} />
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {data.period.in_progress ? <Notice><b className="font-semibold">Estimate.</b> {data.period.label} is not over yet, so the days still to come are counted as worked, both now and shift based.</Notice> : null}
      <CheckNotice n={toCheck} orgId={orgId} onShow={showCheck} effect="which lowers their pay here" />
      <HomeCard className={loading ? "opacity-60 transition-opacity" : ""} icon={<FaCalendarDays />} iconClassName="bg-[#d9f3e0] text-[#0a7f45]" title={data.period.label} subtitle={`${count(list.length, "employee")}. Open one to see why.`}>
        {controls}
        {list.length ? (
          <ul className="space-y-2">
            {list.map((e) => (
              <li key={e.user_id}>
                <button type="button" onClick={() => onOpen(e.user_id)} className="block w-full space-y-2.5 rounded-2xl border border-[#ebe2ee] bg-white/70 px-3 py-2.5 text-left transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff] xl:grid xl:grid-cols-[minmax(170px,1fr)_minmax(160px,1fr)_minmax(420px,1.6fr)_16px] xl:items-center xl:gap-4 xl:space-y-0">
                  <span className="flex min-w-0 items-center gap-3"><UserAvatar name={e.user_name} image={e.user_image} className="h-10 w-10 rounded-full text-[16px]" /><span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold leading-5">{e.user_name}</span><span className="block truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{[e.emp_code, e.department_name].filter(Boolean).join(" · ") || "No department"}</span></span><FaChevronRight className="shrink-0 text-[12px] text-[#8d87a8] xl:hidden" aria-hidden /></span>
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px] leading-[18px]"><span className="min-w-0 truncate">{e.shifts.map((s) => s.shift_name).join(", then ")}</span>{e.check_shift ? <span className={`${chip} bg-[#ffe6c4] text-[#94480a]`}>Check shift</span> : null}</span>
                  {e.salary ? (
                    <span className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13.5px] leading-5 tabular-nums min-[480px]:grid-cols-4">
                      {([["Days paid", `${fmtDays(e.salary.payable_days)} of ${e.salary.pay_basis_days}`], ["Current", e.current ? inr(e.current.net_pay) : "—"], ["Shift based", <b key="n" className="font-bold">{inr(e.salary.net_pay)}</b>], ["Difference", e.current ? <Difference key="d" value={e.salary.net_pay - e.current.net_pay} /> : "—"]] as const).map(([k, v]) => <span key={k} className="min-w-0"><span className="block whitespace-nowrap">{v}</span><span className="block text-[11.5px] leading-4 text-[#4a4d78]">{k}</span></span>)}
                    </span>
                  ) : <span className="block text-[13px] text-[#4a4d78]">No salary set</span>}
                  <FaChevronRight className="hidden text-[12px] text-[#8d87a8] xl:block" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <HomeEmpty>No one matches.</HomeEmpty>}
      </HomeCard>
    </div>
  );
}
