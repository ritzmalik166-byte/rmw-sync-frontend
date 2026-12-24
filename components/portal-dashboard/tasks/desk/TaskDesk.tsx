"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { FaBuilding, FaChartColumn, FaCircleCheck, FaClipboardList, FaClockRotateLeft, FaListCheck, FaMagnifyingGlass, FaPlus, FaSitemap, FaTriangleExclamation, FaXmark } from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeStat } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { isOpenTask, isOverdue, taskStage } from "@/lib/myTasks";
import { type DeskTask, type StageFilter, deskRequest, usePeopleOf, useTaskDesk } from "@/lib/taskDesk";
import HistoryTab from "./HistoryTab";
import PerformanceTab from "./PerformanceTab";
import { type Send, TaskForm, TaskSheet } from "./TaskPopups";
import TasksTab from "./TasksTab";

const TaskMap = dynamic(() => import("./TaskMap"), { ssr: false });

const TABS = [
  { id: "tasks", label: "Tasks", icon: FaClipboardList }, { id: "map", label: "Map", icon: FaSitemap },
  { id: "history", label: "History", icon: FaClockRotateLeft }, { id: "performance", label: "Performance", icon: FaChartColumn },
] as const;
type Tab = (typeof TABS)[number]["id"];
type Popup = { kind: "assign"; person?: number } | { kind: "edit"; task: DeskTask };

/** Tasks for HR (every department) and managers (their own): assign, follow, review, history and performance. */
export default function TaskDesk({ orgId }: { orgId: string }) {
  return <Suspense fallback={null}><Desk orgId={orgId} /></Suspense>;
}

