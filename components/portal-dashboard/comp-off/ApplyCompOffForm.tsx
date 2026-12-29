"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import {
  getLocalYmdFromDate,
  getTodayLocalYmd,
} from "@/lib/attendanceDates";
import {
  applyForCompOff,
  fetchSelectedDateAttendance,
  type SelectedDateAttendanceRecord,
} from "@/services/compoff";
import {
  fetchReportingManagers,
  type RegularizationReportingManager,
} from "@/services/regularization";

function inputCls() {
  return "mt-1 w-full rounded-lg border border-hr-field bg-white px-3 py-2.5 text-sm text-hr-text outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-line";
}

function roleLabel(role: RegularizationReportingManager["role"]): string {
  if (role === "reporting_manager") return "Team leader";
  if (role === "hr") return "HR";
  return "Admin";
}

function managerOptionLabel(manager: RegularizationReportingManager): string {
  const parts = [manager.user_name];
  if (manager.team_name) parts.push(`(${manager.team_name})`);
  parts.push(`— ${roleLabel(manager.role)}`);
  return parts.join(" ");
}

function formatTimeDisplay(value: string | undefined): string {
  if (!value) return "—";
  return value.slice(0, 5);
}

function workStatusLabel(status: string | undefined): string {
  if (status === "full_day") return "Full day (1.0 credit)";
  if (status === "half_day") return "Half day (0.5 credit)";
  return status?.replace(/_/g, " ") ?? "—";
}

