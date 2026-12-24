"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { FaCircleCheck, FaCircleExclamation, FaCircleQuestion, FaKey, FaPuzzlePiece, FaTableColumns, FaUser, FaUsers, FaXmark } from "react-icons/fa6";
import { HomeEmpty, HomeSkeleton, HomeStat } from "@/components/portal-dashboard/employee-portal/homeUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { count, Dialog, SearchBox } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { changesBetween, fetchAccess, saveAccess, type AccessData, type AccessPerson, type Category, type Services } from "@/lib/featureAccess";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { AccessScene, DashboardPill } from "./accessUi";
import DashboardsTab, { matchesPerson } from "./DashboardsTab";
import GuideTab from "./GuideTab";
import { PersonAccess, placeOf, SaveBar } from "./PersonAccess";

const TABS = [
  { id: "people", label: "People & features", short: "People", icon: FaUsers },
  { id: "dashboards", label: "Dashboards", short: "Dashboards", icon: FaTableColumns },
  { id: "guide", label: "How it works", short: "Guide", icon: FaCircleQuestion },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Who can open which feature. The Feature Access and Dashboards pages are this same page, each starting on its own tab. */
export default function AccessWorkspace({ start }: { start: Tab }) {
  return <Suspense fallback={<HomeSkeleton />}><Workspace start={start} /></Suspense>;
}

function Workspace({ start }: { start: Tab }) {
  const orgId = String(useParams()?.org_id ?? "");
  const pathname = usePathname(), params = useSearchParams();
  const tab: Tab = TABS.find((t) => t.id === params.get("tab"))?.id ?? start;
  const [data, setData] = useState<AccessData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  /** Unsaved switches per person, so looking at somebody else loses nothing. */
  const [drafts, setDrafts] = useState<Record<number, Services>>({});
  const [sheet, setSheet] = useState(false);
  const wide = useMediaQuery("(min-width: 1024px)");
  const tabs = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAccess(orgId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this page.");
    } finally {
      setLoading(false);
    }
  }, [orgId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.ok ? 4000 : 8000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const unsaved = Object.keys(drafts).length > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  // Next.js keeps useSearchParams in step with the native history calls
  const go = (id: Tab) => window.history.replaceState(null, "", id === start ? pathname : `${pathname}?tab=${id}`);
  const open = (id: number) => { setSelected(id); setSheet(true); go("people"); };

  if (!data) return error ? <ErrorBlock message={error} onRetry={load} /> : <HomeSkeleton />;

  const person = data.people.find((p) => p.user_id === selected) ?? (wide ? data.people.find((p) => !p.locked) ?? data.people[0] : null) ?? null;
  const draft = person ? drafts[person.user_id] : undefined;
  const setDraft = (p: AccessPerson, next: Services | null) => setDrafts((all) => {
    const rest = Object.fromEntries(Object.entries(all).filter(([id]) => Number(id) !== p.user_id));
    return next && Object.keys(changesBetween(p.services, next)).length ? { ...rest, [p.user_id]: next } : rest;
  });
  const save = async () => {
    if (!person || !draft) return;
    setSaving(true);
    try {
      const saved = await saveAccess(orgId, person.user_id, changesBetween(person.services, draft));
      setData((d) => d && { ...d, people: d.people.map((p) => (p.user_id === saved.user_id ? saved : p)) });
      setDraft(person, null);
      setSheet(false);
      setToast({ ok: true, text: saved.dashboard !== person.dashboard ? `Saved. ${saved.user_name} now opens the ${saved.dashboard} dashboard.` : `Saved the access of ${saved.user_name}.` });
    } catch (e) {
      setToast({ ok: false, text: e instanceof Error ? e.message : "Could not save. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const management = data.people.filter((p) => p.dashboard === "management").length, employee = data.people.length - management;
  const bar = person && draft ? <SaveBar data={data} person={person} draft={draft} busy={saving} onUndo={() => setDraft(person, null)} onSave={save} /> : null;

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero eyebrow={<><FaKey className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Feature access</>} title="Who can open what" text="Switch a feature on for someone. The right dashboard comes with it."
        art={<AccessScene />}
        facts={[{ label: "People", value: data.people.length, icon: <FaUsers /> }, { label: "Employee", value: employee, icon: <FaUser /> }, { label: "Management", value: management, icon: <FaTableColumns /> }]}
        actions={<><HeroButton icon={<FaCircleQuestion />} onClick={() => go("guide")}>How it works</HeroButton><HeroRefresh busy={loading} onClick={load} /></>} />

      <div className="hidden grid-cols-2 gap-[14px] lg:grid xl:grid-cols-4">
        <HomeStat tone="blue" icon={<FaUsers />} art="/portal/employee/art-people.svg" label="People" value={data.people.length} hint="In your company" />
        <HomeStat tone="green" icon={<FaUser />} art="/portal/employee/art-clipboard.svg" label="Employee" value={employee} hint="On this dashboard" />
        <HomeStat tone="purple" icon={<FaTableColumns />} art="/portal/employee/art-vault.svg" label="Management" value={management} hint="On this dashboard" />
        <HomeStat tone="orange" icon={<FaPuzzlePiece />} art="/portal/employee/art-calendar-purple.webp" label="Features" value={data.services.length} hint="You can switch" />
      </div>

      <div ref={tabs} role="tablist" aria-label="Feature access" className="grid grid-cols-3 gap-1 rounded-2xl bg-[#ece5f5] p-1 shadow-[0_4px_12px_rgba(88,70,140,0.12)]"
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          const to = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
          go(to);
          tabs.current?.querySelector<HTMLElement>(`#access-tab-${to}`)?.focus();
        }}>
        {TABS.map((t) => (
          <button key={t.id} id={`access-tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="access-panel" tabIndex={tab === t.id ? 0 : -1} onClick={() => go(t.id)}
            className={`flex min-h-[50px] min-w-0 items-center justify-center gap-2.5 rounded-xl px-1 text-[13px] font-semibold transition max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px] max-sm:leading-[14px] ${tab === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
            <t.icon className="shrink-0 text-[13.5px]" aria-hidden /><span className="truncate max-sm:hidden">{t.label}</span><span className="max-w-full truncate sm:hidden">{t.short}</span>
          </button>
        ))}
      </div>

      {error ? <ErrorBlock message={`Could not refresh: ${error}`} onRetry={load} /> : null}

      <div id="access-panel" role="tabpanel" aria-labelledby={`access-tab-${tab}`}>
        {tab === "people" ? (
          <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)]">
            <PeopleColumn data={data} drafts={drafts} selected={wide ? person?.user_id ?? null : null} onSelect={open} />
            {wide && person ? (
              <section className="hrms-card min-w-0" aria-label={`Access of ${person.user_name}`}>
                <div className="p-4 sm:p-5"><PersonAccess key={person.user_id} data={data} person={person} draft={draft ?? person.services} onDraft={(n) => setDraft(person, n)} /></div>
                {bar ? <div className="success-banner-enter sticky bottom-0 z-10 rounded-b-[18px] border-t border-[#e2d8ee] bg-[#fdf8f7] px-5 py-3.5 shadow-[0_-8px_20px_rgba(88,70,140,0.1)]">{bar}</div> : null}
              </section>
            ) : null}
          </div>
        ) : null}
        {tab === "dashboards" ? <DashboardsTab data={data} onOpen={open} /> : null}
        {tab === "guide" ? <GuideTab data={data} onStart={() => go("people")} /> : null}
      </div>

      {!wide && sheet && person && tab === "people" ? (
        <Dialog title={person.user_name} subtitle={placeOf(person)} onClose={() => setSheet(false)} footer={bar}>
          <PersonAccess key={person.user_id} data={data} person={person} draft={draft ?? person.services} onDraft={(n) => setDraft(person, n)} withHeader={false} />
        </Dialog>
      ) : null}

      <div className={`pointer-events-none fixed inset-x-0 z-[100001] flex justify-center px-4 ${!wide && sheet ? "top-4" : "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-28"}`} role="status" aria-live="polite">
        {toast ? (
          <div className={`success-banner-enter pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl py-2 pl-4 pr-2 text-[13px] font-medium leading-5 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)] ${toast.ok ? "bg-[#221a59]" : "bg-[#b80f36]"}`}>
            {toast.ok ? <FaCircleCheck className="shrink-0 text-[#6fe0a3]" aria-hidden /> : <FaCircleExclamation className="shrink-0" aria-hidden />}
            <span className="min-w-0 [overflow-wrap:anywhere]">{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"><FaXmark aria-hidden /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PeopleColumn({ data, drafts, selected, onSelect }: { data: AccessData; drafts: Record<number, Services>; selected: number | null; onSelect: (id: number) => void }) {
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<Category | "all">("all");
  const shown = data.people.filter((p) => (only === "all" || p.dashboard === only) && matchesPerson(p, query));
  return (
    <section className="hrms-card min-w-0 p-3 lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:flex-col" aria-label="People">
      <div className="shrink-0"><SearchBox value={query} onChange={setQuery} label="Search people" /></div>
      <div role="group" aria-label="Show" className="mt-2.5 grid shrink-0 grid-cols-3 gap-1 rounded-xl bg-[#ece5f5] p-1">
        {(["all", "employee", "management"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={`h-9 min-w-0 rounded-lg px-1 text-[11.5px] font-semibold capitalize tracking-[-0.01em] transition ${only === k ? "bg-white text-[#5a34cb] shadow-sm" : "text-[#4a4d78] hover:bg-white/60"}`}>{k === "management" ? "Manage" : k}</button>
        ))}
      </div>
      <p className="px-1 pb-1.5 pt-2.5 text-[11.5px] text-[#4a4d78]">{count(shown.length, "person", "people")}</p>
      <ul className="min-h-0 space-y-1 lg:-mr-1.5 lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5">
        {shown.map((p) => {
          const on = selected === p.user_id;
          return (
            <li key={p.user_id}>
              <button type="button" onClick={() => onSelect(p.user_id)} aria-current={on || undefined}
                className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition ${on ? "bg-[#ece5ff] ring-1 ring-inset ring-[#5a34cb]/35" : "hover:bg-[#f6f2ff]"}`}>
                <UserAvatar name={p.user_name} image={p.user_image} className="h-9 w-9 rounded-xl text-[13.5px]" />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[19px]">{p.user_name}</span><span className="block truncate text-[11.5px] leading-[17px] text-[#4a4d78]">{placeOf(p)}</span></span>
                {drafts[p.user_id] ? <span className="shrink-0 rounded-md bg-[#ffe6c4] px-1.5 text-[11px] font-semibold leading-5 text-[#9a4a00]">Not saved</span> : p.dashboard === "management" ? <DashboardPill type="management" small /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length ? <HomeEmpty>No one matches your search</HomeEmpty> : null}
    </section>
  );
}
