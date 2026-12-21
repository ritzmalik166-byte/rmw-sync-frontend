"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  Network,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getAllOrgUsers, orgUserListKey, type OrgUserRow } from "@/services/adminUser";
import { createOrgTeam } from "@/services/orgTeams";
import TeamHierarchyTree from "@/components/portal-dashboard/employees/TeamHierarchyTree";
import {
  avatarCls,
  dashCardCls,
  dashPageCls,
  userInitials,
} from "@/components/portal-dashboard/home/dashboardTokens";

function formatPickerName(row: OrgUserRow) {
  return String(row.user_name ?? "Unknown");
}

function Shimmer({ className = "" }: { className?: string }) {
  return <div className={`skeleton-shimmer ${className}`} />;
}

function PersonListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="space-y-2" aria-busy="true" aria-label="Loading people">
      {Array.from({ length: count }).map((_, i) => (
        <li
          key={i}
          className="flex items-center gap-3 border border-slate-100 bg-slate-50/60 px-3 py-2.5"
        >
          <Shimmer className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Shimmer className="h-3.5 w-2/5" />
            <Shimmer className="h-3 w-3/5" />
          </div>
          <Shimmer className="h-5 w-5 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

function CreateTeamPageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading create team form">
      <div className={`${dashCardCls} overflow-hidden lg:hidden`}>
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Shimmer className="h-9 w-9" />
            <div className="min-w-0 flex-1 space-y-2">
              <Shimmer className="h-4 w-28" />
              <Shimmer className="h-3 w-40" />
            </div>
            <Shimmer className="h-9 w-16" />
          </div>
          <div className="flex gap-2">
            <Shimmer className="h-9 flex-1" />
            <Shimmer className="h-9 flex-1" />
            <Shimmer className="h-9 flex-1" />
          </div>
          <Shimmer className="h-10 w-full" />
          <Shimmer className="h-20 w-full" />
        </div>
      </div>

      <div className={`${dashCardCls} hidden overflow-hidden lg:block`}>
        <div className="border-b border-slate-100 bg-gradient-to-r from-[#F8FAFC] via-white to-[#F0F9FF]/40 px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <Shimmer className="h-11 w-11" />
              <div className="space-y-2">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-6 w-44" />
                <Shimmer className="h-4 w-64 max-w-full" />
              </div>
            </div>
            <div className="flex gap-2">
              <Shimmer className="h-16 w-20" />
              <Shimmer className="h-16 w-20" />
            </div>
          </div>
        </div>
        <div className="grid gap-0 xl:grid-cols-12">
          <div className="space-y-4 border-b border-slate-100 p-6 xl:col-span-5 xl:border-b-0 xl:border-r">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-10 w-full" />
            <Shimmer className="h-24 w-full" />
            <Shimmer className="h-32 w-full" />
          </div>
          <div className="space-y-4 p-6 xl:col-span-7">
            <Shimmer className="h-10 w-full" />
            <PersonListSkeleton count={4} />
            <Shimmer className="h-10 w-full" />
            <PersonListSkeleton count={4} />
          </div>
        </div>
      </div>
    </div>
  );
}

function UserAvatar({
  name,
  selected,
}: {
  name: string;
  selected?: boolean;
}) {
  return (
    <span
      className={`${avatarCls("sm")} ${
        selected
          ? "!bg-[#008CD3] !from-[#008CD3] !to-[#008CD3] text-white"
          : ""
      }`}
      aria-hidden
    >
      {userInitials(name)}
    </span>
  );
}

export default function CreateTeamPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = String(params?.org_id ?? "");

  const [users, setUsers] = useState<OrgUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    type: "success" | "error";
    message: string;
  } | null>(null);

  const pushToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast || toast.type !== "error") return;
    const t = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const [teamName, setTeamName] = useState("");
  const [teamInfo, setTeamInfo] = useState("");
  const [adminId, setAdminId] = useState<string>("");
  const [memberSearch, setMemberSearch] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [pageTab, setPageTab] = useState<"create" | "hierarchy">("create");

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        pushToast("error", "Sign in required.");
        return;
      }
      const rows = await getAllOrgUsers(token);
      setUsers(rows);
    } catch (e) {
      pushToast(
        "error",
        e instanceof Error ? e.message : "Failed to load employees.",
      );
    } finally {
      setLoadingUsers(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredAdmins = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = formatPickerName(u).toLowerCase();
      const email = String(u.user_email ?? "").toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [users, adminSearch]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    let list = users;
    if (adminId) {
      list = list.filter((u) => String(u.id) !== adminId);
    }
    if (!q) return list;
    return list.filter((u) => {
      const name = formatPickerName(u).toLowerCase();
      const email = String(u.user_email ?? "").toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [users, memberSearch, adminId]);

  const selectedAdmin = useMemo(
    () => users.find((u) => String(u.id) === adminId),
    [users, adminId],
  );

  const rosterTotal = 1 + selectedMemberIds.size;

  function toggleMember(id: string) {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAdmin(id: string) {
    setAdminId(id);
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!teamName.trim()) {
      pushToast("error", "Team name is required.");
      return;
    }
    if (!adminId) {
      pushToast("error", "Select a team admin.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      pushToast("error", "Sign in required.");
      return;
    }
    setSubmitting(true);
    try {
      const memberIds = Array.from(selectedMemberIds).filter(
        (id) => id !== adminId,
      );
      const result = await createOrgTeam(token, {
        admin_id: adminId,
        team_name: teamName.trim(),
        team_info: teamInfo.trim() || null,
        team_members: memberIds,
      });
      pushToast(
        "success",
        result.message?.trim() || "Team created successfully.",
      );
      window.setTimeout(() => {
        router.push(
          `/dashboard/${orgId}/organization-employees/manage-teams`,
        );
      }, 1400);
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Could not create the team.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const backHref = `/dashboard/${orgId}/organization-employees/manage-teams`;
  const canSubmit =
    Boolean(teamName.trim()) && Boolean(adminId) && !submitting && !loadingUsers;

  const roleOf = (u: OrgUserRow) => String(u.role_name || u.user_role_name || "employee").toLowerCase();
  const selectedMembers = users.filter((u) => selectedMemberIds.has(String(u.id)));
  const allVisibleSelected =
    filteredMembers.length > 0 && filteredMembers.every((u) => selectedMemberIds.has(String(u.id)));

  function toggleAllVisible() {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) filteredMembers.forEach((u) => next.delete(String(u.id)));
      else filteredMembers.forEach((u) => next.add(String(u.id)));
      return next;
    });
  }

  const inputCls =
    "h-11 w-full border border-slate-300 bg-white px-3 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15";
  const searchCls =
    "h-10 w-full border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#008CD3] focus:bg-white focus:ring-2 focus:ring-[#008CD3]/15";
  const cardCls = "border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]";

  const stepHeader = (n: number, title: string, hint: string, done: boolean, extra?: React.ReactNode) => (
    <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center text-[12px] font-bold ${done ? "bg-emerald-500 text-white" : "bg-slate-900 text-white"}`}>
          {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">{hint}</p>
        </div>
      </div>
      {extra}
    </header>
  );

  const personButton = (u: OrgUserRow, active: boolean, onClick: () => void, kind: "radio" | "check") => {
    const name = formatPickerName(u);
    const role = roleOf(u);
    return (
      <button
        key={orgUserListKey(u, kind)}
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`flex w-full min-w-0 items-center gap-3 border px-3 py-2.5 text-left transition ${
          active ? "border-[#008CD3]/50 bg-sky-50/70" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center border ${kind === "radio" ? "rounded-full" : ""} ${
          active ? "border-[#008CD3] bg-[#008CD3] text-white" : "border-slate-300 bg-white"
        }`}>
          {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
        </span>
        <UserAvatar name={name} selected={active} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium text-slate-900">{name}</span>
          <span className="block truncate text-[11.5px] text-slate-500">{u.user_email || "—"}</span>
        </span>
        <span className={`shrink-0 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
          role === "admin" ? "bg-slate-900 text-white" : role === "hr" ? "bg-violet-50 text-violet-700" : role === "manager" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
        }`}>
          {role}
        </span>
      </button>
    );
  };

  return (
    <div className={`${dashPageCls} space-y-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8`}>
      {/* Header + page tabs */}
      <section className="border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <button type="button" onClick={() => router.push(backHref)}
              className="flex h-10 w-10 shrink-0 items-center justify-center border border-slate-300 text-slate-600 transition hover:border-slate-900 hover:text-slate-900"
              aria-label="Back to team management">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center bg-slate-900 text-white sm:flex">
              <Users className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Organization · Teams</p>
              <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
                {pageTab === "create" ? "Create team" : "Team hierarchy"}
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                {pageTab === "create"
                  ? "Name the team, pick its manager and add members."
                  : "See how the organization is structured, from leadership down to every team member."}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => router.push(backHref)}
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 sm:self-auto">
            <Users className="h-4 w-4" /> Manage teams
          </button>
        </div>
        <nav className="flex overflow-x-auto border-t border-slate-200 px-2 [scrollbar-width:none] sm:px-4" role="tablist" aria-label="Team views">
          {([
            { id: "create" as const, label: "Create team", icon: <UserPlus className="h-4 w-4" /> },
            { id: "hierarchy" as const, label: "Team hierarchy", icon: <Network className="h-4 w-4" /> },
          ]).map((t) => {
            const active = pageTab === t.id;
            return (
              <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => setPageTab(t.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3.5 text-[13.5px] font-semibold transition ${active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>
                <span className={active ? "text-[#008CD3]" : "text-slate-400"}>{t.icon}</span>
                {t.label}
                {active ? <span className="absolute inset-x-3 -bottom-px h-[2px] bg-[#008CD3]" aria-hidden /> : null}
              </button>
            );
          })}
        </nav>
      </section>

      {pageTab === "hierarchy" ? <TeamHierarchyTree orgId={orgId} /> : null}

      {pageTab === "create" ? (
        loadingUsers ? (
          <CreateTeamPageSkeleton />
        ) : (
          <form id="create-team-form" onSubmit={handleSubmit} className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-6">
              {/* Step 1 */}
              <section className={cardCls}>
                {stepHeader(1, "Team details", "A clear name helps people find the team in chat and reports.", Boolean(teamName.trim()))}
                <div className="grid gap-4 p-5 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-slate-500">Team name *</span>
                    <input value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={150} placeholder="e.g. Digital team" className={inputCls} autoComplete="off" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-slate-500">Description</span>
                    <input value={teamInfo} onChange={(e) => setTeamInfo(e.target.value)} maxLength={350} placeholder="What does this team work on?" className={inputCls} />
                  </label>
                </div>
              </section>

              {/* Step 2 */}
              <section className={cardCls}>
                {stepHeader(2, "Team manager", "The manager leads the team and approves its requests.", Boolean(adminId),
                  selectedAdmin ? (
                    <span className="hidden shrink-0 items-center gap-1.5 bg-amber-50 px-2 py-1 text-[12px] font-semibold text-amber-700 sm:inline-flex">
                      <Crown className="h-3.5 w-3.5" /> {formatPickerName(selectedAdmin)}
                    </span>
                  ) : null)}
                <div className="p-5">
                  <div className="relative mb-3">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="search" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} placeholder="Search by name or email…" className={searchCls} />
                  </div>
                  <div className="grid max-h-[300px] gap-2 overflow-y-auto pr-1 md:grid-cols-2">
                    {filteredAdmins.length ? filteredAdmins.map((u) => personButton(u, String(u.id) === adminId, () => selectAdmin(String(u.id)), "radio"))
                      : <p className="col-span-full py-6 text-center text-[13px] text-slate-500">No one matches “{adminSearch}”.</p>}
                  </div>
                </div>
              </section>

              {/* Step 3 */}
              <section className={cardCls}>
                {stepHeader(3, "Members", "Add the people who belong to this team. You can change this later.", selectedMemberIds.size > 0,
                  <span className="shrink-0 bg-slate-100 px-2 py-1 text-[12px] font-semibold tabular-nums text-slate-700">{selectedMemberIds.size} selected</span>)}
                <div className="p-5">
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input type="search" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="Search by name or email…" className={searchCls} />
                    </div>
                    <button type="button" onClick={toggleAllVisible} disabled={!filteredMembers.length}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 disabled:opacity-50">
                      {allVisibleSelected ? "Clear shown" : `Select all shown (${filteredMembers.length})`}
                    </button>
                  </div>
                  <div className="grid max-h-[420px] gap-2 overflow-y-auto pr-1 md:grid-cols-2 2xl:grid-cols-3">
                    {filteredMembers.length ? filteredMembers.map((u) => personButton(u, selectedMemberIds.has(String(u.id)), () => toggleMember(String(u.id)), "check"))
                      : <p className="col-span-full py-6 text-center text-[13px] text-slate-500">No one matches “{memberSearch}”.</p>}
                  </div>
                </div>
              </section>
            </div>

            {/* Summary */}
            <aside className={`${cardCls} xl:sticky xl:top-20`}>
              <header className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
                <p className="mt-0.5 text-[12.5px] text-slate-500">Check everything before creating the team.</p>
              </header>
              <div className="space-y-4 p-5">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Team</p>
                  <p className="mt-1 truncate text-[16px] font-semibold text-slate-900">{teamName.trim() || <span className="text-slate-400">Untitled team</span>}</p>
                  {teamInfo.trim() ? <p className="mt-0.5 line-clamp-2 text-[12.5px] text-slate-500">{teamInfo}</p> : null}
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Manager</p>
                  {selectedAdmin ? (
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <UserAvatar name={formatPickerName(selectedAdmin)} selected />
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-slate-900">{formatPickerName(selectedAdmin)}</span>
                        <span className="block truncate text-[11.5px] text-slate-500">{selectedAdmin.user_email}</span>
                      </span>
                    </div>
                  ) : <p className="mt-1 text-[13px] text-slate-400">Not selected yet</p>}
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Members · {selectedMembers.length}</p>
                  {selectedMembers.length ? (
                    <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                      {selectedMembers.map((u) => (
                        <span key={orgUserListKey(u, "chip")} className="inline-flex items-center gap-1 bg-slate-100 py-1 pl-2 pr-1 text-[12px] text-slate-700">
                          {formatPickerName(u)}
                          <button type="button" onClick={() => toggleMember(String(u.id))} className="p-0.5 text-slate-400 hover:text-slate-700" aria-label={`Remove ${formatPickerName(u)}`}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : <p className="mt-1 text-[13px] text-slate-400">No members added</p>}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-[13px]">
                  <span className="text-slate-500">Team size</span>
                  <span className="font-semibold tabular-nums text-slate-900">{adminId ? rosterTotal : selectedMembers.length} people</span>
                </div>
                <div className="hidden gap-2 xl:grid">
                  <button type="submit" disabled={!canSubmit}
                    className="inline-flex h-11 items-center justify-center gap-2 bg-[#008CD3] px-4 text-[14px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-50">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" strokeWidth={2.5} />}
                    Create team
                  </button>
                  <button type="button" onClick={() => router.push(backHref)}
                    className="inline-flex h-10 items-center justify-center border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:border-slate-900">
                    Cancel
                  </button>
                </div>
              </div>
            </aside>

            {/* Mobile / tablet action bar */}
            <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] lg:bottom-0 lg:left-[252px] xl:hidden">
              <p className="min-w-0 truncate text-[12.5px] text-slate-500">
                <b className="text-slate-900">{teamName.trim() || "Untitled team"}</b> · {adminId ? rosterTotal : selectedMembers.length} people
              </p>
              <button type="submit" disabled={!canSubmit}
                className="inline-flex h-10 shrink-0 items-center gap-2 bg-[#008CD3] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-50">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" strokeWidth={2.5} />}
                Create
              </button>
            </div>
          </form>
        )
      ) : null}

      {toast && typeof document !== "undefined"
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[10000] flex justify-center px-3 lg:bottom-6"
              role="status"
              aria-live="polite"
            >
              <div
                className={`pointer-events-auto flex max-w-md items-start gap-2.5 border bg-white px-3 py-2.5 shadow-xl sm:min-w-[320px] ${
                  toast.type === "success"
                    ? "border-emerald-200"
                    : "border-rose-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center ${
                    toast.type === "success"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {toast.type === "success" ? (
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                  ) : (
                    <AlertCircle className="h-5 w-5" strokeWidth={2} />
                  )}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-[13px] font-semibold text-slate-900">
                    {toast.type === "success" ? "All set" : "Something went wrong"}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-slate-500">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="shrink-0 p-1 text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