function Desk({ orgId }: { orgId: string }) {
  const params = useSearchParams(), pathname = usePathname();
  const { data, loading, error, reload, version } = useTaskDesk(orgId);
  const [department, setDepartment] = useState<number | null>(null);
  const [stage, setStage] = useState<StageFilter>("all");
  const [popup, setPopup] = useState<Popup | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const tab: Tab = TABS.find((t) => t.id === params.get("tab"))?.id ?? "tasks";
  const taskId = Number(params.get("task")) || null;

  // Next.js keeps useSearchParams in step with the native history calls
  const go = useCallback((next: { tab?: Tab; task?: number | null }) => {
    const q = new URLSearchParams(window.location.search);
    if (next.tab) { if (next.tab === "tasks") q.delete("tab"); else q.set("tab", next.tab); }
    if (next.task !== undefined) { if (next.task) q.set("task", String(next.task)); else q.delete("task"); }
    window.history.replaceState(null, "", q.size ? `${pathname}?${q}` : pathname);
  }, [pathname]);
  const openTask = useCallback((id: number) => go({ task: id }), [go]);
  const closeTask = useCallback(() => go({ task: null }), [go]);
  const close = useCallback(() => setPopup(null), []);
  const send: Send = useCallback(async (method, path, body, done) => {
    try {
      await deskRequest(orgId, path, { method, body });
      setToast(done);
      reload();
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Something went wrong. Please try again.";
    }
  }, [orgId, reload]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);
  useEffect(() => { // deadlines pass while the page is open
    const t = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const people = usePeopleOf(data, department);
  const tasks = useMemo(() => (data?.tasks ?? []).filter((t) => department === null || t.department_id === department), [data, department]);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <div className="space-y-4" aria-busy="true" aria-label="Loading tasks"><div className="h-[200px] animate-pulse rounded-[26px] bg-white/70" /><div className="h-14 animate-pulse rounded-2xl bg-white/70" /><div className="h-[380px] animate-pulse rounded-[18px] bg-white/70" /></div>;

  const open = tasks.filter(isOpenTask), overdue = open.filter((t) => isOverdue(t, now)).length;
  const review = tasks.filter((t) => taskStage(t) === "review").length, approved = tasks.filter((t) => taskStage(t) === "approved").length;
  const one = data.departments.find((d) => d.id === department) ?? (data.departments.length === 1 ? data.departments[0] : null);
  const scope = one?.department_name ?? "All departments";
  const show = (s: StageFilter) => { setStage(s); go({ tab: "tasks" }); };
  const assign = data.me.can_assign ? (person?: number) => setPopup({ kind: "assign", person }) : undefined;

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero eyebrow={scope} title="Team tasks" text={review ? `${review} ${review === 1 ? "task is" : "tasks are"} waiting for your review` : "Assign work and follow it to the end"}
        art={<img src="/portal/employee/art-tasks.svg" alt="" className="h-auto w-[92px] min-[400px]:w-[108px] sm:w-[170px]" />}
        facts={[{ label: "Open", value: open.length, icon: <FaListCheck /> }, { label: "In review", value: review, icon: <FaMagnifyingGlass /> }, { label: "Overdue", value: overdue, icon: <FaTriangleExclamation /> }]}
        actions={<>{assign ? <HeroButton icon={<FaPlus />} onClick={() => assign()}>Assign task</HeroButton> : null}<HeroRefresh busy={loading} onClick={reload} /></>} />

      <div className="hidden grid-cols-4 gap-[14px] lg:grid">
        {([
          ["purple", <FaListCheck key="i" />, "Open", open.length, "Not handed in yet", "art-calendar-purple.webp", "all"], ["orange", <FaMagnifyingGlass key="i" />, "In review", review, "Ready to check", "art-clock.webp", "review"],
          ["blue", <FaTriangleExclamation key="i" />, "Overdue", overdue, "Past the deadline", "art-hourglass.webp", "overdue"], ["green", <FaCircleCheck key="i" />, "Approved", approved, `In the last ${data.recent_days} days`, "art-calendar-green.webp", "approved"],
        ] as const).map(([tone, icon, label, value, hint, art, to]) => (
          <button key={label} type="button" onClick={() => show(to)} className="grid rounded-[18px] text-left transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5a34cb]"><HomeStat tone={tone} icon={icon} label={label} value={value} hint={hint} art={`/portal/employee/${art}`} artFloating={tone === "orange"} /></button>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div ref={tabs} role="tablist" aria-label="Team tasks" className="flex flex-1 gap-1 rounded-2xl bg-[#ece5f5] p-1 shadow-[0_4px_12px_rgba(88,70,140,0.12)]"
          onKeyDown={(e) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            const to = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
            go({ tab: to });
            tabs.current?.querySelector<HTMLElement>(`#task-tab-${to}`)?.focus();
          }}>
          {TABS.map((t) => (
            <button key={t.id} id={`task-tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="task-panel" tabIndex={tab === t.id ? 0 : -1} onClick={() => go({ tab: t.id })}
              className={`flex min-h-[50px] min-w-0 flex-auto items-center sm:flex-1 justify-center gap-2.5 rounded-xl px-1 text-[13px] font-semibold transition max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px] max-sm:leading-[14px] max-[359px]:text-[11px] ${tab === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
              <t.icon className="shrink-0 text-[13.5px]" aria-hidden />{t.label}
            </button>
          ))}
        </div>
        {data.departments.length > 1 ? (
          <label className="flex h-[52px] items-center gap-2.5 rounded-2xl border border-[#e0d6ea] bg-white/80 pl-4 pr-2 lg:w-[250px]"><FaBuilding className="shrink-0 text-[#5a34cb]" aria-hidden /><span className="sr-only">Department</span>
            <select value={department ?? ""} onChange={(e) => setDepartment(Number(e.target.value) || null)} className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-semibold outline-none"><option value="">All departments</option>{data.departments.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}</select></label>
        ) : null}
      </div>
      {error ? <ErrorBlock message={`Could not refresh: ${error}`} onRetry={reload} /> : null}

      <div id="task-panel" role="tabpanel" aria-labelledby={`task-tab-${tab}`}>
        {tab === "tasks" ? <TasksTab key={department ?? 0} tasks={tasks} people={people} stage={stage} setStage={setStage} now={now} recentDays={data.recent_days} onOpen={openTask} assign={assign ? <button type="button" onClick={() => assign()} className={primaryBtn}><FaPlus aria-hidden /> Assign task</button> : null} /> : null}
        {tab === "map" ? <TaskMap key={department ?? 0} desk={data} people={people} tasks={tasks} now={now} onOpen={openTask} onPerson={assign} /> : null}
        {tab === "history" ? <HistoryTab orgId={orgId} department={department} people={people} version={version} onOpen={openTask} /> : null}
        {tab === "performance" ? <PerformanceTab orgId={orgId} orgName={data.org_name} department={department} scope={scope} version={version} now={now} onOpen={openTask} onAssign={assign} /> : null}
      </div>

      {taskId && !popup ? <TaskSheet key={taskId} orgId={orgId} id={taskId} version={version} send={send} onClose={closeTask} onEdit={(task) => setPopup({ kind: "edit", task })} /> : null}
      {popup ? <TaskForm desk={data} department={department} task={popup.kind === "edit" ? popup.task : undefined} person={popup.kind === "assign" ? popup.person : undefined} send={send} onClose={close} onDone={() => { close(); closeTask(); }} /> : null}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[100001] flex justify-center px-4 lg:bottom-28" role="status" aria-live="polite">
        {toast ? <div className="success-banner-enter pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-[#221a59] py-2 pl-4 pr-2 text-[13px] font-medium leading-5 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)]"><FaCircleCheck className="shrink-0 text-[#6fe0a3]" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]">{toast}</span><button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"><FaXmark aria-hidden /></button></div> : null}
      </div>
    </div>
  );
}
