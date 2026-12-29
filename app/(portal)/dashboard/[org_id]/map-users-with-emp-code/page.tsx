"use client";

import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  BadgeCheck,
  Hash,
  Loader2,
  RefreshCw,
  Save,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import ActiveTabs, { isWho, type Who } from "@/components/portal-dashboard/ActiveTabs";
import PortalPageLoader from "@/components/portal-dashboard/ui/PortalPageLoader";
import PortalResponseModal, {
  type PortalResponseVariant,
} from "@/components/portal-dashboard/ui/PortalResponseModal";
import {
  getUsersForMapping,
  mapUsersBulk,
  type MapUserRow,
} from "@/services/mapUsers";


type EditableRow = MapUserRow & {
  draftEmpCode: string;
};

function authToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0] + parts[parts.length - 1]![0]).toUpperCase();
}

function avatarColorClass(seed: string) {
  const colors = [
    "bg-hr-fill text-hr-primary",
    "bg-hr-success-soft text-hr-success-ink",
    "bg-hr-late-soft text-hr-late-ink",
    "bg-hr-leave-soft text-hr-leave-ink",
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length]!;
}

function inputCls(hasError = false) {
  return [
    "w-full rounded-lg border bg-white px-3 py-2 text-[12px] font-medium uppercase tracking-wide text-hr-ink outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-hr-muted",
    hasError
      ? "border-hr-absent focus:border-hr-absent focus:ring-2 focus:ring-hr-absent/15"
      : "border-hr-line focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/15",
  ].join(" ");
}

