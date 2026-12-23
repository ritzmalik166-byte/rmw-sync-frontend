"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { select } from "d3-selection";
import "d3-transition";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { FaCompress, FaExpand, FaMinus, FaPlus, FaUserPlus, FaUsers } from "react-icons/fa6";
import { SearchBox, count, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { STAGE } from "@/components/portal-dashboard/tasks/taskUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { toneOf } from "@/lib/orgStructure";
import { dueLabel, isOpenTask, isOverdue, taskStage } from "@/lib/myTasks";
import type { DeskData, DeskPerson, DeskTask } from "@/lib/taskDesk";
import { Blank } from "./deskUi";

const panel = "rounded-2xl border border-[#e0d6ea] bg-white/95 shadow-[0_8px_22px_rgba(60,40,130,0.16)] backdrop-blur";
const SHOW = [
  { id: "active", label: "Active" }, { id: "review", label: "In review" }, { id: "overdue", label: "Overdue" }, { id: "all", label: "All" },
] as const;
type Show = (typeof SHOW)[number]["id"];

type Box = { key: string; x: number; y: number; w: number; h: number; from?: Box; line: string } & (
  | { kind: "department"; id: number | null; name: string; note: string } | { kind: "person"; person: DeskPerson; tasks: DeskTask[] } | { kind: "task"; task: DeskTask });

/**
 * Departments, their people and everybody's tasks. Wide screens read from left to right;
 * phones get one narrow column, indented like a folder tree, so nothing has to be zoomed to be read.
 */
function layout(departments: DeskData["departments"], people: DeskPerson[], tasks: DeskTask[], narrow: boolean) {
  const boxes: Box[] = [];
  const X = narrow ? [0, 26, 52] : [0, 270, 560], W = narrow ? [292, 266, 240] : [210, 230, 270], H = [58, 56, 60], GAP = 12;
  const mine = new Map<number, DeskTask[]>();
  for (const t of tasks) mine.set(t.employee_id, [...(mine.get(t.employee_id) ?? []), t]);
  let y = 0;
  for (const d of [...departments, null]) {
    const here = people.filter((p) => (d ? p.department_id === d.id : p.department_id === null || !departments.some((x) => x.id === p.department_id)))
      .sort((a, b) => Number(b.user_id === d?.manager_id) - Number(a.user_id === d?.manager_id) || (mine.get(b.user_id)?.length ?? 0) - (mine.get(a.user_id)?.length ?? 0));
    if (!here.length) continue;
    const line = toneOf(d?.id ?? null).line.match(/#\w+/)![0];
    const n = here.reduce((s, p) => s + (mine.get(p.user_id)?.length ?? 0), 0);
    const head: Box = { kind: "department", key: `d${d?.id ?? 0}`, id: d?.id ?? null, name: d?.department_name ?? "Other people", note: `${count(here.length, "person", "people")}, ${count(n, "task")}`, x: X[0], y, w: W[0], h: H[0], line };
    const first = boxes.push(head);
    if (narrow) y += H[0] + GAP;
    for (const p of here) {
      const list = mine.get(p.user_id) ?? [], start = y;
      const who: Box = { kind: "person", key: `p${p.user_id}`, person: p, tasks: list, x: X[1], y, w: W[1], h: H[1], from: head, line };
      boxes.push(who);
      if (narrow) y += H[1] + GAP;
      for (const t of list) { boxes.push({ kind: "task", key: `t${t.task_id}`, task: t, x: X[2], y, w: W[2], h: H[2], from: who, line }); y += H[2] + GAP; }
      if (!narrow) { y = Math.max(y, start + H[1] + GAP); who.y = start + Math.max(0, (y - GAP - start - H[1]) / 2); }
    }
    // next to the first person, so a long department still starts with its name
    if (!narrow) head.y = boxes[first].y + (H[1] - H[0]) / 2;
    y += narrow ? 18 : 32;
  }
  return { boxes, width: X[2] + W[2], height: Math.max(0, y - 20) };
}

const wire = (b: Box, narrow: boolean) => {
  const a = b.from!, y = b.y + b.h / 2;
  if (narrow) return `M${a.x + 13} ${a.y + a.h}V${y - 10}Q${a.x + 13} ${y} ${b.x} ${y}`;
  const x = a.x + a.w, from = a.y + a.h / 2, mid = (x + b.x) / 2;
  return `M${x} ${from}C${mid} ${from} ${mid} ${y} ${b.x} ${y}`;
};

export default function TaskMap({ desk, people, tasks, now, onOpen, onPerson }: { desk: DeskData; people: DeskPerson[]; tasks: DeskTask[]; now: number; onOpen: (id: number) => void; /** Assign to this person. */ onPerson?: (id: number) => void }) {
  const stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null);
  const zoomer = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 768);
  const [show, setShow] = useState<Show>("active");
  const [everyone, setEveryone] = useState(false);
  const [query, setQuery] = useState("");
  const [full, setFull] = useState(false);
  const [percent, setPercent] = useState(100);

  const map = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tasks.filter((t) => show === "all" || (show === "active" ? t.complete_status !== "approved" : show === "review" ? taskStage(t) === "review" : isOverdue(t, now)));
    const byPerson = (p: DeskPerson) => p.user_name.toLowerCase().includes(q), names = new Set(people.filter(byPerson).map((p) => p.user_id));
    const found = q ? list.filter((t) => names.has(t.employee_id) || t.task_title.toLowerCase().includes(q)) : list;
    const busy = new Set(found.map((t) => t.employee_id));
    return layout(desk.departments, people.filter((p) => busy.has(p.user_id) || (q ? names.has(p.user_id) : everyone && !p.is_owner)), found, narrow);
  }, [desk.departments, people, tasks, show, everyone, query, narrow, now]);

  const size = useRef(map);
  useEffect(() => { size.current = map; }, [map]);
  /** The whole map, or (`readable`) its top at a size that can be read. */
  const fit = useCallback((readable: boolean, ms = 300) => {
    const el = stage.current, z = zoomer.current, { width, height } = size.current;
    if (!el || !z || !width) return;
    const top = 74, across = (el.clientWidth - 32) / width, k = readable ? Math.min(1, Math.max(0.7, across)) : Math.max(0.12, Math.min(1, across, (el.clientHeight - top - 76) / Math.max(1, height)));
    const t = zoomIdentity.translate(Math.max(16, (el.clientWidth - width * k) / 2), top).scale(k);
    select(el).transition().duration(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms).call(z.transform, t);
  }, []);
  useEffect(() => {
    const el = stage.current!;
    const z = zoom<HTMLDivElement, unknown>().scaleExtent([0.12, 2]).on("zoom", (e) => {
      world.current!.style.transform = `translate(${e.transform.x}px,${e.transform.y}px) scale(${e.transform.k})`;
      setPercent(Math.round(e.transform.k * 100));
    });
    zoomer.current = z;
    select(el).call(z).on("dblclick.zoom", null);
    const wide = matchMedia("(min-width: 768px)"), turn = () => setNarrow(!wide.matches);
    wide.addEventListener("change", turn);
    return () => { wide.removeEventListener("change", turn); select(el).on(".zoom", null); };
  }, []);
  // start at the top again when something else is shown; live updates leave the view alone
  useEffect(() => fit(true, 0), [fit, narrow, show, everyone, query, full]);
  useEffect(() => {
    if (!full) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-structure-dialog]")) setFull(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [full]);
  const zoomBy = (k: number) => zoomer.current && select(stage.current!).transition().duration(200).call(zoomer.current.scaleBy, k);
  const arrows = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || !zoomer.current) return;
    const step: Record<string, [number, number]> = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] };
    if (step[e.key]) select(stage.current!).call(zoomer.current.translateBy, ...step[e.key]);
    else if (e.key === "+" || e.key === "=") zoomBy(1.3);
    else if (e.key === "-") zoomBy(1 / 1.3);
    else if (e.key === "0") fit(false);
    else return;
    e.preventDefault();
  };

  return (
    <div className={`isolate overflow-hidden bg-[#f6effb] bg-[radial-gradient(#cdbff0_1.2px,transparent_1.3px)] [background-size:26px_26px] text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif] ${full ? "fixed inset-0 z-[20000]" : "relative h-[calc(100dvh-230px-env(safe-area-inset-bottom))] min-h-[420px] rounded-[18px] border border-[#e4d8ec] shadow-[0_8px_18px_rgba(88,70,140,0.14)] lg:h-[calc(100dvh-210px)] lg:min-h-[500px]"}`}>
      <div ref={stage} tabIndex={0} onKeyDown={arrows} role="group" aria-label="Map of departments, people and their tasks. Arrow keys move it, plus and minus zoom."
        className="absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5a34cb]">
        <div ref={world} className="absolute left-0 top-0 origin-top-left" style={{ width: map.width, height: map.height }}>
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={map.width} height={map.height} fill="none" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            {map.boxes.map((b) => (b.from ? <path key={b.key} d={wire(b, narrow)} stroke={b.line} /> : null))}
          </svg>
          {map.boxes.map((b) => <Node key={b.key} b={b} now={now} onOpen={onOpen} onPerson={onPerson} />)}
        </div>
      </div>
      {!map.boxes.length ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pt-10"><div className="pointer-events-auto w-full max-w-[400px] rounded-2xl bg-white/90">
          <Blank title="No tasks to show here" action={everyone || query ? undefined : <button type="button" onClick={() => setEveryone(true)} className={primaryBtn}><FaUsers aria-hidden /> Show everyone</button>}>{query ? "Nothing matches your search." : "People appear here with the tasks they are working on."}</Blank></div></div>
      ) : null}

      <div className="absolute left-3 right-[68px] top-3 flex gap-2 sm:right-auto">
        <div className="min-w-0 flex-1 sm:w-[240px] sm:flex-none"><SearchBox value={query} onChange={setQuery} label="Find a person or task" /></div>
        <select aria-label="Which tasks" value={show} onChange={(e) => setShow(e.target.value as Show)} className="h-11 min-w-0 rounded-xl border border-[#ddd3e8] bg-white px-2.5 text-[13.5px] font-semibold outline-none focus:border-[#6b42e0] max-sm:w-[118px]">{SHOW.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      </div>
      <div className={`${panel} absolute right-3 top-3 p-0.5`}><Tool label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull((v) => !v)}>{full ? <FaCompress aria-hidden /> : <FaExpand aria-hidden />}</Tool></div>
      <div role="toolbar" aria-label="Map tools" className={`${panel} absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center p-1`}>
        <Tool label="Also show people without tasks" on={everyone} onClick={() => setEveryone((v) => !v)} text="Everyone"><FaUsers aria-hidden /></Tool>
        <span className="mx-1 h-6 w-px bg-[#e0d6ea]" aria-hidden />
        <Tool label="Zoom out" onClick={() => zoomBy(1 / 1.35)}><FaMinus aria-hidden /></Tool>
        <button type="button" onClick={() => fit(false)} title="Show everything" aria-label={`Zoom ${percent}%. Show everything`} className="h-11 w-12 rounded-xl text-[13px] font-semibold tabular-nums hover:bg-[#f1ecff]">{percent}%</button>
        <Tool label="Zoom in" onClick={() => zoomBy(1.35)}><FaPlus aria-hidden /></Tool>
      </div>
    </div>
  );
}

