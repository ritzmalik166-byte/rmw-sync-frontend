"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  ChevronRight,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import {
  dashLabelCls,
  dashSectionMetaCls,
} from "@/components/portal-dashboard/home/dashboardTokens";
import {
  fetchLeavesWhereIAmReviewer,
  leaveDurationLabel,
  type ReviewerLeaveRow,
} from "@/services/employeeLeaveManagement";
import {
  fetchAllRegularizationRequests,
  fetchMyRegularizationHrReviews,
  type RegularizationHrReviewRow,
  type RegularizationManagerRow,
} from "@/services/regularization";
import {
  countPendingRegularizationItems,
  isHrOrAdminRole,
  mergeRegularizationQueues,
  regularizationDisplayStatus,
  type RegularizationTabItem,
} from "@/lib/regularizationQueue";
import { readRoleNameFromToken } from "@/lib/orgAdminAccess";
import { type PortalNotification, postAttendancePolicy, useEmployeePortal } from "@/lib/employeePortal";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import {
  fetchRMAllCompOffs,
  type CompOffManagerRow,
} from "@/services/compoff";
import {
  buildManageLeavesHref,
} from "@/lib/manageEmployeeLeavesDeepLink";

type NotifTab = "leaves" | "regularization" | "compoff" | "updates";
type StatusFilter = "" | "pending" | "hr_pending" | "approved" | "rejected";

