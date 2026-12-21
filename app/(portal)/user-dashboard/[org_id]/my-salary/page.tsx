"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MdAccountBalanceWallet, MdChevronRight, MdSavings, MdTrendingDown, MdWork } from "react-icons/md";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader, RefreshButton, StatCard } from "@/components/portal-dashboard/employee-portal/ui";
import SalaryBreakup from "@/components/portal-dashboard/payroll/SalaryBreakup";
import PayslipView from "@/components/portal-dashboard/payroll/PayslipView";
import PayslipMonthList from "@/components/portal-dashboard/payroll/PayslipMonthList";
import { type Payslip, payrollApi, inr, usePayrollData } from "@/services/payroll";
import { fmtDate } from "@/lib/employeePortal";

export default function MySalaryPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const { data, loading, error, reload } = usePayrollData(orgId ? () => payrollApi.mySalary(orgId) : null, [orgId]);
  const [selected, setSelected] = useState<{ year: number; month: number } | null>(null);
  const [slip, setSlip] = useState<{ data: Payslip | null; loading: boolean; error: string | null }>({ data: null, loading: false, error: null });
  const slipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected || !orgId) return;
    let cancelled = false;
    setSlip({ data: null, loading: true, error: null });
    payrollApi.myPayslip(orgId, selected.year, selected.month)
      .then((d) => !cancelled && setSlip({ data: d, loading: false, error: null }))
      .catch((e: Error) => !cancelled && setSlip({ data: null, loading: false, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [orgId, selected]);

  useEffect(() => {
    if (slip.data) slipRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [slip.data]);

  const header = (
    <PageHeader
      title="My salary"
      description="Your salary structure, PF and payslips. A month's payslip is available from the 1st of the next month."
      actions={<RefreshButton onClick={reload} loading={loading} />}
    />
  );

  if (loading && !data) return <div>{header}<LoadingBlock rows={3} /></div>;
  if (error && !data) return <div>{header}<ErrorBlock message={error} onRetry={reload} /></div>;
  if (!data) return null;

  const b = data.breakup;
  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1 text-[13px] text-slate-400">
        <Link href={`/user-dashboard/${orgId}/home`} className="hover:text-slate-700">Dashboard</Link>
        <MdChevronRight />
        <span className="font-medium text-slate-800">My salary</span>
      </nav>
      {header}

      {!data.structure || !b ? (
        <EmptyState>No salary structure has been assigned to you yet. Please contact HR.</EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard tone="sky" icon={<MdWork />} label="Gross salary" value={inr(b.components.gross)} hint="per month, fixed" />
            <StatCard tone="rose" icon={<MdTrendingDown />} label="Deductions" value={inr(b.deductions.total)} hint={`PF ${inr(b.deductions.employee_pf)}${b.deductions.tds ? ` · TDS ${inr(b.deductions.tds)}` : ""}${b.deductions.esi_employee ? ` · ESI ${inr(b.deductions.esi_employee)}` : ""}`} />
            <StatCard tone="emerald" icon={<MdAccountBalanceWallet />} label="Net take-home" value={inr(b.net_take_home)} hint="at full attendance" />
            <StatCard tone="violet" icon={<MdSavings />} label="PF a month" value={inr(b.deductions.employee_pf + b.employer.epf + b.employer.eps)} hint={`Yours ${inr(b.deductions.employee_pf)} + employer ${inr(b.employer.epf + b.employer.eps)}`} />
          </div>

          <Card
            title="Salary structure"
            subtitle={`In force from ${fmtDate(data.structure.effective_from)} · annual CTC ${inr(b.annual_ctc)} · ${data.structure.pf_wage_mode === "actual" ? "PF on full basic" : `PF on basic up to ${inr(data.rates.pf_wage_ceiling)}`}`}
          >
            <SalaryBreakup breakup={b} rates={data.rates} pfWageMode={data.structure.pf_wage_mode} />
          </Card>
        </>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[380px_1fr]">
        <Card title="Payslips" subtitle="Last 12 months" bodyClassName="p-0">
          <PayslipMonthList overview={data} orgId={orgId} selected={selected} onView={(m) => setSelected({ year: m.year, month: m.month })} />
        </Card>
        <div ref={slipRef} className="scroll-mt-4">
          {slip.loading ? <LoadingBlock rows={2} /> : null}
          {slip.error ? <ErrorBlock message={slip.error} /> : null}
          {slip.data ? (
            <Card><PayslipView slip={slip.data} orgId={orgId} /></Card>
          ) : !slip.loading && !slip.error ? (
            <EmptyState>Select a month to see the full payslip — attendance, loss of pay, PF and net pay.</EmptyState>
          ) : null}
        </div>
      </div>

      <Card title="How your salary is calculated">
        <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-600">
          <li>• <b>Pay days:</b> {data.rates.pay_days_basis === "fixed_30" ? "every month is treated as 30 days" : "calendar days of the month"}. Weekly offs and holidays are paid.</li>
          <li>• <b>Loss of pay (LOP):</b> 1 day for each unpaid absence, {data.rates.half_day_lop} day for a half day, and {data.rates.late_deduction_days} day for every {data.rates.lates_per_deduction} late marks. Approved leave is paid; an approved regularization counts the day as present.</li>
          <li>• <b>Earned salary</b> = fixed salary × payable days ÷ pay days.</li>
          <li>• <b>Provident fund:</b> you contribute {data.rates.pf_employee_rate}% of your earned basic (PF wages up to {inr(data.rates.pf_wage_ceiling)}). Your employer adds {data.rates.pf_employer_rate}%: {data.rates.eps_rate}% to the pension scheme (EPS) and the rest to your PF account.</li>
          <li>• <b>ESI</b> ({data.rates.esi_employee_rate}%) applies only if your monthly gross is {inr(data.rates.esi_wage_limit)} or less. <b>Professional tax:</b> {data.rates.pt_enabled ? `${inr(data.rates.pt_monthly_amount)} a month (${data.rates.pt_state})` : `none (${data.rates.pt_state || "not applicable"})`}.</li>
          <li>• <b>Income tax (TDS)</b> is estimated under the new tax regime; income up to ₹12 lakh a year (after the ₹75,000 standard deduction) has no tax.</li>
        </ul>
      </Card>
    </div>
  );
}
