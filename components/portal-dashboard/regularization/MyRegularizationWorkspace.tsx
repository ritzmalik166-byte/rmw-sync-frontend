"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  deleteRegularization,
  fetchMyRegularization,
  fetchMyRegularizationBalance,
  type RegularizationBalance,
  type RegularizationRow,
} from "@/services/regularization";

type WorkspaceTab = "requests" | "hr_verification";
type StatusFilter = "all" | "pending" | "approved" | "rejected";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function requestTypeLabel(type: string): string {
  if (type === "check_in") return "Check-in";
  if (type === "check_out") return "Check-out";
  if (type === "both") return "Check-in & check-out";
  return type.replace(/_/g, " ");
}

function statusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "approved") return "bg-hr-success-soft text-hr-success-ink ring-hr-success/25";
  if (s === "rejected") return "bg-hr-absent-soft text-hr-absent-ink ring-hr-absent/25";
  if (s === "hr_pending") return "bg-hr-leave-soft text-hr-leave-ink ring-hr-leave/25";
  return "bg-hr-late-soft text-hr-late-ink ring-hr-late/25";
}

function statusLabel(status: string): string {
  const s = status.toLowerCase();
  if (s === "hr_pending") return "Awaiting HR";
  return s.replace(/_/g, " ");
}

function formatTimeValue(value: string | null | undefined): string {
  if (!value) return "—";
  return value.slice(0, 5);
}

