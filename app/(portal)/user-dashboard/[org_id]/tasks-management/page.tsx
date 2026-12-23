"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowDownWideShort, FaArrowRight, FaArrowUpWideShort, FaCalendarDays, FaCalendarWeek, FaCircleCheck, FaClipboardList, FaClock, FaHourglassHalf,
  FaInbox, FaLayerGroup, FaListCheck, FaMagnifyingGlass, FaPlay, FaRotateLeft, FaRotateRight, FaSliders, FaTriangleExclamation, FaUserCheck, FaUsers,
} from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryStatGroup, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { DUE_TONE, PersonRow, PRIORITY, PriorityFlag, STAGE, STAGES, StageChip, TrackBar, ghostBtn, headIcon } from "@/components/portal-dashboard/tasks/taskUi";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type TaskAssigner, useEmployeePortal } from "@/lib/employeePortal";
import { type MyTask, type TaskPerson, type TaskStage, daysUntil, dueLabel, isOpenTask, isOverdue, localDate, taskStage } from "@/lib/myTasks";
import { buildStaticDetailHref } from "@/lib/static-export";

type View = "tasks" | "people" | "deadlines";
type StageFilter = "all" | "overdue" | TaskStage;

const FIRST_TASKS = 8;
const FIRST_PEOPLE = 6;
const PRIORITY_RANK: Record<string, number> = { low: 0, medium: 1, high: 2 };
const time = (v?: string | null) => (v ? new Date(v).getTime() || 0 : 0);
const SORTS: Record<string, { label: string; by: (t: MyTask) => number | string }> = {
  created: { label: "Created", by: (t) => time(t.created_at) },
  updated: { label: "Updated", by: (t) => time(t.updated_at) },
  deadline: { label: "Deadline", by: (t) => time(t.task_deadline) },
  start: { label: "Start date", by: (t) => time(t.task_start_date) },
  title: { label: "Title", by: (t) => t.task_title.toLowerCase() },
  priority: { label: "Priority", by: (t) => PRIORITY_RANK[t.task_priority] ?? 1 },
  status: { label: "Status", by: (t) => STAGE[taskStage(t)].step },
};
const NO_FILTERS = { search: "", priority: "", from: "", until: "" };
const field = "h-10 w-full min-w-0 rounded-xl border border-[#ded8e6] bg-white/80 px-2.5 text-[13.5px] font-medium outline-none transition focus:border-[#5a34cb] focus:ring-2 focus:ring-[#5a34cb]/20";

function TaskCard({ task, now, href, onPerson }: { task: MyTask; now: number; href: string; onPerson: () => void }) {
  const stage = taskStage(task);
  const due = dueLabel(task, now);
  const by = task.assigned_by_name ?? "Unknown";
  return (
    <li className={`relative flex min-w-0 flex-col rounded-2xl border bg-white/65 p-3.5 transition hover:border-[#cdbff5] hover:bg-white hover:shadow-[0_8px_20px_rgba(88,70,140,0.14)] ${due.tone === "late" ? "border-[#f9c0c9]" : "border-[#e9e0e6]"}`}>
      <div className="flex items-center justify-between gap-2">
        <StageChip stage={stage} />
        <PriorityFlag priority={task.task_priority} />
      </div>
      <h3 className="mt-2.5 text-[15.5px] font-bold leading-[21px] tracking-[-0.02em]">
        {/* the whole card is the link; the person button sits above it */}
        <Link href={href} className="line-clamp-2 [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[#5a34cb]">{task.task_title}</Link>
      </h3>
      <p className="mt-1 line-clamp-2 min-h-[36px] text-[13px] leading-[18px] text-[#4a4d78] [overflow-wrap:anywhere]">{task.task_description?.trim() || "No description added."}</p>
      <div className="mt-auto pt-3">
        <TrackBar stage={stage} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[12.5px] leading-[18px]">
          <span className="flex items-center gap-1.5 text-[#4a4d78]"><FaCalendarDays aria-hidden />{localDate(task.task_start_date)} – {localDate(task.task_deadline)}</span>
          <span className={`flex items-center gap-1.5 font-semibold ${DUE_TONE[due.tone]}`}>{due.tone === "late" ? <FaTriangleExclamation aria-hidden /> : due.tone === "done" ? <FaCircleCheck aria-hidden /> : <FaClock aria-hidden />}{due.text}</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#efe7ec] pt-2.5">
          <button type="button" onClick={onPerson} aria-haspopup="dialog" title={`View ${by}’s profile`} className="group relative z-[1] flex min-w-0 items-center gap-2 rounded-lg text-left">
            <UserAvatar name={by} image={task.assigned_by_profile_image} className="h-8 w-8 rounded-full text-[14px]" />
            <span className="min-w-0"><span className="block text-[11.5px] leading-[14px] text-[#4a4d78]">Assigned by</span><span className="block truncate text-[13px] font-semibold leading-[17px] group-hover:text-[#5a34cb] group-hover:underline">{by}</span></span>
          </button>
          <span className="flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-[#5a34cb]" aria-hidden>#{task.task_id} <FaArrowRight className="text-[11px]" /></span>
        </div>
      </div>
    </li>
  );
}