export default function MapUsersWithEmpCodePage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [who, setWho] = useState<Who>("active");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "mapped" | "unmapped" | "changed">(
    "all",
  );
  const [responseModal, setResponseModal] = useState<{
    open: boolean;
    variant: PortalResponseVariant;
    title: string;
    message: string;
    detail?: string;
  }>({
    open: false,
    variant: "success",
    title: "",
    message: "",
  });

  const showResponse = useCallback(
    (
      variant: PortalResponseVariant,
      title: string,
      message: string,
      detail?: string,
    ) => {
      setResponseModal({ open: true, variant, title, message, detail });
    },
    [],
  );

  const loadUsers = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      const token = authToken();
      if (!token || !orgId) {
        setError("Session expired. Please sign in again.");
        setLoading(false);
        return;
      }

      if (mode === "initial") setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const data = await getUsersForMapping(token, orgId);
        setRows(
          data.map((row) => ({
            ...row,
            draftEmpCode: String(row.emp_code ?? "").trim(),
          })),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load employees");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orgId],
  );

  useEffect(() => {
    void loadUsers("initial");
  }, [loadUsers]);

  const working = (row: EditableRow) => row.working === undefined || Number(row.working) === 1;
  const activeCount = rows.filter(working).length;
  const inTab = useMemo(() => rows.filter((r) => isWho(who, r.working === undefined || Number(r.working) === 1)), [rows, who]);

  const stats = useMemo(() => {
    const total = inTab.length;
    const mapped = inTab.filter((r) => String(r.emp_code ?? "").trim()).length;
    const changed = rows.filter(
      (r) =>
        r.draftEmpCode.trim().toUpperCase() !==
        String(r.emp_code ?? "").trim().toUpperCase(),
    ).length;
    return {
      total,
      mapped,
      unmapped: total - mapped,
      changed,
    };
  }, [rows, inTab]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inTab.filter((row) => {
      const code = row.draftEmpCode.trim();
      const savedCode = String(row.emp_code ?? "").trim();
      const matchesSearch =
        !q ||
        row.user_name.toLowerCase().includes(q) ||
        row.user_email.toLowerCase().includes(q) ||
        code.toLowerCase().includes(q) ||
        savedCode.toLowerCase().includes(q) ||
        String(row.user_id).includes(q);

      if (!matchesSearch) return false;
      if (filter === "mapped") return Boolean(savedCode);
      if (filter === "unmapped") return !savedCode;
      if (filter === "changed") {
        return code.toUpperCase() !== savedCode.toUpperCase();
      }
      return true;
    });
  }, [inTab, search, filter]);

  const duplicateCodes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const code = row.draftEmpCode.trim().toUpperCase();
      if (!code) continue;
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return new Set(
      [...counts.entries()].filter(([, count]) => count > 1).map(([code]) => code),
    );
  }, [rows]);

  const changedPayload = useMemo(
    () =>
      rows
        .filter(
          (row) =>
            row.draftEmpCode.trim() &&
            row.draftEmpCode.trim().toUpperCase() !==
              String(row.emp_code ?? "").trim().toUpperCase(),
        )
        .map((row) => ({
          user_id: row.user_id,
          emp_code: row.draftEmpCode.trim().toUpperCase(),
        })),
    [rows],
  );

  const updateEmpCode = (userId: number, value: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.user_id === userId
          ? { ...row, draftEmpCode: value.toUpperCase() }
          : row,
      ),
    );
  };

  const handleSave = async () => {
    const token = authToken();
    if (!token || !orgId) {
      showResponse("error", "Not signed in", "Please sign in again to continue.");
      return;
    }

    if (changedPayload.length === 0) {
      showResponse("info", "Nothing to save", "Update at least one employee code first.");
      return;
    }

    if (duplicateCodes.size > 0) {
      showResponse(
        "error",
        "Duplicate codes found",
        "Each employee code must be unique. Fix highlighted duplicates before saving.",
        [...duplicateCodes].join(", "),
      );
      return;
    }

    setSaving(true);
    try {
      const result = await mapUsersBulk(token, orgId, changedPayload);
      showResponse("success", "Mappings saved", result.message);
      await loadUsers("refresh");
    } catch (err) {
      showResponse(
        "error",
        "Save failed",
        err instanceof Error ? err.message : "Could not save mappings",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PortalPageLoader message="Loading employees…" />;
  }

  return (
    <div className="pb-2">
      <div className="space-y-4">
        <section className="overflow-hidden rounded-xl border border-hr-line bg-white shadow-sm">
          <div
            className="border-b border-hr-line px-5 py-4"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-hr-primary ring-1 ring-hr-primary/15">
                  <Hash className="h-3.5 w-3.5" />
                  Biometric mapping
                </div>
                <h1 className="text-[18px] font-semibold leading-7 text-hr-ink">
                  Map employees with emp code
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-hr-muted">
                  Assign biometric employee codes in bulk so attendance punches sync
                  to the correct portal users.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void loadUsers("refresh")}
                  disabled={refreshing || saving}
                  className="inline-flex items-center gap-2 rounded-lg border border-hr-line bg-white px-4 py-2.5 text-sm font-medium text-hr-text transition hover:bg-hr-subtle disabled:opacity-60"
                >
                  {refreshing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving || changedPayload.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 bg-hr-primary hover:bg-hr-primary-dark"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save {changedPayload.length > 0 ? `(${changedPayload.length})` : "changes"}
                </button>
              </div>
            </div>
          </div>

          <div className="border-b border-hr-line px-5 py-4 sm:px-6"><ActiveTabs value={who} onChange={setWho} active={activeCount} inactive={rows.length - activeCount} /></div>

          <div className="grid grid-cols-2 gap-3 border-b border-hr-line px-4 py-4 lg:grid-cols-4 sm:px-6">
            {[
              { label: who === "active" ? "Active employees" : "Inactive employees", value: stats.total, icon: Users },
              { label: "Mapped", value: stats.mapped, icon: BadgeCheck },
              { label: "Unmapped", value: stats.unmapped, icon: UserRound },
              { label: "Pending changes", value: stats.changed, icon: Hash },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-xl border border-hr-line bg-hr-subtle px-4 py-3"
              >
                <div className="flex items-center gap-2 text-hr-muted">
                  <Icon className="h-4 w-4" />
                  <span className="text-xs font-medium">{label}</span>
                </div>
                <p className="mt-1 text-2xl font-semibold text-hr-ink">{value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 border-b border-hr-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hr-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or emp code…"
                className="w-full rounded-lg border border-hr-line bg-white py-2.5 pl-9 pr-3 text-sm text-hr-ink outline-none transition focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/15"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All"],
                  ["unmapped", "Unmapped"],
                  ["mapped", "Mapped"],
                  ["changed", "Changed"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={[
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                    filter === key
                      ? "bg-hr-primary text-white"
                      : "bg-hr-fill text-hr-muted hover:bg-hr-fill",
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="mx-5 mt-4 flex items-start gap-3 rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-4 py-3 text-sm text-hr-absent-ink sm:mx-6">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">Could not load employees</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm max-md:block">
              <thead className="max-md:hidden bg-hr-subtle text-[11px] font-semibold uppercase tracking-wide text-hr-muted">
                <tr>
                  <th className="px-5 py-3 sm:px-6">Employee</th>
                  <th className="px-5 py-3 sm:px-6">Email</th>
                  <th className="px-5 py-3 sm:px-6">Current code</th>
                  <th className="min-w-[180px] px-5 py-3 sm:px-6">Emp code</th>
                  <th className="px-5 py-3 sm:px-6">Status</th>
                </tr>
              </thead>
              <tbody className="max-md:block divide-y divide-hr-line">
                {visibleRows.length === 0 ? (
                  <tr className="max-md:block">
                    <td colSpan={5} className="max-md:block px-5 py-10 text-center text-hr-muted sm:px-6">
                      No employees match your filters.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const savedCode = String(row.emp_code ?? "").trim();
                    const draft = row.draftEmpCode.trim();
                    const isChanged =
                      draft.toUpperCase() !== savedCode.toUpperCase();
                    const isDuplicate = Boolean(
                      draft && duplicateCodes.has(draft.toUpperCase()),
                    );

                    return (
                      <tr key={row.user_id} className="bg-white hover:bg-hr-subtle max-md:grid max-md:grid-cols-[1fr_auto] max-md:items-center max-md:gap-x-3 max-md:gap-y-2.5 max-md:p-4">
                        <td className="md:px-6 md:py-4">
                          <div className="flex items-center gap-3">
                            {row.user_image ? (
                              <UserAvatar name={row.user_name} image={row.user_image} className="h-9 w-9 rounded-full text-sm ring-1 ring-hr-line" />
                            ) : (
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${avatarColorClass(row.user_name)}`}
                              >
                                {initialsFromName(row.user_name)}
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-hr-ink">{row.user_name}</p>
                              <p className="text-xs text-hr-muted">ID {row.user_id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-hr-muted max-md:order-3 max-md:col-span-2 max-md:break-all md:px-6 md:py-4">
                          {row.user_email}
                        </td>
                        <td className="max-md:order-4 md:px-6 md:py-4">
                          {savedCode ? (
                            <span className="inline-flex rounded-md bg-hr-success-soft px-2 py-1 text-xs font-semibold uppercase tracking-wide text-hr-success-ink">
                              {savedCode}
                            </span>
                          ) : (
                            <span className="text-xs text-hr-muted">Not mapped</span>
                          )}
                        </td>
                        <td className="max-md:order-5 max-md:col-span-2 md:px-6 md:py-4">
                          <input
                            type="text"
                            value={row.draftEmpCode}
                            onChange={(e) => updateEmpCode(row.user_id, e.target.value)}
                            placeholder="e.g. MV06"
                            className={inputCls(isDuplicate)}
                          />
                          {isDuplicate ? (
                            <p className="mt-1 text-[11px] font-medium text-hr-absent-ink">
                              Duplicate code
                            </p>
                          ) : null}
                        </td>
                        <td className="max-md:order-2 md:px-6 md:py-4">
                          {isChanged ? (
                            <span className="inline-flex rounded-full bg-hr-late-soft px-2.5 py-1 text-[11px] font-semibold text-hr-late-ink">
                              Unsaved
                            </span>
                          ) : savedCode ? (
                            <span className="inline-flex rounded-full bg-hr-success-soft px-2.5 py-1 text-[11px] font-semibold text-hr-success-ink">
                              Mapped
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-hr-fill px-2.5 py-1 text-[11px] font-semibold text-hr-muted">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-hr-line bg-hr-subtle px-5 py-4 text-xs text-hr-muted sm:px-6">
            Only changed rows are sent on save.
          </div>
        </section>
      </div>

      <PortalResponseModal
        open={responseModal.open}
        variant={responseModal.variant}
        title={responseModal.title}
        message={responseModal.message}
        detail={responseModal.detail}
        onClose={() => setResponseModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
