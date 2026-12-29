"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FaCircleQuestion, FaLock } from "react-icons/fa6";
import SalaryGuide from "@/components/portal-dashboard/my-salary/SalaryGuide";
import SalaryGate from "@/components/portal-dashboard/my-salary/SalaryGate";
import SalaryView from "@/components/portal-dashboard/my-salary/SalaryView";
import { quietBtn } from "@/components/portal-dashboard/my-salary/salaryUi";
import { type SalaryMonth, type SalaryOverview, downloadPayslipPdf, payrollApi } from "@/services/payroll";
import { downloadPayslipExcel } from "@/lib/salaryExcel";

type Open = { key: string; until: number; overview: SalaryOverview; months: SalaryMonth[] };

const isLocked = (e: unknown) => (e as { status?: number })?.status === 423;

export default function MySalaryPage() {
  const orgId = String(useParams()?.org_id ?? "");
  // The key lives only here, in memory: leaving or reloading the page locks it again.
  const [open, setOpen] = useState<Open | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const lock = useCallback((why: string | null) => { setOpen(null); setNote(why); }, []);

  const fetchAll = async (key: string) => {
    const [overview, months] = await Promise.all([payrollApi.mySalary(orgId, key), payrollApi.myHistory(orgId, key)]);
    return { overview, months };
  };
  const unlock = async (password: string) => {
    const { key, seconds } = await payrollApi.unlock(orgId, password);
    setOpen({ key, until: Date.now() + seconds * 1000, ...(await fetchAll(key)) });
    setNote(null);
  };
  const reload = async (key: string) => {
    const fresh = await fetchAll(key);
    setOpen((o) => (o?.key === key ? { ...o, ...fresh } : o)); // stays shut if it was locked meanwhile
  };

  const until = open?.until;
  useEffect(() => {
    if (!until) return;
    const t = setTimeout(() => lock("Your salary was locked after 15 minutes. Enter your password to open it again."), Math.max(0, until - Date.now()));
    // a page restored by the Back button keeps its memory, so lock it before it leaves
    const leave = () => lock(null);
    window.addEventListener("pagehide", leave);
    return () => { clearTimeout(t); window.removeEventListener("pagehide", leave); };
  }, [until, lock]);

  if (!open) return <SalaryGate orgId={orgId} note={note} onUnlock={unlock} />;
  const { key, overview, months } = open;
  return (
    <SalaryView overview={overview} months={months} onReload={() => reload(key)}
      onDownload={async (m, kind) => {
        if (kind === "pdf") await downloadPayslipPdf(orgId, m.period_year, m.period_month, undefined, key);
        else await downloadPayslipExcel(await payrollApi.myPayslip(orgId, m.period_year, m.period_month, key));
      }}
      onFail={(e) => {
        if (isLocked(e)) lock("Your salary was locked. Enter your password to open it again.");
        return isLocked(e);
      }}
      actions={<button type="button" onClick={() => lock(null)} className={quietBtn}><FaLock className="text-hr-primary" aria-hidden /> Lock</button>}
      second={{ label: "Why money is cut", short: "Why cut?", icon: <FaCircleQuestion />, content: (slip) => <SalaryGuide slip={slip} overview={overview} /> }} />
  );
}