function Tool({ label, onClick, on, text, children }: { label: string; onClick: () => void; on?: boolean; text?: string; children: ReactNode }) {
  return <button type="button" onClick={onClick} aria-label={label} aria-pressed={on} title={label} className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl text-[14px] font-semibold transition active:scale-95 ${text ? "px-3" : ""} ${on ? "bg-[#5f3ad0] text-white" : "text-[#33366b] hover:bg-[#f1ecff] hover:text-[#5a34cb]"}`}>{children}{text}</button>;
}

function Node({ b, now, onOpen, onPerson }: { b: Box; now: number; onOpen: (id: number) => void; onPerson?: (id: number) => void }) {
  const style = { left: b.x, top: b.y, width: b.w, height: b.h };
  if (b.kind === "department") {
    const tone = toneOf(b.id);
    return <div style={style} className={`absolute flex flex-col justify-center rounded-2xl border-2 px-4 ${tone.soft} ${tone.line}`}><b className="truncate text-[15.5px] leading-5">{b.name}</b><span className={`truncate text-[12.5px] font-semibold leading-[18px] ${tone.ink}`}>{b.note}</span></div>;
  }
  if (b.kind === "person") {
    const open = b.tasks.filter(isOpenTask).length, late = b.tasks.filter((t) => isOverdue(t, now)).length;
    const inner = (
      <>
        <UserAvatar name={b.person.user_name} image={b.person.user_image} className="pointer-events-none h-10 w-10 rounded-full text-[17px]" />
        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold leading-[18px]">{b.person.user_name}</span><span className={`block truncate text-[12.5px] leading-4 ${late ? "font-semibold text-[#b80f36]" : "text-[#4a4d78]"}`}>{late ? `${late} overdue, ${open} open` : b.tasks.length ? `${open} open` : "No tasks"}</span></span>
      </>
    );
    const cls = "absolute flex items-center gap-2.5 rounded-2xl border border-[#e4dbf0] bg-white px-2.5 text-left shadow-[0_3px_8px_rgba(88,70,140,0.1)]";
    return onPerson && !b.person.is_owner
      ? <button type="button" style={style} onClick={() => onPerson(b.person.user_id)} aria-haspopup="dialog" title={`Assign a task to ${b.person.user_name}`} className={`${cls} group transition hover:border-[#a88ff0]`}>{inner}<FaUserPlus className="shrink-0 text-[13px] text-[#8a7bc4] group-hover:text-[#5a34cb]" aria-hidden /></button>
      : <div style={style} className={cls}>{inner}</div>;
  }
  const s = STAGE[taskStage(b.task)], due = dueLabel(b.task, now), late = due.tone === "late";
  return (
    <button type="button" style={style} onClick={() => onOpen(b.task.task_id)} aria-haspopup="dialog" title={b.task.task_title}
      className={`absolute flex items-center gap-2.5 rounded-2xl border bg-white pl-2.5 pr-3 text-left shadow-[0_3px_8px_rgba(88,70,140,0.1)] transition hover:border-[#a88ff0] hover:shadow-[0_6px_16px_rgba(88,70,140,0.2)] ${late ? "border-[#f3a3b2]" : "border-[#e4dbf0]"}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${s.solid}`} aria-hidden>{s.icon}</span>
      <span className="min-w-0"><span className="block truncate text-[13.5px] font-semibold leading-[18px]">{b.task.task_title}</span><span className="block truncate text-[12.5px] leading-4 text-[#4a4d78]">{s.label} · <span className={late ? "font-semibold text-[#b80f36]" : ""}>{due.text}</span></span></span>
    </button>
  );
}
