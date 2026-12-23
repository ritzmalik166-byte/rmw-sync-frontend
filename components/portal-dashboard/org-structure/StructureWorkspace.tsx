"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { FaBuilding, FaCircleCheck, FaCircleExclamation, FaClockRotateLeft, FaPlus, FaSitemap, FaUserSlash, FaUsersRectangle, FaXmark } from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { useOrgStructure } from "@/lib/orgStructure";
import ActivityTab from "./ActivityTab";
import { DepartmentForm, type Save, TeamForm } from "./StructureForms";
import { DepartmentsTab, Empty, TeamsTab } from "./StructureLists";
import { type Popup, StructurePopup } from "./StructurePopups";
import { count, primaryBtn } from "./structureUi";

const StructureMap = dynamic(() => import("./StructureMap"), { ssr: false });

const TABS = [
  { id: "departments", label: "Departments", short: "Depts", icon: FaBuilding },
  { id: "teams", label: "Teams", short: "Teams", icon: FaUsersRectangle },
  { id: "create", label: "Create", short: "Create", icon: FaPlus },
  { id: "map", label: "Map", short: "Map", icon: FaSitemap },
  { id: "activity", label: "Activity", short: "Activity", icon: FaClockRotateLeft },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Departments, managers, teams and leads in one place. HR and admins see and change everything, managers their own departments. */
export default function StructureWorkspace(props: { orgId: string; teamHref?: (id: number) => string; mapHref?: string }) {
  return <Suspense fallback={null}><Workspace {...props} /></Suspense>;
}

function Workspace({ orgId, teamHref, mapHref }: { orgId: string; teamHref?: (id: number) => string; mapHref?: string }) {
  const params = useSearchParams(), pathname = usePathname();
  const tab: Tab = TABS.find((t) => t.id === params.get("tab"))?.id ?? "departments";
  const { structure: s, loading, error, reload, change, busy } = useOrgStructure(orgId);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [making, setMaking] = useState<"department" | "team">("department");
  const [round, setRound] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setPopup(null), []);

  // Next.js keeps useSearchParams in step with the native history calls
  const go = (id: Tab) => window.history.replaceState(null, "", id === "departments" ? pathname : `${pathname}?tab=${id}`);
  const save: Save = useCallback(async (changes, done) => {
    try {
      await change(changes);
      setToast({ ok: true, text: done });
      return true;
    } catch (e) {
      setToast({ ok: false, text: e instanceof Error ? e.message : "Something went wrong. Please try again." });
      return false;
    }
  }, [change]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.ok ? 3500 : 7000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!s) return error ? <ErrorBlock message={error} onRetry={reload} /> : <div className="space-y-4" aria-busy={loading} aria-label="Loading departments and teams"><div className="h-14 animate-pulse rounded-2xl bg-white/70" /><div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded-[18px] bg-white/70" />)}</div></div>;
  if (!s.me.can_create) return <Empty title="Only managers can change teams" note="HR decides who manages a department. You can still see the whole structure on the team map." action={mapHref ? <Link href={mapHref} className={primaryBtn}><FaSitemap aria-hidden /> Open the team map</Link> : undefined} />;

  const noManager = s.departments.filter((d) => d.manager_id === null).length;
  const facts = [
    count(s.departments.length, "department"), count(s.teams.length, "team"), count(s.people.length, "person", "people"),
  ];
  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <div ref={tabs} role="tablist" aria-label="Teams and departments" className="grid grid-cols-5 gap-1 rounded-2xl bg-[#ece5f5] p-1 shadow-[0_4px_12px_rgba(88,70,140,0.12)]"
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          const to = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
          go(to);
          tabs.current?.querySelector<HTMLElement>(`#structure-tab-${to}`)?.focus();
        }}>
        {TABS.map((t) => (
          <button key={t.id} id={`structure-tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="structure-panel" tabIndex={tab === t.id ? 0 : -1} onClick={() => go(t.id)}
            className={`flex min-h-[50px] min-w-0 items-center justify-center gap-2.5 rounded-xl px-1 text-[14px] font-semibold transition max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px] max-sm:leading-[14px] ${tab === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
            <t.icon className="shrink-0 text-[15px]" aria-hidden /><span className="truncate max-sm:hidden">{t.label}</span><span className="max-w-full truncate sm:hidden">{t.short}</span>
          </button>
        ))}
      </div>

      {error ? <ErrorBlock message={`Could not refresh: ${error}`} onRetry={reload} /> : null}

      <div id="structure-panel" role="tabpanel" aria-labelledby={`structure-tab-${tab}`} className="space-y-4">
        {tab === "departments" ? (
          <>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-1">
              <p className="text-[14.5px] font-medium text-[#33366b]">{facts.join(" · ")}</p>
              {noManager && s.me.full ? <p className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#a84a00]"><FaCircleExclamation aria-hidden />{count(noManager, "department has", "departments have")} no manager</p> : null}
              {s.me.full && s.departments.length && s.withoutDepartment.length ? <button type="button" onClick={() => go("map")} className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#5a34cb] hover:underline"><FaUserSlash aria-hidden />{count(s.withoutDepartment.length, "person has", "people have")} no department</button> : null}
              {s.departments.length ? <button type="button" onClick={() => setPopup({ kind: "department" })} className={`${primaryBtn} ml-auto max-sm:w-full`}><FaPlus aria-hidden /> New department</button> : null}
            </div>
            <DepartmentsTab s={s} open={setPopup} />
          </>
        ) : null}
        {tab === "teams" ? <TeamsTab s={s} open={setPopup} teamHref={teamHref} /> : null}
        {tab === "create" ? (
          <section className="hrms-card mx-auto max-w-2xl p-4 sm:p-6">
            <div role="group" aria-label="What to create" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#ece5f5] p-1">
              {(["department", "team"] as const).map((k) => <button key={k} type="button" aria-pressed={making === k} onClick={() => setMaking(k)} className={`h-10 rounded-lg text-[14px] font-semibold capitalize transition ${making === k ? "bg-white text-[#5a34cb] shadow-sm" : "text-[#4a4d78] hover:bg-white/60"}`}>{k}</button>)}
            </div>
            {making === "department"
              ? <DepartmentForm key={`d${round}`} s={s} busy={busy} save={save} onDone={() => { setRound((n) => n + 1); go("departments"); }} />
              : <TeamForm key={`t${round}`} s={s} busy={busy} save={save} onDone={() => { setRound((n) => n + 1); go("teams"); }} />}
          </section>
        ) : null}
        {tab === "map" ? <StructureMap s={s} open={setPopup} save={save} busy={busy} blocked={popup !== null} /> : null}
        {tab === "activity" ? <ActivityTab orgId={orgId} /> : null}
      </div>

      {popup ? <StructurePopup popup={popup} s={s} busy={busy} save={save} onClose={close} open={setPopup} /> : null}
      <div className={`pointer-events-none fixed inset-x-0 z-[100001] flex justify-center px-4 ${popup ? "top-4" : "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-28"}`} role="status" aria-live="polite">
        {toast ? (
          <div className={`success-banner-enter pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl py-2 pl-4 pr-2 text-[14px] font-medium leading-5 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)] ${toast.ok ? "bg-[#221a59]" : "bg-[#b80f36]"}`}>
            {toast.ok ? <FaCircleCheck className="shrink-0 text-[#6fe0a3]" aria-hidden /> : <FaCircleExclamation className="shrink-0" aria-hidden />}
            <span className="min-w-0 [overflow-wrap:anywhere]">{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"><FaXmark aria-hidden /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
