"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { FaArrowLeft, FaArrowTrendUp, FaCircleCheck } from "react-icons/fa6";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import SalaryChanges from "@/components/portal-dashboard/manage-salary/SalaryChanges";
import SalaryForm from "@/components/portal-dashboard/manage-salary/SalaryForm";
import SalaryView from "@/components/portal-dashboard/my-salary/SalaryView";
import { quietBtn } from "@/components/portal-dashboard/my-salary/salaryUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { downloadPayslipExcel } from "@/lib/salaryExcel";
import { type EmployeeSalaryData, type SalaryMonth, downloadPayslipPdf, downloadPayslipsZip, payrollApi, usePayrollData } from "@/services/payroll";

type Loaded = { salary: EmployeeSalaryData; months: SalaryMonth[] };

/** One employee's salary for HR: the My Salary page, plus salary changes. */
export default function EmployeeSalaryClient({ employeeId }: { employeeId: string }) {
  const orgId = String(useParams()?.org_id ?? "");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Loaded | null>(null);

  const fetchAll = async (): Promise<Loaded> => {
    const [salary, months] = await Promise.all([payrollApi.employeeSalary(orgId, employeeId), payrollApi.employeeHistory(orgId, employeeId)]);
    return { salary, months };
  };
  const first = usePayrollData(fetchAll, [orgId, employeeId]);
  const reload = async () => setFresh(await fetchAll());

  const back = <Link href={`/dashboard/${orgId}/organization-payroll-management/manage-employee-salary`} className={quietBtn}><FaArrowLeft aria-hidden /> All salaries</Link>;
  const data = fresh?.salary.employee.user_id === Number(employeeId) ? fresh : first.data;
  if (!data) {
    if (first.loading) return <HomeSkeleton />;
    return <div className="space-y-3 text-hr-ink"><ErrorNote>{first.error ?? "Could not load this salary."}</ErrorNote><div className="flex gap-2">{back}<button type="button" className={BTN.plain} onClick={first.reload}>Try again</button></div></div>;
  }

  const { salary, months } = data;
  const { employee, history, can_edit: canEdit } = salary;
  const card = months[0]?.employee;
  const done = async (message: string) => {
    setEditing(false);
    setSaved(message);
    await reload().catch(() => first.reload());
  };

  return (
    <div className="space-y-4 text-hr-ink">
      {saved ? <p role="status" className="success-banner-enter flex items-center gap-2.5 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-2.5 text-[13px] font-medium text-hr-success-ink"><FaCircleCheck className="shrink-0" aria-hidden /><span className="flex-1">{saved}</span><button type="button" onClick={() => setSaved(null)} className="h-8 rounded-lg px-2 font-semibold hover:bg-white">OK</button></p> : null}
      <SalaryView overview={salary} months={months} onReload={reload}
        person={{
          name: employee.user_name, about: [card?.emp_code ?? employee.emp_code, card?.designation, card?.department].filter(Boolean).join(" · ") || "Salary and payslips",
          photo: <UserAvatar name={employee.user_name} image={employee.user_image} className="h-[53px] w-[53px] rounded-xl text-[22px] sm:h-[60px] sm:w-[60px]" />,
        }}
        onDownload={async (m, kind) => {
          if (kind === "pdf") await downloadPayslipPdf(orgId, m.period_year, m.period_month, employeeId);
          else await downloadPayslipExcel(await payrollApi.employeePayslip(orgId, employeeId, m.period_year, m.period_month), false);
        }}
        onDownloadAll={(list) => downloadPayslipsZip(orgId, [employee.user_id], list.map((m) => ({ year: m.period_year, month: m.period_month })))}
        actions={<>{back}{canEdit ? <button type="button" className={BTN.primary} onClick={() => setEditing(true)}><FaArrowTrendUp aria-hidden /> {history.length ? "Change salary" : "Set salary"}</button> : null}</>}
        second={{ label: "Salary changes", short: "Changes", icon: <FaArrowTrendUp />, content: () => <SalaryChanges orgId={orgId} history={history} canEdit={canEdit} onChange={() => setEditing(true)} onRemoved={done} /> }} />
      {editing ? <SalaryForm orgId={orgId} userId={employee.user_id} name={employee.user_name} history={history} onClose={() => setEditing(false)} onSaved={done} /> : null}
    </div>
  );
}