export default function MyRegularizationWorkspace() {
  const params = useParams();
  const orgIdParam = String(params?.org_id ?? "");
  const orgId = Number(orgIdParam);
  const homeHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/home`;
  const applyHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/regularization/apply`;

  const [requests, setRequests] = useState<RegularizationRow[]>([]);
  const [balance, setBalance] = useState<RegularizationBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("requests");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<RegularizationRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBalance = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || Number.isNaN(orgId)) {
      setBalance(null);
      setBalanceLoading(false);
      return;
    }
    setBalanceLoading(true);
    try {
      const data = await fetchMyRegularizationBalance(token, orgId);
      setBalance(data);
    } catch {
      setBalance(null);
    } finally {
      setBalanceLoading(false);
    }
  }, [orgId]);

  const loadRequests = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Not signed in.");
      setRequests([]);
      return;
    }
    if (Number.isNaN(orgId)) {
      setError("Invalid organization.");
      setRequests([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchMyRegularization(token, orgId);
      setRequests(rows);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load regularization requests",
      );
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadRequests(), loadBalance()]);
  }, [loadRequests, loadBalance]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const filteredRequests = useMemo(() => {
    if (activeTab === "hr_verification") {
      return requests.filter(
        (row) => String(row.reg_status).toLowerCase() === "hr_pending",
      );
    }
    if (statusFilter === "all") return requests;
    return requests.filter(
      (row) => String(row.reg_status).toLowerCase() === statusFilter,
    );
  }, [requests, statusFilter, activeTab]);

  const pendingCount = useMemo(
    () =>
      requests.filter((r) => String(r.reg_status).toLowerCase() === "pending")
        .length,
    [requests],
  );

  const hrPendingCount = useMemo(
    () =>
      requests.filter((r) => String(r.reg_status).toLowerCase() === "hr_pending")
        .length,
    [requests],
  );

  async function confirmDelete() {
    if (!deleteTarget) return;
    const token = localStorage.getItem("token");
    if (!token || Number.isNaN(orgId)) return;
    setDeleting(true);
    try {
      await deleteRegularization(token, orgId, deleteTarget.id);
      setDeleteTarget(null);
      await refreshAll();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not delete regularization request",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="pb-2">
      <div className="hrms-card">
        <div className="flex  items-center gap-3 px-4 py-3">
          <Link
            href={homeHref}
            className="flex max-md:hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-hr-ink">
              Regularization
            </h1>
            <p className="text-xs text-hr-muted">
              Track and manage attendance regularization requests
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle"
            aria-label="Refresh"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading || balanceLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        <div className=" border-t border-hr-line px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="rounded-xl border border-hr-line bg-hr-half-soft/70 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-hr-primary/80">
                This month&apos;s balance
              </p>
              {balanceLoading ? (
                <div className="mt-1 flex items-center gap-2 text-sm text-hr-primary">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Loading…
                </div>
              ) : balance ? (
                <div className="mt-1">
                  <p className="text-xl font-semibold tabular-nums text-hr-primary">
                    {balance.remaining}
                    <span className="ml-1 text-sm font-medium text-hr-primary">
                      of {balance.balance} left
                    </span>
                  </p>
                  {balance.valid_from && balance.valid_to ? (
                    <p className="text-[11px] text-hr-primary/80">
                      Valid {balance.valid_from} – {balance.valid_to}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-1 text-sm text-hr-muted">No balance data</p>
              )}
            </div>
            <Link
              href={applyHref}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${
                balance?.is_available
                  ? "bg-hr-primary hover:bg-hr-primary-dark"
                  : "bg-hr-muted pointer-events-none cursor-not-allowed"
              }`}
              aria-disabled={!balance?.is_available}
              onClick={(e) => {
                if (!balance?.is_available) e.preventDefault();
              }}
            >
              <Plus className="h-4 w-4" />
              Apply regularization
            </Link>
          </div>
        </div>
      </div>

      <div className=" space-y-4 px-4 py-4 pb-24 lg:pb-6">
        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <div className="flex gap-1 rounded-xl border border-hr-field bg-hr-fill/80 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              activeTab === "requests"
                ? "bg-white text-hr-primary shadow-sm"
                : "text-hr-muted hover:text-hr-text"
            }`}
          >
            My requests
            {pendingCount > 0 ? (
              <span className="rounded-full bg-hr-late-soft px-1.5 py-0.5 text-[11px] font-semibold text-hr-late-ink">
                {pendingCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hr_verification")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              activeTab === "hr_verification"
                ? "bg-white text-hr-leave-ink shadow-sm"
                : "text-hr-muted hover:text-hr-text"
            }`}
          >
            HR verification
            {hrPendingCount > 0 ? (
              <span className="rounded-full bg-hr-leave-soft px-1.5 py-0.5 text-[11px] font-semibold text-hr-leave-ink">
                {hrPendingCount}
              </span>
            ) : null}
          </button>
        </div>

        {activeTab === "requests" ? (
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "pending", "approved", "rejected"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize ring-1 ring-inset transition ${
                  statusFilter === status
                    ? "bg-hr-primary text-white ring-hr-primary"
                    : "bg-white text-hr-muted ring-hr-field hover:bg-hr-subtle"
                }`}
              >
                {status}
                {status === "pending" && pendingCount > 0 ? (
                  <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px]">
                    {pendingCount}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-hr-muted">
            Requests forwarded by your reporting manager and awaiting HR approval.
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-hr-primary" />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-hr-field bg-white px-6 py-12 text-center">
            <RotateCcw className="mx-auto h-9 w-9 text-hr-idle" />
            <p className="mt-3 text-sm font-medium text-hr-text">
              {activeTab === "hr_verification"
                ? "No HR verification requests"
                : "No regularization requests"}
            </p>
            <p className="mt-1 text-xs text-hr-muted">
              {activeTab === "hr_verification"
                ? "When your manager forwards a request to HR, it will appear here."
                : statusFilter === "all"
                  ? "Submit your first regularization request to get started."
                  : `No ${statusFilter} requests found.`}
            </p>
            {activeTab === "requests" && statusFilter === "all" && balance?.is_available ? (
              <Link
                href={applyHref}
                className="mt-4 inline-flex rounded-lg bg-hr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-hr-primary-dark"
              >
                Apply regularization
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.map((row) => {
              const status = String(row.reg_status).toLowerCase();
              const canDelete = status === "pending" || status === "rejected";
              return (
                <article
                  key={row.id}
                  className="rounded-xl border border-hr-field bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-hr-ink">
                        {requestTypeLabel(row.request_type)}
                      </p>
                      <p className="text-xs text-hr-muted">
                        {formatDate(row.action_date)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusBadgeClass(status)}`}
                    >
                      {statusLabel(row.reg_status)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-hr-muted">
                    {(row.request_type === "check_in" ||
                      row.request_type === "both") &&
                    row.check_in_time ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-hr-success-ink" />
                        In {formatTimeValue(row.check_in_time)}
                      </span>
                    ) : null}
                    {(row.request_type === "check_out" ||
                      row.request_type === "both") &&
                    row.check_out_time ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-hr-absent-ink" />
                        Out {formatTimeValue(row.check_out_time)}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-2 line-clamp-3 text-xs text-hr-muted">
                    {row.reason}
                  </p>

                  {row.reporting_manager_name ? (
                    <p className="mt-2 text-[11px] text-hr-muted">
                      Manager: {row.reporting_manager_name}
                    </p>
                  ) : null}

                  {row.review_comment ? (
                    <p className="mt-2 rounded-lg bg-hr-subtle px-3 py-2 text-xs text-hr-muted">
                      <span className="font-medium">Review: </span>
                      {row.review_comment}
                    </p>
                  ) : null}

                  {canDelete ? (
                    <div className="mt-3 flex gap-2 border-t border-hr-line pt-3">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hr-absent/25 px-3 py-1.5 text-xs font-medium text-hr-absent-ink hover:bg-hr-absent-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-hr-nav/50 md:items-center md:p-4"><BackCloses onClose={() => setDeleteTarget(null)} />
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-hr-ink">
              Delete request?
            </h3>
            <p className="mt-2 text-sm text-hr-muted">
              This will remove your {requestTypeLabel(deleteTarget.request_type).toLowerCase()}{" "}
              request for {formatDate(deleteTarget.action_date)}. Your balance
              will be restored if applicable.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 rounded-lg border border-hr-field px-4 py-2 text-sm font-medium text-hr-muted hover:bg-hr-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="flex-1 rounded-lg bg-hr-absent px-4 py-2 text-sm font-semibold text-white hover:bg-hr-absent disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
