"use client";

import { useEffect, useMemo, useState } from "react";
import { FaDownload, FaFileExcel } from "react-icons/fa6";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import type { EmployeeAttendanceRow } from "@/services/attendanceHistory";
import {
  fetchAttendanceExportData,
  type AttendanceExportMode,
} from "@/services/attendanceHistory";
import { downloadAttendanceHistoryExcel } from "@/lib/exportAttendanceHistoryExcel";
import {
  clampMonthToExportable,
  getExportableMonthsForYear,
  isFutureCalendarMonth,
} from "@/lib/attendanceExportPeriod";

type ExportAttendanceHistoryModalProps = {
  open: boolean;
  onClose: () => void;
  orgId: string;
  employee: EmployeeAttendanceRow | null;
};

export default function ExportAttendanceHistoryModal({
  open,
  onClose,
  orgId,
  employee,
}: ExportAttendanceHistoryModalProps) {
  const now = new Date();
  const [mode, setMode] = useState<AttendanceExportMode>("monthly");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode("monthly");
    setMonth(now.getMonth() + 1);
    setYear(now.getFullYear());
    setError(null);
    setExporting(false);
  }, [open, employee]);

  useEffect(() => {
    if (mode !== "monthly") return;
    setMonth((current) => clampMonthToExportable(year, current, now));
  }, [year, mode]);

  const yearOptions = useMemo(() => {
    const current = now.getFullYear();
    return Array.from({ length: 8 }, (_, i) => current - i);
  }, [now]);

  const exportableMonths = useMemo(
    () => getExportableMonthsForYear(year, now),
    [year, now],
  );

  const isFutureMonthSelected =
    mode === "monthly" && isFutureCalendarMonth(year, month, now);

  if (!open || !employee) return null;

  const portalUserId = employee.user_id ?? employee.employee_id;

  async function handleExport() {
    const token = localStorage.getItem("token");
    if (!token || !portalUserId) {
      setError("Please sign in again to export attendance.");
      return;
    }

    setExporting(true);
    setError(null);

    try {
      const payload = await fetchAttendanceExportData(
        token,
        orgId,
        portalUserId,
        mode === "monthly" ? { mode, month, year } : { mode },
      );
      await downloadAttendanceHistoryExcel(payload);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not export attendance history.",
      );
    } finally {
      setExporting(false);
    }
  }

  const modes: { id: AttendanceExportMode; label: string; text: string }[] = [
    { id: "monthly", label: "One month", text: "Pick a month" },
    { id: "full", label: "Full history", text: "From joining until today" },
  ];

  return (
    <LeaveSheet icon={<FaFileExcel />} title="Export attendance" subtitle={employee.employee_name} busy={exporting} onClose={onClose}
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={exporting} className={BTN.plain}>Cancel</button>
          <button type="button" onClick={() => void handleExport()} disabled={exporting || isFutureMonthSelected} className={BTN.primary}><FaDownload aria-hidden /> {exporting ? "Preparing…" : "Download Excel"}</button>
        </>
      )}>
      <div className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div role="radiogroup" aria-label="What to export" className="grid grid-cols-2 gap-2.5">
          {modes.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition ${mode === m.id ? "border-[#5a34cb] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white hover:border-[#5a34cb]/50"}`}>
              <span className="block text-[13px] font-semibold leading-5">{m.label}</span>
              <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{m.text}</span>
            </button>
          ))}
        </div>
        {mode === "monthly" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block"><span className={LABEL}>Month</span>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={`${FIELD} max-sm:text-[16px]`}>{exportableMonths.map(({ value, label }) => <option key={label} value={value}>{label}</option>)}</select>
            </label>
            <label className="block"><span className={LABEL}>Year</span>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${FIELD} max-sm:text-[16px]`}>{yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            </label>
          </div>
        ) : null}
        <p className="rounded-xl bg-[#f6f2ff] px-3.5 py-2.5 text-[12px] leading-5 text-[#3b3f6b]">The file has a summary, a calendar and a daily log, counted with your company rules.</p>
      </div>
    </LeaveSheet>
  );
}