function buildCalendarDays(viewYear: number, viewMonth: number) {
  const first = new Date(viewYear, viewMonth, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: Array<{ ymd: string | null; day: number | null }> = [];
  for (let i = 0; i < startPad; i++) cells.push({ ymd: null, day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(viewYear, viewMonth, d);
    cells.push({ ymd: getLocalYmdFromDate(date), day: d });
  }
  return cells;
}

export default function ApplyCompOffForm() {
  const params = useParams();
  const router = useRouter();
  const orgIdParam = String(params?.org_id ?? "");
  const orgId = Number(orgIdParam);
  const listHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/comp-off`;
  const homeHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/home`;
  const todayYmd = getTodayLocalYmd();

  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceRecord, setAttendanceRecord] =
    useState<SelectedDateAttendanceRecord | null>(null);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);

  const [managers, setManagers] = useState<RegularizationReportingManager[]>([]);
  const [managerSource, setManagerSource] = useState<
    "team_leaders" | "hr_admin" | null
  >(null);
  const [managersLoading, setManagersLoading] = useState(true);
  const [managersError, setManagersError] = useState<string | null>(null);
  const [selectedManagerId, setSelectedManagerId] = useState<string>("");

  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const calendarDays = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedManager = useMemo(
    () =>
      managers.find((m) => String(m.user_id) === selectedManagerId) ?? null,
    [managers, selectedManagerId],
  );

  const canSubmit = useMemo(
    () =>
      Boolean(
        attendanceRecord?.eligible &&
          attendanceRecord.check_in &&
          attendanceRecord.check_out &&
          selectedManagerId !== "" &&
          !managersLoading &&
          managers.length > 0,
      ),
    [attendanceRecord, selectedManagerId, managersLoading, managers.length],
  );

  const loadManagers = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || Number.isNaN(orgId)) {
      setManagersError("Not signed in.");
      setManagersLoading(false);
      return;
    }
    setManagersLoading(true);
    setManagersError(null);
    try {
      const result = await fetchReportingManagers(token, orgId);
      setManagers(result.data);
      setManagerSource(result.source);
      setSelectedManagerId((prev) => {
        if (prev && result.data.some((m) => String(m.user_id) === prev)) {
          return prev;
        }
        return result.data.length === 1 ? String(result.data[0]!.user_id) : "";
      });
    } catch (e) {
      setManagers([]);
      setManagerSource(null);
      setManagersError(
        e instanceof Error ? e.message : "Could not load reporting managers",
      );
    } finally {
      setManagersLoading(false);
    }
  }, [orgId]);

  const loadAttendanceForDate = useCallback(
    async (ymd: string) => {
      const token = localStorage.getItem("token");
      if (!token || Number.isNaN(orgId)) {
        setAttendanceError("Not signed in.");
        return;
      }
      if (ymd > todayYmd) return;

      setSelectedDate(ymd);
      setAttendanceLoading(true);
      setAttendanceError(null);
      setAttendanceRecord(null);
      setFormError(null);

      try {
        const record = await fetchSelectedDateAttendance(token, orgId, ymd);
        setAttendanceRecord(record);
        if (!record.eligible && record.message) {
          setAttendanceError(record.message);
        }
      } catch (e) {
        setAttendanceError(
          e instanceof Error ? e.message : "Could not load attendance",
        );
      } finally {
        setAttendanceLoading(false);
      }
    },
    [orgId, todayYmd],
  );

  useEffect(() => {
    void loadManagers();
  }, [loadManagers]);

  function shiftMonth(delta: number) {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const token = localStorage.getItem("token");
    if (!token) {
      setFormError("Not signed in.");
      return;
    }
    if (!attendanceRecord?.eligible || !attendanceRecord.check_in || !attendanceRecord.check_out) {
      setFormError("Select a valid date with complete attendance first.");
      return;
    }
    const reportingManagerId = Number(selectedManagerId);
    if (!Number.isInteger(reportingManagerId) || reportingManagerId <= 0) {
      setFormError("Please select a reporting manager.");
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setFormError("Reason is required.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await applyForCompOff(token, {
        org_id: orgId,
        comp_off_query: {
          compoff_date: attendanceRecord.compoff_date,
          check_in: attendanceRecord.check_in,
          check_out: attendanceRecord.check_out,
          reason: trimmedReason,
          reporting_manager: reportingManagerId,
        },
      });
      setFormSuccess(result.message ?? "Comp off request submitted.");
      window.setTimeout(() => {
        router.push(listHref);
      }, 1200);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not submit request",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const monthLabel = viewDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="pb-2">
      <div className="hrms-card">
        <div className="flex  items-center gap-3 px-4 py-3">
          <Link
            href={listHref}
            className="flex max-md:hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-hr-ink">
              Apply comp off
            </h1>
            <p className="text-xs text-hr-muted">
              Select a worked date — check-in and check-out come from attendance
            </p>
          </div>
        </div>
      </div>

      <div className=" px-4 py-4 pb-24 lg:pb-6">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-xl border border-hr-field bg-white p-4 shadow-sm lg:p-6"
        >
          {formError ? (
            <div className="flex items-start gap-2 rounded-lg border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {formError}
            </div>
          ) : null}
          {formSuccess ? (
            <p className="rounded-lg bg-hr-success-soft px-3 py-2 text-sm text-hr-success-ink">
              {formSuccess}
            </p>
          ) : null}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-hr-text">
                <CalendarDays className="h-4 w-4 text-hr-primary" />
                Select comp off date
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[9rem] text-center text-sm font-medium text-hr-muted">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  disabled={
                    viewYear > new Date().getFullYear() ||
                    (viewYear === new Date().getFullYear() &&
                      viewMonth >= new Date().getMonth())
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-hr-muted">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.ymd || cell.day == null) {
                  return <div key={`empty-${idx}`} className="h-9" />;
                }
                const isFuture = cell.ymd > todayYmd;
                const isSelected = cell.ymd === selectedDate;
                const isToday = cell.ymd === todayYmd;
                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    disabled={isFuture || attendanceLoading}
                    onClick={() => void loadAttendanceForDate(cell.ymd!)}
                    className={`flex h-9 items-center justify-center rounded-lg text-sm font-medium transition ${
                      isFuture
                        ? "cursor-not-allowed text-hr-idle"
                        : isSelected
                          ? "bg-hr-primary text-white shadow-sm"
                          : isToday
                            ? "bg-hr-half-soft text-hr-primary ring-1 ring-hr-line hover:bg-hr-half-soft"
                            : "text-hr-muted hover:bg-hr-fill"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-hr-muted">
              Future dates are disabled. Only dates with valid attendance can be
              submitted.
            </p>
          </div>

          {selectedDate ? (
            <div className="rounded-xl border border-hr-field bg-hr-subtle/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                Attendance for {selectedDate}
              </p>
              {attendanceLoading ? (
                <div className="mt-3 flex items-center gap-2 text-sm text-hr-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading attendance…
                </div>
              ) : attendanceError && !attendanceRecord?.eligible ? (
                <p className="mt-3 text-sm text-hr-late-ink">{attendanceError}</p>
              ) : attendanceRecord?.eligible ? (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-hr-field">
                      <p className="text-[11px] font-semibold uppercase text-hr-success-ink/80">
                        Check in
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-lg font-semibold tabular-nums text-hr-ink">
                        <Clock className="h-4 w-4 text-hr-success-ink" />
                        {formatTimeDisplay(attendanceRecord.check_in)}
                      </p>
                      <p className="text-[11px] text-hr-muted">From attendance</p>
                    </div>
                    <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-hr-field">
                      <p className="text-[11px] font-semibold uppercase text-hr-absent-ink/80">
                        Check out
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-lg font-semibold tabular-nums text-hr-ink">
                        <Clock className="h-4 w-4 text-hr-absent-ink" />
                        {formatTimeDisplay(attendanceRecord.check_out)}
                      </p>
                      <p className="text-[11px] text-hr-muted">From attendance</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-hr-half-soft px-2.5 py-0.5 text-xs font-semibold text-hr-primary ring-1 ring-hr-line">
                      {workStatusLabel(attendanceRecord.work_status)}
                    </span>
                    {attendanceRecord.attendance_status ? (
                      <span className="rounded-full bg-hr-fill px-2.5 py-0.5 text-xs font-medium text-hr-muted">
                        Status: {attendanceRecord.attendance_status.replace(/_/g, " ")}
                      </span>
                    ) : null}
                  </div>
                  {attendanceRecord.existing_request?.query_status === "rejected" ? (
                    <p className="text-xs text-hr-late-ink">
                      Previous request for this date was rejected — you can
                      re-apply.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-hr-muted">
              Pick a date on the calendar to load your attendance punches.
            </p>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-hr-muted">Reason</span>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why are you applying for comp off on this date?"
              className={inputCls()}
              disabled={!canSubmit || submitting}
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-hr-muted">
              Reporting manager
            </span>
            {managersLoading ? (
              <div className="mt-2 flex items-center gap-2 text-sm text-hr-muted">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Loading managers…
              </div>
            ) : managersError ? (
              <p className="mt-2 text-sm text-hr-absent-ink">{managersError}</p>
            ) : managers.length === 0 ? (
              <p className="mt-2 text-sm text-hr-late-ink">
                No reporting managers available. Contact HR if you are not
                assigned to a team.
              </p>
            ) : (
              <>
                <select
                  required
                  value={selectedManagerId}
                  onChange={(e) => setSelectedManagerId(e.target.value)}
                  className={inputCls()}
                  disabled={!canSubmit || submitting}
                >
                  <option value="">Select reporting manager</option>
                  {managers.map((manager) => (
                    <option key={manager.user_id} value={String(manager.user_id)}>
                      {managerOptionLabel(manager)}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-hr-muted">
                  {managerSource === "team_leaders"
                    ? "Showing team leaders from your assigned teams."
                    : "You are not in a team — select HR or organization admin."}
                </p>
              </>
            )}
          </label>

          <div className="flex gap-2 pt-2">
            <Link
              href={listHref}
              className="flex-1 rounded-xl border border-hr-field px-4 py-2.5 text-center text-sm font-semibold text-hr-muted hover:bg-hr-subtle"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={!canSubmit || submitting || managersLoading}
              className="flex-1 rounded-xl bg-hr-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-hr-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit comp off"}
            </button>
          </div>

          <p className="text-center">
            <Link href={homeHref} className="text-xs text-hr-muted hover:text-hr-muted">
              Back to dashboard
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