export default function MyTasksPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const openProfile = useColleagueProfile();
  const { data, loading, error, reload } = useEmployeePortal<MyTask[]>(orgId, "/task-management/get-my-tasks");
  const assigners = useEmployeePortal<TaskAssigner[]>(orgId, "task-assigners");

  const [view, setView] = useState<View>("tasks"); // phone and tablet show one at a time
  const [stage, setStage] = useState<StageFilter>("all");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState({ key: "created", ascending: false });
  const [showFilters, setShowFilters] = useState(false); // phone and tablet only
  const [allTasks, setAllTasks] = useState(false);
  const [allPeople, setAllPeople] = useState(false);
  const now = new Date().getTime();

  const tasks = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const count = (s: TaskStage) => tasks.filter((t) => taskStage(t) === s).length;
  const open = tasks.filter(isOpenTask);
  const overdue = open.filter((t) => isOverdue(t, now));
  const dueSoon = open.filter((t) => !isOverdue(t, now) && daysUntil(t.task_deadline, now) <= 7);
  const upcoming = [...open].sort((a, b) => time(a.task_deadline) - time(b.task_deadline)).slice(0, 8);
  const finished = tasks.length - open.length;
  const percent = tasks.length ? Math.round((finished / tasks.length) * 100) : 0;

  // Everyone who has given this employee work, busiest first.
  const givers = useMemo(() => {
    const map = new Map<number, TaskPerson & { open: number; total: number }>();
    for (const t of tasks) {
      const p = map.get(t.assigned_by_id) ?? { user_id: t.assigned_by_id, user_name: t.assigned_by_name ?? "Unknown", user_image: t.assigned_by_profile_image ?? null, open: 0, total: 0 };
      p.total++;
      if (isOpenTask(t)) p.open++;
      map.set(t.assigned_by_id, p);
    }
    return [...map.values()].sort((a, b) => b.open - a.open || b.total - a.total);
  }, [tasks]);
  const others = (assigners.data ?? []).filter((p) => !givers.some((g) => g.user_id === p.user_id));
  const showPerson = (p: TaskPerson) => {
    const g = givers.find((x) => x.user_id === p.user_id);
    openProfile({ user_id: p.user_id, user_name: p.user_name, user_image: p.user_image, stats: g ? [{ label: "Tasks to you", value: g.total }, { label: "Open", value: g.open }, { label: "Finished", value: g.total - g.open }] : undefined });
  };

  const q = filters.search.trim().toLowerCase();
  const by = SORTS[sort.key].by;
  const shown = tasks
    .filter((t) => stage === "all" || (stage === "overdue" ? isOverdue(t, now) : taskStage(t) === stage))
    .filter((t) => !filters.priority || t.task_priority === filters.priority)
    .filter((t) => !filters.from || String(t.assigned_by_id) === filters.from)
    .filter((t) => !filters.until || time(t.task_deadline) <= new Date(`${filters.until}T23:59:59`).getTime())
    .filter((t) => !q || [t.task_title, t.task_description, t.assigned_by_name, t.reporting_manager_name, t.task_id].join(" ").toLowerCase().includes(q))
    .sort((a, b) => {
      const x = by(a), z = by(b);
      return (x < z ? -1 : x > z ? 1 : a.task_id - b.task_id) * (sort.ascending ? 1 : -1);
    });
  const extraFilters = [filters.priority, filters.from, filters.until].filter(Boolean).length;
  const filtered = stage !== "all" || q || extraFilters;
  const clear = () => { setStage("all"); setFilters(NO_FILTERS); };
  const hrefOf = (t: MyTask) => buildStaticDetailHref(`/user-dashboard/${orgId}/tasks-management`, { task_id: t.task_id });
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");
  const chips: { id: StageFilter; label: string; n: number }[] = [
    { id: "all", label: "All", n: tasks.length },
    ...STAGES.map((s) => ({ id: s, label: STAGE[s].label, n: count(s) })),
    { id: "overdue", label: "Overdue", n: overdue.length },
  ];
  // sits in the card header on laptops and above the list on phones and tablets
  const searchBox = (
    <label className="relative block">
      <span className="sr-only">Search tasks</span>
      <FaMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#5a34cb]" aria-hidden />
      <input type="search" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} placeholder="Search tasks" className={`${field} pl-9`} />
    </label>
  );
  const refresh = () => { reload(); assigners.reload(); };

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art="/portal/employee/art-clipboard.svg" title="My tasks" subtitle="Work assigned to you" actions={
          <button type="button" onClick={refresh} className={`${ghostBtn} max-md:w-full`}><FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> Refresh</button>
        }>
          {data ? (
            <div className={`relative grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
              <HistoryStatGroup title="Open work" note={`${open.length} open`} items={[
                { kind: "today", label: "To start", value: count("new") + count("received"), icon: <FaInbox /> },
                { kind: "leave", label: "In progress", value: count("in-progress"), icon: <FaPlay /> },
                { kind: "late", label: "Delayed", value: count("delay"), icon: <FaHourglassHalf /> },
              ]} />
              <HistoryStatGroup title="Manager review" note={`${finished} submitted`} items={[
                { kind: "half_day", label: "In review", value: count("review"), icon: <FaMagnifyingGlass /> },
                { kind: "present", label: "Approved", value: count("approved") },
                { kind: "absent", label: "Sent back", value: count("rejected"), icon: <FaRotateLeft /> },
              ]} />
            </div>
          ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-6"
          icon={<FaListCheck />} iconClassName={`${headIcon} bg-[#eee1fd] text-[#6b2fd0]`} title="Your progress" subtitle="Across all your tasks">
          {data ? (
            <>
              <HistoryTiles items={[
                { k: "Overdue", v: overdue.length, icon: <FaTriangleExclamation />, bg: "bg-[#fde2e6]", fg: "text-[#d3123f]" },
                { k: "Next 7 days", v: dueSoon.length, icon: <FaCalendarWeek />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
                { k: "Total", v: tasks.length, icon: <FaLayerGroup />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
              ]} />
              <div className="flex items-center gap-3 md:max-xl:shrink-0">
                <span className="shrink-0 [&>svg]:h-10 [&>svg]:w-10"><ProgressRing value={percent} label={`${percent}% of tasks submitted`} /></span>
                <p className="text-[14px] leading-5"><b className="text-[17px] tracking-[-0.02em] tabular-nums">{percent}%</b> submitted</p>
                <p className="ml-auto text-right text-[13px] leading-5 text-[#4a4d78]">{finished} of {tasks.length} tasks</p>
              </div>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading tasks">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-[230px] animate-pulse rounded-[18px] bg-white/70" />)}
        </div>
      ) : null}

      {data ? (
        <>
          <HistoryViewSwitch value={view} onChange={setView} options={[
            { id: "tasks", label: "Tasks", icon: <FaClipboardList /> },
            { id: "people", label: "People", icon: <FaUsers /> },
            { id: "deadlines", label: "Deadlines", icon: <FaCalendarWeek /> },
          ]} />

          {/* Row 2: tasks, then people and deadlines (beside the tasks from xl, below them on small laptops) */}
          <div className={`grid grid-cols-1 items-start gap-x-[14px] gap-y-4 transition-opacity xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`min-w-0 ${show("tasks")}`} icon={<FaClipboardList />} iconClassName={`${headIcon} bg-[#ffc9cd]`} title="All tasks"
              subtitle={`${shown.length} of ${tasks.length} shown`}
              action={
                <div className="flex items-center gap-3">
                  {filtered ? <button type="button" onClick={clear} className="whitespace-nowrap text-[13.5px] font-semibold text-[#5a34cb] hover:underline">Clear filters</button> : null}
                  <div className="w-[250px] max-lg:hidden">{searchBox}</div>
                </div>
              }>
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by status">
                {chips.map((c) => (
                  <button key={c.id} type="button" onClick={() => setStage(c.id)} aria-pressed={stage === c.id}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[13px] font-semibold transition active:scale-[0.97] lg:h-8 lg:rounded-lg ${stage === c.id ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "bg-[#efe9f4] text-[#3b3f6b] hover:bg-[#e4daf7]"}`}>
                    {c.label}<span className={`min-w-5 rounded-md px-1 text-center text-[11.5px] leading-[18px] tabular-nums ${stage === c.id ? "bg-white/20" : "bg-white/80"}`}>{c.n}</span>
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,1.35fr)]">
                <div className="lg:hidden">{searchBox}</div>
                <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className={`${ghostBtn} lg:hidden`}>
                  <FaSliders aria-hidden /> Filters{extraFilters ? <span className="rounded-md bg-[#5a34cb] px-1.5 text-[11.5px] leading-[18px] text-white">{extraFilters}</span> : null}
                </button>
                <div className={`col-span-2 grid grid-cols-2 gap-2 sm:max-lg:grid-cols-4 lg:contents ${showFilters ? "" : "max-lg:hidden"}`}>
                  <select aria-label="Priority" value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))} className={field}>
                    <option value="">Any priority</option>
                    {Object.entries(PRIORITY).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
                  </select>
                  <select aria-label="Assigned by" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} className={field}>
                    <option value="">From anyone</option>
                    {givers.map((g) => <option key={g.user_id} value={g.user_id}>{g.user_name}</option>)}
                  </select>
                  <input type="date" aria-label="Deadline until" title="Deadline until" value={filters.until} onChange={(e) => setFilters((f) => ({ ...f, until: e.target.value }))} className={field} />
                  <div className="flex min-w-0 gap-1.5">
                    <select aria-label="Sort by" value={sort.key} onChange={(e) => setSort((s) => ({ ...s, key: e.target.value }))} className={field}>
                      {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                    </select>
                    <button type="button" onClick={() => setSort((s) => ({ ...s, ascending: !s.ascending }))} aria-label={sort.ascending ? "Ascending, switch to descending" : "Descending, switch to ascending"}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[#5a34cb] transition hover:bg-[#dfd4ff]">
                      {sort.ascending ? <FaArrowUpWideShort aria-hidden /> : <FaArrowDownWideShort aria-hidden />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3.5">
                {shown.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2 min-[1700px]:grid-cols-3">
                    {(allTasks ? shown : shown.slice(0, FIRST_TASKS)).map((t) => (
                      <TaskCard key={t.task_id} task={t} now={now} href={hrefOf(t)}
                        onPerson={() => showPerson({ user_id: t.assigned_by_id, user_name: t.assigned_by_name ?? "Unknown", user_image: t.assigned_by_profile_image ?? null })} />
                    ))}
                  </ul>
                ) : tasks.length ? <HomeEmpty>No tasks match these filters.</HomeEmpty> : (
                  <div className="flex flex-col items-center rounded-xl border border-dashed border-[#ddd3e2] px-4 py-8 text-center">
                    <img src="/portal/employee/art-clipboard.svg" alt="" className="h-24 w-auto" />
                    <p className="mt-3 text-[15.5px] font-bold">No tasks assigned yet</p>
                    <p className="mt-0.5 text-[13.5px] text-[#4a4d78]">When someone assigns you work, it will appear here.</p>
                  </div>
                )}
                {shown.length > FIRST_TASKS ? (
                  <button type="button" onClick={() => setAllTasks((v) => !v)} className="mt-3 h-11 w-full rounded-xl bg-[#ece5ff] text-[14px] font-semibold text-[#5a34cb] transition hover:bg-[#dfd4ff] active:scale-[0.99]">
                    {allTasks ? "Show fewer tasks" : `Show all ${shown.length} tasks`}
                  </button>
                ) : null}
              </div>
            </HomeCard>

            <div className={`grid min-w-0 grid-cols-1 gap-x-[14px] gap-y-4 lg:max-xl:grid-cols-2 ${view === "tasks" ? "max-lg:hidden" : ""}`}>
              <HomeCard className={`min-w-0 ${show("people")}`} icon={<FaUsers />} iconClassName={`${headIcon} bg-[#eee1fd] text-[#6b2fd0]`} title="People" subtitle="Tap a person to see their profile or chat">
                <h3 className="flex items-center gap-2 text-[14px] font-bold leading-5"><FaUserCheck className="text-[#0a9f55]" aria-hidden />Gave you tasks</h3>
                {givers.length ? (
                  <ul className="mt-2 grid grid-cols-1 gap-2 sm:max-lg:grid-cols-2">
                    {givers.map((g) => (
                      <li key={g.user_id}><PersonRow name={g.user_name} image={g.user_image} note={`${g.total} task${g.total === 1 ? "" : "s"}, ${g.total - g.open} finished`} onClick={() => showPerson(g)}
                        badge={g.open ? <span className="shrink-0 rounded-lg bg-[#deecfd] px-2 text-[12px] font-semibold leading-6 text-[#0b57b0]">{g.open} open</span> : null} /></li>
                    ))}
                  </ul>
                ) : <p className="mt-1.5 text-[13px] text-[#4a4d78]">No one has assigned you a task yet.</p>}

                <h3 className="mt-4 flex items-center gap-2 border-t border-[#e9e0e6] pt-3.5 text-[14px] font-bold leading-5"><FaClipboardList className="text-[#5a34cb]" aria-hidden />{givers.length ? "Can also assign you tasks" : "Can assign you tasks"}</h3>
                {assigners.error ? (
                  <p className="mt-1.5 text-[13px] text-[#a50e30]">Could not load this list. <button type="button" onClick={assigners.reload} className="font-semibold underline">Try again</button></p>
                ) : !assigners.data ? <div className="mt-2 h-14 animate-pulse rounded-xl bg-[#ece5f5]" aria-busy="true" /> : others.length ? (
                  <>
                    <ul className="mt-2 grid grid-cols-1 gap-2 sm:max-lg:grid-cols-2">
                      {(allPeople ? others : others.slice(0, FIRST_PEOPLE)).map((p) => (
                        <li key={p.user_id}><PersonRow name={p.user_name} image={p.user_image} note={[p.designation || p.role_name || (p.is_owner ? "Owner" : ""), p.department_name].filter(Boolean).join(" · ")} onClick={() => showPerson(p)} /></li>
                      ))}
                    </ul>
                    {others.length > FIRST_PEOPLE ? <button type="button" onClick={() => setAllPeople((v) => !v)} className="mt-2.5 text-[13.5px] font-semibold text-[#5a34cb] hover:underline">{allPeople ? "Show fewer" : `Show all ${others.length}`}</button> : null}
                  </>
                ) : <p className="mt-1.5 text-[13px] text-[#4a4d78]">No one else has this permission.</p>}
              </HomeCard>

              <HomeCard className={`min-w-0 ${show("deadlines")}`} icon={<FaCalendarWeek />} iconClassName={`${headIcon} bg-[#deecfd] text-[#0b70e0]`} title="Next deadlines" subtitle="Open tasks, earliest first">
                {upcoming.length ? (
                  <ul className="grid grid-cols-1 gap-2 sm:max-lg:grid-cols-2">
                    {upcoming.map((t) => {
                      const due = dueLabel(t, now);
                      return (
                        <li key={t.task_id}>
                          <Link href={hrefOf(t)} className="group flex items-center gap-3 rounded-xl border border-[#e9e0e6] bg-white/60 p-2 transition hover:border-[#cdbff5] hover:bg-white">
                            <span className={`flex h-[46px] w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${due.tone === "late" ? "border-[#f9c0c9] bg-[#ffecee]" : due.tone === "soon" ? "border-[#f8d3ab] bg-[#ffefdd]" : "border-[#b7d5f7] bg-[#e8f2fe]"}`}>
                              <b className="text-[16px] leading-5 tabular-nums">{localDate(t.task_deadline, { day: "2-digit" })}</b>
                              <span className="text-[10.5px] font-semibold uppercase leading-3 text-[#4a4d78]">{localDate(t.task_deadline, { month: "short" })}</span>
                            </span>
                            <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold leading-5 group-hover:text-[#5a34cb]">{t.task_title}</span><span className={`block text-[12.5px] font-semibold leading-[17px] ${DUE_TONE[due.tone]}`}>{due.text}</span></span>
                            <span className="shrink-0 xl:max-[1439px]:hidden"><StageChip stage={taskStage(t)} /></span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : <HomeEmpty>Nothing is due. You are all caught up.</HomeEmpty>}
              </HomeCard>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
