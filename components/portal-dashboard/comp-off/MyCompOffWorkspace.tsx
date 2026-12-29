"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  Clock,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  deleteCompOff,
  fetchMyCompOffs,
  updateCompOffInfo,
  type CompOffRow,
} from "@/services/compoff";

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

function statusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "approved") return "bg-hr-success-soft text-hr-success-ink ring-hr-success/25";
  if (s === "rejected") return "bg-hr-absent-soft text-hr-absent-ink ring-hr-absent/25";
  return "bg-hr-late-soft text-hr-late-ink ring-hr-late/25";
}

function workStatusLabel(status: string): string {
  if (status === "full_day") return "Full day";
  if (status === "half_day") return "Half day";
  return status.replace(/_/g, " ");
}

function formatTimeValue(value: string | null | undefined): string {
  if (!value) return "—";
  return value.slice(0, 5);
}

export default function MyCompOffWorkspace() {
  const params = useParams();
  const orgIdParam = String(params?.org_id ?? "");
  const orgId = Number(orgIdParam);
  const homeHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/home`;
  const applyHref = `/user-dashboard/${encodeURIComponent(orgIdParam)}/comp-off/apply`;

  const [requests, setRequests] = useState<CompOffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<CompOffRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<CompOffRow | null>(null);
  const [editReason, setEditReason] = useState("");
  const [saving, setSaving] = useState(false);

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
      const rows = await fetchMyCompOffs(token, orgId);
      setRequests(rows);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load comp off requests",
      );
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "all") return requests;
    return requests.filter(
      (row) => String(row.query_status).toLowerCase() === statusFilter,
    );
  }, [requests, statusFilter]);

  const pendingCount = useMemo(
    () =>
      requests.filter((r) => String(r.query_status).toLowerCase() === "pending")
        .length,
    [requests],
  );

  async function confirmDelete() {
    if (!deleteTarget) return;
    const token = localStorage.getItem("token");
    if (!token || Number.isNaN(orgId)) return;
    setDeleting(true);
    try {
      await deleteCompOff(token, orgId, deleteTarget.id);
      setDeleteTarget(null);
      await loadRequests();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not delete comp off request",
      );
    } finally {
      setDeleting(false);
    }
  }

  function openEdit(row: CompOffRow) {
    setEditTarget(row);
    setEditReason(row.reason ?? "");
  }

  async function confirmEdit() {
    if (!editTarget) return;
    const token = localStorage.getItem("token");
    if (!token || Number.isNaN(orgId)) return;
    const trimmed = editReason.trim();
    if (!trimmed) {
      setError("Reason cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      await updateCompOffInfo(token, orgId, editTarget.id, { reason: trimmed });
      setEditTarget(null);
      await loadRequests();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update comp off request",
      );
    } finally {
      setSaving(false);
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
              Comp off
            </h1>
            <p className="text-xs text-hr-muted">
              Track and manage your comp off requests
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadRequests()}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-hr-field text-hr-muted hover:bg-hr-subtle"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className=" border-t border-hr-line px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-hr-muted">
              Apply for comp off on dates you have already worked (attendance on
              file).
            </p>
            <Link
              href={applyHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-hr-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-hr-primary-dark"
            >
              <Plus className="h-4 w-4" />
              Apply comp off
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

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-hr-primary" />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-hr-field bg-white px-6 py-12 text-center">
            <CalendarCheck className="mx-auto h-9 w-9 text-hr-idle" />
            <p className="mt-3 text-sm font-medium text-hr-text">
              No comp off requests
            </p>
            <p className="mt-1 text-xs text-hr-muted">
              {statusFilter === "all"
                ? "Submit your first comp off request to get started."
                : `No ${statusFilter} requests found.`}
            </p>
            {statusFilter === "all" ? (
              <Link
                href={applyHref}
                className="mt-4 inline-flex rounded-lg bg-hr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-hr-primary-dark"
              >
                Apply comp off
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.map((row) => {
              const status = String(row.query_status).toLowerCase();
              const canDelete = status === "pending" || status === "rejected";
              const canEdit = status === "pending";
              return (
                <article
                  key={row.id}
                  className="rounded-xl border border-hr-field bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-hr-ink">
                        {formatDate(row.compoff_date)}
                      </p>
                      <p className="text-xs text-hr-muted">
                        {workStatusLabel(row.work_status)} comp off
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusBadgeClass(status)}`}
                    >
                      {row.query_status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-hr-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-hr-success-ink" />
                      In {formatTimeValue(row.check_in)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-hr-absent-ink" />
                      Out {formatTimeValue(row.check_out)}
                    </span>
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

                  {canEdit || canDelete ? (
                    <div className="mt-3 flex gap-2 border-t border-hr-line pt-3">
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hr-field px-3 py-1.5 text-xs font-medium text-hr-muted hover:bg-hr-subtle"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit reason
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hr-absent/25 px-3 py-1.5 text-xs font-medium text-hr-absent-ink hover:bg-hr-absent-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      ) : null}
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
              This will remove your comp off request for{" "}
              {formatDate(deleteTarget.compoff_date)}.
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

      {editTarget ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-hr-nav/50 md:items-center md:p-4"><BackCloses onClose={() => setEditTarget(null)} />
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-hr-ink">
              Edit reason
            </h3>
            <p className="mt-1 text-xs text-hr-muted">
              {formatDate(editTarget.compoff_date)} — punches cannot be changed
              here.
            </p>
            <textarea
              rows={3}
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              className="mt-3 w-full rounded-lg border border-hr-field px-3 py-2 text-sm outline-none focus:border-hr-primary focus:ring-2 focus:ring-hr-line"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="flex-1 rounded-lg border border-hr-field px-4 py-2 text-sm font-medium text-hr-muted hover:bg-hr-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmEdit()}
                disabled={saving}
                className="flex-1 rounded-lg bg-hr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-hr-primary-dark disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