type TabCounts = {
  leaves: number;
  regularization: number;
  compoff: number;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function statusBadgeClass(status: string): string {
  const s = String(status).toLowerCase();
  if (s === "approved")
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60";
  if (s === "rejected")
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200/60";
  if (s === "hr_pending")
    return "bg-violet-50 text-violet-700 ring-1 ring-violet-200/60";
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/60";
}

function regTypeLabel(t: string): string {
  if (t === "check_in") return "Check-in";
  if (t === "check_out") return "Check-out";
  if (t === "both") return "Check-in & check-out";
  return t.replace(/_/g, " ");
}

function filterFieldCls() {
  return "w-full rounded-lg border border-[#ddd3e8] bg-white px-3 py-2 text-[12px] text-hr-ink outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20";
}

function tabBtnCls(active: boolean) {
  return `relative flex min-h-[38px] flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-[11.5px] font-semibold transition-all sm:text-[12px] ${
    active
      ? "bg-hr-primary text-white"
      : "text-hr-text hover:bg-hr-half-soft hover:text-hr-primary"
  }`;
}

export default function HeaderNotificationsPanel() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const orgIdNum = Number(orgId);
  const dashboardCtx = useManagementDashboardContext();
  const viewerRole =
    dashboardCtx?.user?.user_role_name ?? readRoleNameFromToken();
  const viewerIsHrOrAdmin = isHrOrAdminRole(viewerRole);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotifTab>("leaves");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [tabCounts, setTabCounts] = useState<TabCounts>({
    leaves: 0,
    regularization: 0,
    compoff: 0,
  });
  const [leaveRows, setLeaveRows] = useState<ReviewerLeaveRow[]>([]);
  const [regRows, setRegRows] = useState<RegularizationTabItem[]>([]);
  const [compRows, setCompRows] = useState<CompOffManagerRow[]>([]);
  // Messages for this person, such as an employee changing their own profile.
  const { data: updates, loading: updatesLoading, error: updatesError, reload: reloadUpdates } =
    useEmployeePortal<PortalNotification[]>(orgId, "notifications");
  const [readUpTo, setReadUpTo] = useState(0);
  const unreadUpdates = (updates ?? []).filter((n) => !n.is_read && n.id > readUpTo).length;
  const badgeCount = pendingCount + unreadUpdates;

  function openUpdates() {
    setActiveTab("updates");
    if (!unreadUpdates || !updates) return;
    const before = readUpTo;
    setReadUpTo(Math.max(...updates.map((n) => n.id)));
    postAttendancePolicy(orgId, "notifications/read").catch(() => setReadUpTo(before));
  }

  const manageHref = orgId
    ? buildManageLeavesHref(orgId, activeTab === "updates" ? "leaves" : activeTab)
    : "#";

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadRegularizationRows = useCallback(
    async (
      token: string,
      filters?: {
        reg_status?: StatusFilter;
        action_date?: string;
      },
    ) => {
      const managerFilters: {
        reg_status?: RegularizationManagerRow["reg_status"];
        action_date?: string;
        is_ascending: "DESC";
      } = { is_ascending: "DESC" };

      const hrFilters: {
        hr_action?: "pending" | "approved" | "rejected";
        reg_status?: RegularizationHrReviewRow["reg_status"];
        action_date?: string;
        is_ascending: "DESC";
      } = { is_ascending: "DESC" };

      if (filters?.action_date) {
        managerFilters.action_date = filters.action_date;
        hrFilters.action_date = filters.action_date;
      }

      const status = filters?.reg_status;
      if (status === "pending") {
        managerFilters.reg_status = "pending";
        hrFilters.hr_action = "pending";
        hrFilters.reg_status = "hr_pending";
      } else if (status === "hr_pending") {
        managerFilters.reg_status = "hr_pending";
        hrFilters.reg_status = "hr_pending";
        hrFilters.hr_action = "pending";
      } else if (status === "approved" || status === "rejected") {
        managerFilters.reg_status = status;
        hrFilters.hr_action = status;
        hrFilters.reg_status = status;
      } else if (status) {
        managerFilters.reg_status = status;
        hrFilters.reg_status = status;
      }

      const managerRows = await fetchAllRegularizationRequests(
        token,
        orgIdNum,
        managerFilters,
      );

      let hrRows: RegularizationHrReviewRow[] = [];
      if (viewerIsHrOrAdmin) {
        hrRows = await fetchMyRegularizationHrReviews(token, orgIdNum, hrFilters);
      }

      return mergeRegularizationQueues(managerRows, hrRows);
    },
    [orgIdNum, viewerIsHrOrAdmin],
  );

  const loadPendingCounts = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || !orgId || Number.isNaN(orgIdNum)) return;

    try {
      const [leaves, managerPending, hrReviews, comp] = await Promise.all([
        fetchLeavesWhereIAmReviewer(token, orgId, {
          my_query_status: "pending",
          is_ascending: "DESC",
        }),
        fetchAllRegularizationRequests(token, orgIdNum, {
          reg_status: "pending",
          is_ascending: "DESC",
        }),
        viewerIsHrOrAdmin
          ? fetchMyRegularizationHrReviews(token, orgIdNum, {
              hr_action: "pending",
              reg_status: "hr_pending",
              is_ascending: "DESC",
            })
          : Promise.resolve([]),
        fetchRMAllCompOffs(token, orgIdNum, {
          query_status: "pending",
          is_ascending: "DESC",
        }),
      ]);

      const mergedReg = mergeRegularizationQueues(managerPending, hrReviews);
      const regPendingCount = countPendingRegularizationItems(mergedReg);
      const counts = {
        leaves: leaves.length,
        regularization: regPendingCount,
        compoff: comp.length,
      };
      setTabCounts(counts);
      setPendingCount(counts.leaves + counts.regularization + counts.compoff);
    } catch {
      /* silent — badge optional */
    }
  }, [orgId, orgIdNum, viewerIsHrOrAdmin]);

  const loadTabData = useCallback(async () => {
    if (activeTab === "updates") return;
    const token = localStorage.getItem("token");
    if (!token || !orgId || Number.isNaN(orgIdNum)) {
      setError("Not signed in.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (activeTab === "leaves") {
        const leaveStatus =
          statusFilter && statusFilter !== "hr_pending" ? statusFilter : undefined;
        const rows = await fetchLeavesWhereIAmReviewer(token, orgId, {
          my_query_status: leaveStatus,
          created_at: dateFilter || undefined,
          is_ascending: "DESC",
        });
        setLeaveRows(rows);
      } else if (activeTab === "regularization") {
        const rows = await loadRegularizationRows(token, {
          reg_status: statusFilter || undefined,
          action_date: dateFilter || undefined,
        });
        setRegRows(rows);
      } else {
        const compStatus =
          statusFilter && statusFilter !== "hr_pending" ? statusFilter : undefined;
        const rows = await fetchRMAllCompOffs(token, orgIdNum, {
          query_status: compStatus,
          compoff_date: dateFilter || undefined,
          is_ascending: "DESC",
      
        });
        setCompRows(rows);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load requests.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, dateFilter, loadRegularizationRows, orgId, orgIdNum]);

  useEffect(() => {
    void loadPendingCounts();
    const interval = window.setInterval(() => {
      void loadPendingCounts();
      reloadUpdates();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [loadPendingCounts, reloadUpdates]);

  useEffect(() => {
    if (!open) return;
    void loadTabData();
  }, [open, loadTabData]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onPointer(e: MouseEvent) {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        buttonRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  const activeRows = useMemo(() => {
    if (activeTab === "leaves") return leaveRows;
    if (activeTab === "regularization") return regRows;
    return compRows;
  }, [activeTab, leaveRows, regRows, compRows]);

  const dateLabel =
    activeTab === "leaves"
      ? "Submitted date"
      : activeTab === "regularization"
        ? "Action date"
        : "Comp off date";

  const panel =
    open && mounted ? (
      <div
        ref={panelRef}
        className="hrms-popup notifications-panel-enter fixed inset-x-3 top-[68px] z-[100050] flex max-h-[min(78dvh,640px)] flex-col [font-family:var(--font-inter),system-ui,sans-serif] sm:left-auto sm:right-5 sm:w-[420px] lg:right-6 lg:top-[66px]"
        role="dialog"
        aria-modal="true"
        aria-label="Request notifications"
      >
        <div className="hrms-popup-header px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                <Bell className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold leading-5 tracking-[-0.02em]">Notifications</h2>
                <p className="text-[11.5px] leading-[18px] text-hr-nav-text">
                  {pendingCount ? `${pendingCount} request${pendingCount === 1 ? "" : "s"} waiting for you` : "Nothing is waiting for you"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              aria-label="Close notifications"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b [scrollbar-width:none] border-hr-line bg-hr-subtle p-2">
          <button
            type="button"
            onClick={() => setActiveTab("leaves")}
            className={tabBtnCls(activeTab === "leaves")}
          >
            <span>Leave</span>
            {tabCounts.leaves > 0 ? (
              <span
                className={`ml-0.5 rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                  activeTab === "leaves"
                    ? "bg-white/25 text-white"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {tabCounts.leaves}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("regularization")}
            className={tabBtnCls(activeTab === "regularization")}
          >
            <span>Corrections</span>
            {tabCounts.regularization > 0 ? (
              <span
                className={`ml-0.5 rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                  activeTab === "regularization"
                    ? "bg-white/25 text-white"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {tabCounts.regularization}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("compoff")}
            className={tabBtnCls(activeTab === "compoff")}
          >
            <span>Comp off</span>
            {tabCounts.compoff > 0 ? (
              <span
                className={`ml-0.5 rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                  activeTab === "compoff"
                    ? "bg-white/25 text-white"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {tabCounts.compoff}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={openUpdates}
            className={tabBtnCls(activeTab === "updates")}
          >
            <span>Updates</span>
            {unreadUpdates > 0 ? (
              <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 text-[10px] font-semibold tabular-nums text-amber-700">
                {unreadUpdates}
              </span>
            ) : null}
          </button>
        </div>

        {activeTab === "updates" ? null : <div className="grid grid-cols-2 gap-2 border-b border-hr-line px-3 py-3">
          <label className="block">
            <span className={`mb-1 block ${dashLabelCls}`}>Status</span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilter)
              }
              className={filterFieldCls()}
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              {viewerIsHrOrAdmin ? (
                <option value="hr_pending">Awaiting HR</option>
              ) : null}
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label className="block">
            <span className={`mb-1 block ${dashLabelCls}`}>{dateLabel}</span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={filterFieldCls()}
            />
          </label>
        </div>}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2 [scrollbar-width:thin]">
          {activeTab === "updates" ? (
            updates?.length ? (
              <ul className="space-y-2 pb-1">
                {updates.map((n) => (
                  <li key={n.id} className="rounded-lg bg-hr-fill px-3 py-2.5">
                    <p className="text-[12px] font-semibold text-hr-ink">{n.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-[17px] text-slate-500">{n.body}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(n.created_at.replace(" ", "T"))}</p>
                    {n.type === "task" || n.type === "task_manage" ? <Link href={n.type === "task" ? `/user-dashboard/${orgId}/tasks-management` : `/dashboard/${orgId}/tasks-management/manage-employees-tasks`} onClick={() => setOpen(false)} className="mt-1.5 inline-block text-[11.5px] font-semibold text-hr-primary hover:underline">Open tasks</Link> : null}
                    {n.type === "document" || n.type === "document_manage" ? <Link href={n.type === "document" ? `/dashboard/${orgId}` : `/dashboard/${orgId}/organization-employees/manage-employees/document-requests`} onClick={() => setOpen(false)} className="mt-1.5 inline-block text-[11.5px] font-semibold text-hr-primary hover:underline">Open documents</Link> : null}
                    {n.type === "structure" ? <Link href={`/dashboard/${orgId}/organization-employees/manage-teams?tab=activity`} onClick={() => setOpen(false)} className="mt-1.5 inline-block text-[11.5px] font-semibold text-hr-primary hover:underline">See all changes</Link> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-12 text-center text-[12px] text-slate-500">
                {updatesLoading ? "Loading updates…" : updatesError ?? "No updates yet"}
              </p>
            )
          ) : loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-hr-primary" />
              <p className="text-[12px]">Loading requests…</p>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12px] text-rose-800">
              {error}
            </div>
          ) : activeRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#ddd3e2] px-4 py-10 text-center">
              <p className="text-[12px] font-medium text-slate-700">
                No requests match your filters
              </p>
              <p className={`mt-1 ${dashSectionMetaCls}`}>
                Try changing status or date, or check back later.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 pb-1">
              {activeTab === "leaves"
                ? leaveRows.map((row) => (
                    <li key={row.id}>
                      <NotificationRow
                        title={row.employee_name || `User #${row.user_id}`}
                        subtitle={leaveDurationLabel(row.leave_duration)}
                        meta={`${formatDate(row.start_date)}${row.end_date ? ` → ${formatDate(row.end_date)}` : ""}`}
                        status={String(row.my_query_status)}
                        href={buildManageLeavesHref(orgId, "leaves", row.id)}
                        onNavigate={() => setOpen(false)}
                      />
                    </li>
                  ))
                : activeTab === "regularization"
                  ? regRows.map((item) => {
                      const managerName =
                        item.queue === "hr"
                          ? (item.row as RegularizationHrReviewRow)
                              .reporting_manager_info?.user_name ??
                            item.row.reporting_manager_name
                          : item.row.reporting_manager_name;
                      return (
                        <li key={`${item.queue}-${item.row.id}`}>
                          <NotificationRow
                            title={item.row.employee_name || `User #${item.row.user_id}`}
                            subtitle={
                              managerName
                                ? `${regTypeLabel(item.row.request_type)} · RM: ${managerName}`
                                : regTypeLabel(item.row.request_type)
                            }
                            meta={formatDate(item.row.action_date)}
                            status={regularizationDisplayStatus(item)}
                            href={buildManageLeavesHref(
                              orgId,
                              "regularization",
                              item.row.id,
                            )}
                            onNavigate={() => setOpen(false)}
                          />
                        </li>
                      );
                    })
                  : compRows.map((row) => (
                      <li key={row.id}>
                        <NotificationRow
                          title={row.employee_name || `User #${row.user_id}`}
                          subtitle={
                            row.work_status === "full_day"
                              ? "Full day"
                              : "Half day"
                          }
                          meta={formatDate(row.compoff_date)}
                          status={row.query_status}
                          href={buildManageLeavesHref(orgId, "compoff", row.id)}
                          onNavigate={() => setOpen(false)}
                        />
                      </li>
                    ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-hr-line px-3 py-3">
          <button
            type="button"
            onClick={() => (activeTab === "updates" ? reloadUpdates() : void loadTabData())}
            disabled={loading}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-[#ddd3e8] bg-white text-[12.5px] font-semibold text-hr-ink transition hover:border-hr-primary hover:text-hr-primary disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden
            />
            Refresh
          </button>
          <Link
            href={manageHref}
            onClick={() => setOpen(false)}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-hr-primary text-[12.5px] font-semibold text-white transition hover:brightness-110"
          >
            View all
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) {
            void loadPendingCounts();
            reloadUpdates();
            if (activeTab === "updates") openUpdates();
          }
        }}
        className={`relative flex h-10 w-10 items-center justify-center rounded-lg text-hr-text transition-colors hover:bg-hr-fill lg:h-11 lg:w-11 ${open ? "bg-hr-half-soft !text-hr-primary" : ""}`}
        aria-label={
          badgeCount > 0
            ? `${pendingCount} pending requests, ${unreadUpdates} new updates`
            : "Open request notifications"
        }
        aria-expanded={open}
      >
        <Bell size={19} strokeWidth={1.8} aria-hidden />
        {badgeCount > 0 ? (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-hr-absent-ink px-1 text-[10.5px] font-semibold leading-none text-white">
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        ) : null}
      </button>
      {panel && typeof document !== "undefined"
        ? createPortal(panel, document.body)
        : null}
    </>
  );
}

function NotificationRow({
  title,
  subtitle,
  meta,
  status,
  href,
  onNavigate,
}: {
  title: string;
  subtitle: string;
  meta: string;
  status: string;
  href: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="group flex items-start gap-3 rounded-lg bg-hr-subtle px-3 py-2.5 transition hover:bg-hr-half-soft"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-semibold text-hr-ink">
          {title}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-hr-muted">{subtitle}</p>
        <p className="mt-1 text-[11px] text-hr-muted">{meta}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusBadgeClass(status)}`}
        >
          {status}
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:text-hr-primary" />
      </div>
    </Link>
  );
}
