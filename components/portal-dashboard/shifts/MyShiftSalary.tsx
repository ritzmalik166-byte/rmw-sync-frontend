"use client";

import { useCallback, useEffect, useState } from "react";
import { FaLock } from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroButton } from "@/components/portal-dashboard/home/PageHero";
import SalaryGate from "@/components/portal-dashboard/my-salary/SalaryGate";
import { type ShiftSalaryData, shiftApi, thisMonth } from "@/lib/shiftAttendance";
import { payrollApi } from "@/services/payroll";
import ShiftSalaryView from "./ShiftSalaryView";
import { MonthStepper } from "./shiftUi";

/** The employee's own shift based salary, behind the same password lock as My salary. */
export default function MyShiftSalary({ orgId }: { orgId: string }) {
  // The key lives only here, in memory: leaving or reloading the page locks it again.
  const [open, setOpen] = useState<{ key: string; until: number; data: ShiftSalaryData } | null>(null);
  const [period, setPeriod] = useState(thisMonth());
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useCallback((why: string | null) => { setOpen(null); setNote(why); setError(null); setBusy(false); }, []);

  const until = open?.until;
  useEffect(() => {
    if (!until) return;
    const t = setTimeout(() => lock("Your salary was locked after 15 minutes. Enter your password to open it again."), Math.max(0, until - Date.now()));
    const leave = () => lock(null);
    window.addEventListener("pagehide", leave);
    return () => { clearTimeout(t); window.removeEventListener("pagehide", leave); };
  }, [until, lock]);

  const unlock = async (password: string) => {
    const { key, seconds } = await payrollApi.unlock(orgId, password);
    setOpen({ key, until: Date.now() + seconds * 1000, data: await shiftApi.mySalary(orgId, key, period.year, period.month) });
    setNote(null);
  };
  const show = async (p: { year: number; month: number }) => {
    if (!open || busy) return;
    const { key } = open;
    setBusy(true);
    setError(null);
    try {
      const data = await shiftApi.mySalary(orgId, key, p.year, p.month);
      setPeriod(p);
      setOpen((o) => (o?.key === key ? { ...o, data } : o)); // stays shut if it was locked meanwhile
    } catch (e) {
      if ((e as { status?: number }).status === 423) return lock("Your salary was locked. Enter your password to open it again.");
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
    setBusy(false);
  };

  if (!open) return <SalaryGate orgId={orgId} note={note} onUnlock={unlock} />;
  return (
    <div className={busy ? "opacity-70 transition-opacity" : ""} aria-busy={busy}>
      {error ? <div className="mb-4"><ErrorBlock message={error} onRetry={() => show(period)} /></div> : null}
      <ShiftSalaryView data={open.data} actions={<><MonthStepper {...period} onChange={show} /><HeroButton icon={<FaLock />} onClick={() => lock(null)}>Lock</HeroButton></>} />
    </div>
  );
}
