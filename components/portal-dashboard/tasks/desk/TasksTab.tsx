"use client";

import { useState } from "react";
import { FaClipboardList, FaSliders } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { SearchBox, count } from "@/components/portal-dashboard/org-structure/structureUi";
import { PRIORITY, STAGE, STAGES, ghostBtn } from "@/components/portal-dashboard/tasks/taskUi";
import { type DeskPerson, type DeskTask, type StageFilter, inStage } from "@/lib/taskDesk";
import { Blank, TaskCard, chip, chipRow, field } from "./deskUi";

const RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };
const time = (v?: string | null) => (v ? new Date(v).getTime() : 0);
const SORTS: Record<string, { label: string; by: (a: DeskTask, b: DeskTask) => number }> = {
  newest: { label: "Newest first", by: (a, b) => b.task_id - a.task_id },
  deadline: { label: "Earliest deadline", by: (a, b) => time(a.task_deadline) - time(b.task_deadline) },
  priority: { label: "Highest priority", by: (a, b) => (RANK[a.task_priority] ?? 1) - (RANK[b.task_priority] ?? 1) || time(a.task_deadline) - time(b.task_deadline) },
};
const NONE = { search: "", person: "", priority: "", from: "", until: "" };
const PAGE = 12;

export default function TasksTab({ tasks, people, stage, setStage, now, recentDays, onOpen, assign }: {
  tasks: DeskTask[]; people: DeskPerson[]; stage: StageFilter; setStage: (s: StageFilter) => void; now: number; recentDays: number; onOpen: (id: number) => void; assign?: React.ReactNode;
}) {
  const [f, setF] = useState(NONE);
  const [sort, setSort] = useState("newest");
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const put = (k: keyof typeof NONE) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setLimit(PAGE); };
  const q = f.search.trim().toLowerCase();
  // the numbers on the chips follow the other filters
  const base = tasks.filter((t) => (!f.person || String(t.employee_id) === f.person) && (!f.priority || t.task_priority === f.priority)
    && (!f.from || time(t.task_deadline) >= time(`${f.from}T00:00:00`)) && (!f.until || time(t.task_deadline) <= time(`${f.until}T23:59:59`))
    && (!q || [t.task_title, t.task_description, t.employee_name, t.assigned_by_name, `#${t.task_id}`].join(" ").toLowerCase().includes(q)));
  const shown = base.filter((t) => inStage(t, stage, now)).sort(SORTS[sort].by);
  const extra = [f.person, f.priority, f.from, f.until].filter(Boolean).length;
  const withTasks = new Set(tasks.map((t) => t.employee_id));
  const clear = () => { setF(NONE); setStage("all"); };
  const label = "block text-[11.5px] font-semibold text-hr-muted";

  return (
    <HomeCard icon={<FaClipboardList />} iconClassName="bg-hr-absent-soft" title="Tasks" subtitle={`Open work, and tasks approved in the last ${recentDays} days`}
      action={extra || q || stage !== "all" ? <button type="button" onClick={clear} className="whitespace-nowrap text-[12.5px] font-semibold text-hr-primary hover:underline">Clear filters</button> : null}>
      <div className={chipRow} role="group" aria-label="Status">
        {(["all", "review", "overdue", ...STAGES.filter((s) => s !== "review")] as StageFilter[]).map((s) => {
          const n = base.filter((t) => inStage(t, s, now)).length;
          return <button key={s} type="button" aria-pressed={stage === s} onClick={() => { setStage(s); setLimit(PAGE); }} className={chip(stage === s)}>{s === "all" ? "All" : s === "overdue" ? "Overdue" : STAGE[s].label}<span className={`rounded-md px-1.5 text-[11.5px] tabular-nums ${stage === s ? "bg-white/20" : "bg-white"}`}>{n}</span></button>;
        })}
      </div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_190px_auto]">
        <SearchBox value={f.search} onChange={(v) => put("search")({ target: { value: v } })} label="Search tasks or people" />
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className={`${field} max-sm:order-last max-sm:col-span-2 ${open ? "" : "max-sm:hidden"}`}>{Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={`${ghostBtn} h-10!`}><FaSliders aria-hidden /> Filters{extra ? <span className="rounded-md bg-hr-primary px-1.5 text-[11px] leading-[18px] text-white">{extra}</span> : null}</button>
      </div>
      {open ? (
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <label className={label}>Employee<select value={f.person} onChange={put("person")} className={`${field} mt-1`}><option value="">Everyone</option>{people.filter((p) => withTasks.has(p.user_id)).map((p) => <option key={p.user_id} value={p.user_id}>{p.user_name}</option>)}</select></label>
          <label className={label}>Priority<select value={f.priority} onChange={put("priority")} className={`${field} mt-1`}><option value="">Any</option>{Object.entries(PRIORITY).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select></label>
          <label className={label}>Due from<input type="date" value={f.from} max={f.until || undefined} onChange={put("from")} className={`${field} mt-1`} /></label>
          <label className={label}>Due until<input type="date" value={f.until} min={f.from || undefined} onChange={put("until")} className={`${field} mt-1`} /></label>
        </div>
      ) : null}

      <div className="mt-3.5">
        {shown.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">{shown.slice(0, limit).map((t) => <li key={t.task_id} className="min-w-0"><TaskCard task={t} now={now} onOpen={() => onOpen(t.task_id)} /></li>)}</ul>
        ) : tasks.length ? <Blank title="No tasks match">Try another status or clear the filters.</Blank> : <Blank title="No tasks yet" action={assign}>Assign the first task and follow its progress here.</Blank>}
        {shown.length > limit ? <button type="button" onClick={() => setLimit((n) => n + PAGE * 2)} className="mt-3 h-10 w-full rounded-xl bg-hr-half-soft text-[13px] font-semibold text-hr-primary transition hover:bg-hr-half-soft active:scale-[0.99]">Show more ({count(shown.length - limit, "task")} left)</button> : null}
      </div>
    </HomeCard>
  );
}
