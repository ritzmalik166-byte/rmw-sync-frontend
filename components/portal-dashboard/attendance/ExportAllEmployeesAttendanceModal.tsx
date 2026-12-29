"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarRange, Download, Loader2, Users, X } from "lucide-react";
import type { EmployeeAttendanceRow } from "@/services/attendanceHistory";
import {
  fetchAttendanceExportData,
  type AttendanceExportMode,
} from "@/services/attendanceHistory";
import {
  downloadAllEmployeesAttendanceExcel,
  prepareEmployeeExportPayload,
} from "@/lib/exportAttendanceHistoryExcel";
import {
  clampMonthToExportable,
  getExportableMonthsForYear,
  isFutureCalendarMonth,
} from "@/lib/attendanceExportPeriod";

type ExportAllEmployeesAttendanceModalProps = {
  open: boolean;
  onClose: () => void;
  orgId: string;
  employees: EmployeeAttendanceRow[];
  defaultMonth: number;
  defaultYear: number;
  filterDescription: string;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function zohoInputCls() {
  return "w-full rounded-lg border border-hr-line bg-white px-3 py-2.5 text-[12px] text-hr-ink outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/15";
}

export default function ExportAllEmployeesAttendanceModal({
  open,
  onClose,
  orgId,
  employees,
  defaultMonth,
  defaultYear,
  filterDescription,
}: ExportAllEmployeesAttendanceModalProps) {
  const now = new Date();
  const [mode, setMode] = useState<AttendanceExportMode>("monthly");
  const [month, setMonth] = useState(defaultMonth);
  const [year, setYear] = useState(defaultYear);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  const exportableEmployees = useMemo(
    () =>
      employees.filter((employee) => {
        const portalUserId = employee.user_id ?? employee.employee_id;
        return portalUserId != null && String(portalUserId).trim() !== "";
      }),
    [employees],
  );

  useEffect(() => {
    if (!open) return;
    setMode("monthly");
    setMonth(clampMonthToExportable(defaultYear, defaultMonth, now));
    setYear(defaultYear);
    setError(null);
    setExporting(false);
    setProgress({ done: 0, total: 0 });
  }, [open, defaultMonth, defaultYear]);

  useEffect(() => {
    if (mode !== "monthly") return;
    setMonth((current) => clampMonthToExportable(year, current, now));
  }, [year, mode]);

  const exportableMonths = useMemo(
    () => getExportableMonthsForYear(year, now),
    [year, now],
  );

  const isFutureMonthSelected =
    mode === "monthly" && isFutureCalendarMonth(year, month, now);

  if (!open) return null;

  async function handleExport() {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please sign in again to export attendance.");
      return;
    }
    if (!exportableEmployees.length) {
      setError("No portal-mapped employees in the current filtered list.");
      return;
    }

    setExporting(true);
    setError(null);
    setProgress({ done: 0, total: exportableEmployees.length });

    try {
      const prepared = [];
      let firstPeriod: {
        label: string;
        from_date: string;
        to_date: string;
        mode: AttendanceExportMode;
      } | null = null;

      for (let index = 0; index < exportableEmployees.length; index += 1) {
        const employee = exportableEmployees[index];
        const portalUserId = employee.user_id ?? employee.employee_id;
        const payload = await fetchAttendanceExportData(
          token,
          orgId,
          portalUserId,
          mode === "monthly" ? { mode, month, year } : { mode },
        );

        if (!firstPeriod) {
          firstPeriod = {
            label: payload.period.label,
            from_date: payload.period.from_date,
            to_date: payload.period.to_date,
            mode: payload.period.mode,
          };
        }

        prepared.push(prepareEmployeeExportPayload(payload));
        setProgress({ done: index + 1, total: exportableEmployees.length });
      }

      const period = firstPeriod ?? {
        label: mode === "monthly" ? `${MONTHS[month - 1]} ${year}` : "Full history",
        from_date: "",
        to_date: "",
        mode,
      };

      const fileSlug =
        period.mode === "monthly" && period.from_date.length >= 7
          ? period.from_date.slice(0, 7)
          : "full-history";

      await downloadAllEmployeesAttendanceExcel(prepared, {
        periodLabel: period.label,
        fromDate: period.from_date,
        toDate: period.to_date,
        filterDescription,
        fileSlug,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not export attendance for all employees.",
      );
    } finally {
      setExporting(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[10050] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"><BackCloses onClose={() => { if (!exporting) onClose(); }} />
      <div
        className="absolute inset-0"
        onClick={exporting ? undefined : onClose}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-t-2xl border border-hr-line bg-white shadow-xl sm:rounded-xl">
        <div className="border-b border-hr-line bg-hr-fill px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-hr-primary ring-1 ring-hr-primary/15">
                <Users className="h-3.5 w-3.5" />
                Bulk Excel export
              </div>
              <h2 className="text-lg font-semibold text-hr-ink">
                Export all employees
              </h2>
              <p className="mt-0.5 text-sm text-hr-muted">
                {exportableEmployees.length} employee
                {exportableEmployees.length === 1 ? "" : "s"} in current filtered list
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={exporting}
              className="rounded-lg p-1.5 text-hr-muted transition hover:bg-white hover:text-hr-text disabled:opacity-50"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="rounded-xl border border-hr-line bg-hr-subtle px-4 py-3 text-sm text-hr-muted">
            Uses server-side attendance calculation: company punch rules, approved
            regularization, approved leaves, comp off balance, and payable days formula.
          </div>

          <div className="rounded-xl border border-hr-line bg-white px-4 py-3 text-sm text-hr-muted">
            <p className="font-medium text-hr-ink">Current list filters</p>
            <p className="mt-1 leading-relaxed">{filterDescription}</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("full")}
              disabled={exporting}
              className={[
                "rounded-xl border px-4 py-3 text-left transition",
                mode === "full"
                  ? "border-hr-primary bg-hr-fill ring-2 ring-hr-primary/15"
                  : "border-hr-line bg-white hover:bg-hr-subtle",
              ].join(" ")}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-hr-ink">
                <CalendarRange className="h-4 w-4 text-hr-primary" />
                Full history
              </div>
              <p className="mt-1 text-xs text-hr-muted">
                From each employee joining date until today.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMode("monthly")}
              disabled={exporting}
              className={[
                "rounded-xl border px-4 py-3 text-left transition",
                mode === "monthly"
                  ? "border-hr-primary bg-hr-fill ring-2 ring-hr-primary/15"
                  : "border-hr-line bg-white hover:bg-hr-subtle",
              ].join(" ")}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-hr-ink">
                <CalendarRange className="h-4 w-4 text-hr-primary" />
                Monthly
              </div>
              <p className="mt-1 text-xs text-hr-muted">
                Defaults to the month of your selected daily view.
              </p>
            </button>
          </div>

          {mode === "monthly" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hr-muted">
                  Month
                </label>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  disabled={exporting}
                  className={zohoInputCls()}
                >
                  {exportableMonths.map(({ value, label }) => (
                    <option key={label} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hr-muted">
                  Year
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  disabled={exporting}
                  className={zohoInputCls()}
                >
                  {Array.from({ length: 8 }, (_, i) => now.getFullYear() - i).map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-hr-line bg-hr-subtle px-4 py-3 text-sm text-hr-muted">
              The workbook includes a summary sheet for every listed employee plus a
              combined daily log with the same status calculations.
            </div>
          )}

          {mode === "monthly" ? (
            <div className="rounded-xl border border-hr-line bg-hr-subtle px-4 py-3 text-sm text-hr-muted">
              Only completed or current months can be exported. Future months are not
              available for download.
            </div>
          ) : null}

          {exporting && progress.total > 0 ? (
            <div className="rounded-lg border border-hr-line bg-hr-fill px-3 py-2 text-sm text-hr-primary">
              Preparing export {progress.done} of {progress.total}…
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
              {error}
            </div>
          ) : null}
        </div>

        <div className="flex gap-2 border-t border-hr-line bg-hr-subtle px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="inline-flex flex-1 items-center justify-center rounded-lg border border-hr-line bg-white px-4 py-2.5 text-sm font-medium text-hr-text transition hover:bg-hr-subtle disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || exportableEmployees.length === 0 || isFutureMonthSelected}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-hr-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-hr-primary-dark disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exporting ? "Generating…" : "Download Excel"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
