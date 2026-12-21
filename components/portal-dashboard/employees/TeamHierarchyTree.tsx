"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Building2, ChevronDown, ChevronRight, Crown, GitBranch, Loader2, Network, RefreshCw, Search, ShieldCheck, UserRound, Users, X,
} from "lucide-react";
import {
  fetchOrgTeamHierarchy, type HierarchyPerson, type HierarchyTeam, type OrgTeamHierarchy,
} from "@/services/orgTeams";

const ROLE_TAG: Record<string, string> = {
  admin: "bg-slate-900 text-white",
  hr: "bg-violet-50 text-violet-700",
  manager: "bg-amber-50 text-amber-700",
  employee: "bg-slate-100 text-slate-600",
};

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : p[0]?.[1] ?? "")).toUpperCase() || "?";
}

function matches(p: HierarchyPerson | null | undefined, q: string) {
  if (!p || !q) return false;
  return [p.user_name, p.emp_code, p.user_email, p.designation_name, p.role_name].some((v) => String(v ?? "").toLowerCase().includes(q));
}

function PersonNode({ person, orgId, highlight, lead, compact }: {
  person: HierarchyPerson; orgId: string; highlight?: boolean; lead?: string; compact?: boolean;
}) {
  const role = String(person.role_name || "employee").toLowerCase();
  return (
    <Link
      href={`/dashboard/${orgId}/attendance-management/manage-attendance/0?employee_id=${person.user_id}`}
      className={`group flex min-w-0 items-center gap-2.5 border bg-white px-3 transition hover:border-[#008CD3]/40 hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)] ${
        compact ? "py-1.5" : "py-2.5"
      } ${highlight ? "border-[#008CD3] ring-2 ring-[#008CD3]/20" : "border-slate-200"}`}
      title={`${person.user_name}${person.emp_code ? ` · ${person.emp_code}` : ""}`}
    >
      <span className={`flex shrink-0 items-center justify-center font-semibold ${compact ? "h-7 w-7 text-[10.5px]" : "h-9 w-9 text-[11.5px]"} ${
        lead ? "bg-[#008CD3] text-white" : "bg-slate-100 text-slate-700"
      }`}>
        {initials(person.user_name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`truncate font-semibold text-slate-900 group-hover:text-[#0077B6] ${compact ? "text-[12.5px]" : "text-[13.5px]"}`}>{person.user_name}</span>
          {person.is_owner ? <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Owner" /> : null}
        </span>
        <span className="block truncate text-[11px] text-slate-500">
          {person.designation_name || (lead ?? "")}
          {person.designation_name || lead ? " · " : ""}
          <span className="font-mono">{person.emp_code || "—"}</span>
        </span>
      </span>
      {!compact ? (
        <span className={`shrink-0 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${ROLE_TAG[role] ?? ROLE_TAG.employee}`}>{role}</span>
      ) : null}
    </Link>
  );
}

/** Vertical tree row with connector lines. */
function Branch({ label, icon, count, open, onToggle, children, depth = 0 }: {
  label: ReactNode; icon: ReactNode; count?: number; open: boolean; onToggle: () => void; children: ReactNode; depth?: number;
}) {
  return (
    <li className="relative">
      <button type="button" onClick={onToggle} aria-expanded={open}
        className={`flex w-full items-center gap-2 border px-3 py-2.5 text-left transition hover:bg-slate-50 ${depth === 0 ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50/60"}`}>
        {open ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
        <span className="text-[#008CD3]">{icon}</span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-slate-900">{label}</span>
        {count != null ? <span className="bg-white px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-500 ring-1 ring-slate-200">{count}</span> : null}
      </button>
      {open ? (
        <ul className="ml-5 space-y-2 border-l border-slate-200 pb-1 pl-5 pt-2 [&>li]:relative [&>li]:before:absolute [&>li]:before:-left-5 [&>li]:before:top-5 [&>li]:before:h-px [&>li]:before:w-5 [&>li]:before:bg-slate-200">
          {children}
        </ul>
      ) : null}
    </li>
  );
}

export default function TeamHierarchyTree({ orgId }: { orgId: string }) {
  const [data, setData] = useState<OrgTeamHierarchy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"chart" | "tree">("chart");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({ leadership: true, teams: true, unassigned: false });

  const load = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Sign in required.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const d = await fetchOrgTeamHierarchy(token, orgId);
      setData(d);
      setError(null);
      setOpen((o) => ({ ...o, ...Object.fromEntries(d.teams.map((t) => [`team-${t.team_id}`, o[`team-${t.team_id}`] ?? true])) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load team hierarchy.");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const q = query.trim().toLowerCase();
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  const teams = useMemo(() => {
    if (!data) return [] as HierarchyTeam[];
    if (!q) return data.teams;
    return data.teams.filter((t) => t.team_name.toLowerCase().includes(q) || matches(t.manager, q) || t.members.some((m) => matches(m, q)));
  }, [data, q]);
  const unassigned = useMemo(() => (data ? (q ? data.unassigned.filter((p) => matches(p, q)) : data.unassigned) : []), [data, q]);
  const owner = data?.organization.owner ?? null;
  const otherLeaders = (data?.leadership ?? []).filter((p) => !p.is_owner);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center gap-2 border border-slate-200 bg-white py-16 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-[#008CD3]" />
        <p className="text-[14px]">Loading team hierarchy…</p>
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="flex items-center justify-between gap-3 border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
        {error}
        <button type="button" onClick={() => void load()} className="font-semibold underline">Retry</button>
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "People", value: data.totals.people, icon: <Users className="h-5 w-5" />, tone: "bg-sky-50 text-sky-600" },
          { label: "Teams", value: data.totals.teams, icon: <GitBranch className="h-5 w-5" />, tone: "bg-violet-50 text-violet-600" },
          { label: "In a team", value: data.totals.in_teams, icon: <ShieldCheck className="h-5 w-5" />, tone: "bg-emerald-50 text-emerald-600" },
          { label: "Not in a team", value: data.totals.unassigned, icon: <UserRound className="h-5 w-5" />, tone: "bg-amber-50 text-amber-600" },
        ].map((k) => (
          <div key={k.label} className="flex items-start gap-3 border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${k.tone}`}>{k.icon}</span>
            <span>
              <span className="block text-[12px] font-medium uppercase tracking-wide text-slate-500">{k.label}</span>
              <span className="mt-1 block text-2xl font-semibold tabular-nums text-slate-900">{k.value}</span>
            </span>
          </div>
        ))}
      </div>

      <section className="border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Team hierarchy</h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">Organization → leadership → teams → members. Click anyone to open their attendance.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a person or team…"
                className="h-10 w-full border border-slate-200 bg-slate-50/60 pl-9 pr-8 text-[13px] outline-none focus:border-[#008CD3] focus:bg-white focus:ring-2 focus:ring-[#008CD3]/15 sm:w-60" />
              {query ? (
                <button type="button" onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <div className="inline-flex border border-slate-200 p-0.5" role="group" aria-label="Hierarchy view">
              {([["chart", "Org chart", <Network key="c" className="h-4 w-4" />], ["tree", "Tree list", <GitBranch key="t" className="h-4 w-4" />]] as const).map(([id, label, icon]) => (
                <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id}
                  className={`inline-flex h-8 items-center gap-1.5 px-3 text-[12.5px] font-semibold transition ${view === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
                  {icon}{label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void load()} disabled={loading}
              className="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 disabled:opacity-50" aria-label="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* ---------- Org chart ---------- */}
        {view === "chart" ? (
          <div className="overflow-x-auto p-5 sm:p-6">
            <div className="mx-auto flex w-max min-w-full flex-col items-center">
              {/* root */}
              <div className="w-72 border-2 border-slate-900 bg-slate-900 px-4 py-3 text-white">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300"><Building2 className="h-3.5 w-3.5" />Organization</p>
                <p className="mt-0.5 truncate text-[16px] font-semibold">{data.organization.org_name}</p>
                {owner ? <p className="mt-0.5 truncate text-[12px] text-slate-300">Owner · {owner.user_name}{owner.designation_name ? ` · ${owner.designation_name}` : ""}</p> : null}
              </div>
              {otherLeaders.length ? (
                <>
                  <span className="h-6 w-px bg-slate-300" />
                  <div className="border border-dashed border-slate-300 bg-slate-50/70 p-3">
                    <p className="mb-2 text-center text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">Leadership</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {otherLeaders.map((p) => (
                        <div key={p.user_id} className="w-60"><PersonNode person={p} orgId={orgId} highlight={matches(p, q)} /></div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}

              {teams.length ? (
                <>
                  <span className="h-6 w-px bg-slate-300" />
                  <div className="flex items-start">
                    {teams.map((t) => (
                      <div key={t.team_id}
                        className="relative px-3 pt-6 before:absolute before:left-0 before:right-0 before:top-0 before:h-px before:bg-slate-300 first:before:left-1/2 last:before:right-1/2 after:absolute after:left-1/2 after:top-0 after:h-6 after:w-px after:bg-slate-300">
                        <div className="w-72 border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-sky-50/60 px-3 py-2.5">
                            <span className="flex min-w-0 items-center gap-2">
                              <GitBranch className="h-4 w-4 shrink-0 text-[#008CD3]" />
                              <span className="truncate text-[13.5px] font-semibold text-slate-900">{t.team_name}</span>
                            </span>
                            <span className="shrink-0 text-[11.5px] font-medium text-slate-500">{t.members.length + (t.manager ? 1 : 0)} people</span>
                          </div>
                          <div className="p-3">
                            {t.manager ? (
                              <>
                                <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Manager</p>
                                <PersonNode person={t.manager} orgId={orgId} lead="Team manager" highlight={matches(t.manager, q)} />
                              </>
                            ) : null}
                            {t.members.length ? (
                              <ul className="ml-4 mt-2 space-y-1.5 border-l border-slate-200 pl-4 [&>li]:relative [&>li]:before:absolute [&>li]:before:-left-4 [&>li]:before:top-1/2 [&>li]:before:h-px [&>li]:before:w-4 [&>li]:before:bg-slate-200">
                                {t.members.map((m) => (
                                  <li key={m.user_id}><PersonNode person={m} orgId={orgId} compact highlight={matches(m, q)} /></li>
                                ))}
                              </ul>
                            ) : <p className="mt-2 text-[12px] text-slate-400">No members yet.</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-6 border border-dashed border-slate-200 px-6 py-6 text-center text-[13px] text-slate-500">
                  {q ? "No team matches your search." : "No teams yet. Create one from the Create team tab."}
                </p>
              )}
            </div>
            {unassigned.length ? (
              <div className="mt-8 border-t border-slate-100 pt-5">
                <button type="button" onClick={() => toggle("unassigned")} className="flex items-center gap-2 text-[13px] font-semibold text-slate-700">
                  {open.unassigned ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  Not in a team <span className="bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700">{unassigned.length}</span>
                </button>
                {open.unassigned || q ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {unassigned.map((p) => <PersonNode key={p.user_id} person={p} orgId={orgId} compact highlight={matches(p, q)} />)}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* ---------- Tree list ---------- */}
        {view === "tree" ? (
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-3 border-2 border-slate-900 bg-slate-900 px-4 py-3 text-white">
              <Building2 className="h-5 w-5 text-slate-300" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold">{data.organization.org_name}</p>
                {owner ? <p className="truncate text-[12px] text-slate-300">Owner · {owner.user_name}</p> : null}
              </div>
            </div>
            <ul className="ml-5 space-y-2 border-l border-slate-300 pl-5 pt-2 [&>li]:relative [&>li]:before:absolute [&>li]:before:-left-5 [&>li]:before:top-5 [&>li]:before:h-px [&>li]:before:w-5 [&>li]:before:bg-slate-300">
              <Branch label="Leadership" icon={<ShieldCheck className="h-4 w-4" />} count={data.leadership.length} open={!!open.leadership} onToggle={() => toggle("leadership")}>
                {data.leadership.map((p) => <li key={p.user_id}><PersonNode person={p} orgId={orgId} highlight={matches(p, q)} /></li>)}
              </Branch>
              <Branch label="Teams" icon={<GitBranch className="h-4 w-4" />} count={teams.length} open={!!open.teams} onToggle={() => toggle("teams")}>
                {teams.length ? teams.map((t) => (
                  <Branch key={t.team_id} depth={1} label={t.team_name} icon={<Users className="h-4 w-4" />} count={t.members.length + (t.manager ? 1 : 0)}
                    open={!!open[`team-${t.team_id}`] || !!q} onToggle={() => toggle(`team-${t.team_id}`)}>
                    {t.manager ? <li><PersonNode person={t.manager} orgId={orgId} lead="Team manager" highlight={matches(t.manager, q)} /></li> : null}
                    {t.members.length ? (
                      <li>
                        <ul className="ml-5 space-y-1.5 border-l border-dashed border-slate-200 pl-5 [&>li]:relative [&>li]:before:absolute [&>li]:before:-left-5 [&>li]:before:top-1/2 [&>li]:before:h-px [&>li]:before:w-5 [&>li]:before:bg-slate-200">
                          {t.members.map((m) => <li key={m.user_id}><PersonNode person={m} orgId={orgId} compact highlight={matches(m, q)} /></li>)}
                        </ul>
                      </li>
                    ) : null}
                  </Branch>
                )) : <li className="text-[13px] text-slate-500">{q ? "No team matches your search." : "No teams yet."}</li>}
              </Branch>
              <Branch label="Not in a team" icon={<UserRound className="h-4 w-4" />} count={unassigned.length} open={!!open.unassigned || (!!q && unassigned.length > 0)} onToggle={() => toggle("unassigned")}>
                {unassigned.length ? unassigned.map((p) => <li key={p.user_id}><PersonNode person={p} orgId={orgId} compact highlight={matches(p, q)} /></li>)
                  : <li className="text-[13px] text-slate-500">Everyone is in a team.</li>}
              </Branch>
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
