"use client";

import type { ReactNode } from "react";
import { FaBan, FaBoxOpen, FaCalendarDays, FaCircleCheck, FaCircleExclamation, FaClock, FaHourglassHalf, FaPaperPlane, FaPen, FaPlay, FaRightLeft, FaRotateLeft, FaTriangleExclamation, FaUserPlus } from "react-icons/fa6";
import { DUE_TONE, PriorityFlag, StageChip, TrackBar } from "@/components/portal-dashboard/tasks/taskUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { dueLabel, localDate, taskStage } from "@/lib/myTasks";
import { type DeskTask, RANGES, type Range, type RangeId, type Score, type TaskEventKind, rangeOf } from "@/lib/taskDesk";

export const field = "h-11 w-full min-w-0 rounded-xl border border-[#ddd3e8] bg-white px-3 text-[14px] font-medium text-[#0b0b4f] outline-none transition focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20";
export const chip = (on: boolean) => `inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition active:scale-[0.97] ${on ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "bg-[#f1ecff] text-[#23265a] hover:bg-[#e6dcff]"}`;
/** Chips scroll sideways on phones and wrap on wider screens. */
export const chipRow = "-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0";

export const EVENT: Record<TaskEventKind, { text: string; label: string; icon: ReactNode; cls: string }> = {
  assigned: { text: "assigned this task", label: "Assigned", icon: <FaUserPlus />, cls: "bg-[#ece5ff] text-[#5a34cb]" },
  received: { text: "received it", label: "Received", icon: <FaBoxOpen />, cls: "bg-[#e6e4ef] text-[#3b3f6b]" },
  started: { text: "started working", label: "Started", icon: <FaPlay />, cls: "bg-[#deecfd] text-[#0b57b0]" },
  delayed: { text: "marked it as delayed", label: "Delayed", icon: <FaHourglassHalf />, cls: "bg-[#fee0c0] text-[#a84a00]" },
  submitted: { text: "handed it in", label: "Handed in", icon: <FaPaperPlane />, cls: "bg-[#fdedbd] text-[#855400]" },
  approved: { text: "approved it", label: "Approved", icon: <FaCircleCheck />, cls: "bg-[#c9ecd0] text-[#0a7f45]" },
  sent_back: { text: "sent it back", label: "Sent back", icon: <FaRotateLeft />, cls: "bg-[#fdd9de] text-[#b80f36]" },
  edited: { text: "changed the task", label: "Changed", icon: <FaPen />, cls: "bg-[#e9e5f1] text-[#4a4d78]" },
  reassigned: { text: "gave it to someone else", label: "Reassigned", icon: <FaRightLeft />, cls: "bg-[#ece5ff] text-[#5a34cb]" },
  deleted: { text: "deleted the task", label: "Deleted", icon: <FaBan />, cls: "bg-[#fdd9de] text-[#b80f36]" },
};

export function DueText({ task, now }: { task: DeskTask; now: number }) {
  const due = dueLabel(task, now);
  return <span className={`flex items-center gap-1.5 whitespace-nowrap font-semibold ${DUE_TONE[due.tone]}`}>{due.tone === "late" ? <FaTriangleExclamation aria-hidden /> : due.tone === "done" ? <FaCircleCheck aria-hidden /> : <FaClock aria-hidden />}{due.text}</span>;
}

export function TaskCard({ task, now, onOpen }: { task: DeskTask; now: number; onOpen: () => void }) {
  const late = dueLabel(task, now).tone === "late";
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog"
      className={`flex h-full w-full min-w-0 flex-col rounded-2xl border bg-white/65 p-3.5 text-left transition hover:border-[#cdbff5] hover:bg-white hover:shadow-[0_8px_20px_rgba(88,70,140,0.14)] active:scale-[0.99] ${late ? "border-[#f9c0c9]" : "border-[#e9e0e6]"}`}>
      <span className="flex w-full items-center justify-between gap-2"><StageChip stage={taskStage(task)} /><PriorityFlag priority={task.task_priority} /></span>
      <span className="mt-2.5 line-clamp-2 text-[15.5px] font-bold leading-[21px] tracking-[-0.02em] [overflow-wrap:anywhere]">{task.task_title}</span>
      <span className="mt-2.5 flex w-full min-w-0 items-center gap-2.5">
        <UserAvatar name={task.employee_name} image={task.employee_image} className="h-8 w-8 rounded-full text-[14px]" />
        <span className="min-w-0"><span className="block truncate text-[13.5px] font-semibold leading-[18px]">{task.employee_name}</span><span className="block truncate text-[12px] leading-4 text-[#4a4d78]">{task.department_name ?? "No department"}</span></span>
      </span>
      <span className="mt-auto block w-full pt-3">
        <TrackBar stage={taskStage(task)} />
        <span className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[12.5px] leading-[18px]">
          <span className="flex items-center gap-1.5 text-[#4a4d78]"><FaCalendarDays aria-hidden />{localDate(task.task_start_date)} – {localDate(task.task_deadline)}</span>
          <DueText task={task} now={now} />
        </span>
      </span>
      {task.can_review ? <span className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#5a34cb] text-[13.5px] font-semibold text-white">Review the work</span> : null}
    </button>
  );
}

export type Picked = { id: RangeId } & Range;
export const pickRange = (id: RangeId): Picked => ({ id, ...rangeOf(id) });

/** Ready-made periods, or any two dates. */
export function RangePicker({ value, onChange }: { value: Picked; onChange: (v: Picked) => void }) {
  return (
    <div className="space-y-2.5">
      <div className={chipRow} role="group" aria-label="Period">
        {RANGES.map((r) => <button key={r.id} type="button" aria-pressed={value.id === r.id} onClick={() => onChange(r.id === "custom" ? { ...value, id: "custom" } : pickRange(r.id))} className={chip(value.id === r.id)}>{r.label}</button>)}
      </div>
      {value.id === "custom" ? (
        <div className="grid max-w-[440px] grid-cols-2 gap-2.5">
          <label className="block text-[12.5px] font-semibold text-[#4a4d78]">From<input type="date" value={value.from} max={value.to} required onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value, to: e.target.value > value.to ? e.target.value : value.to })} className={`${field} mt-1`} /></label>
          <label className="block text-[12.5px] font-semibold text-[#4a4d78]">To<input type="date" value={value.to} min={value.from} required onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value, from: e.target.value < value.from ? e.target.value : value.from })} className={`${field} mt-1`} /></label>
        </div>
      ) : null}
    </div>
  );
}

export const PARTS = [
  { key: "approved", label: "Approved", color: "bg-[#0b9a55]" }, { key: "review", label: "In review", color: "bg-[#f59e0b]" },
  { key: "open", label: "Not due yet", color: "bg-[#0b70e0]" }, { key: "overdue", label: "Overdue", color: "bg-[#d3123f]" },
] as const;

/** All tasks of a person or department in one bar. */
export function PartsBar({ score }: { score: Score }) {
  const parts = PARTS.filter((p) => score[p.key]);
  const text = parts.map((p) => `${score[p.key]} ${p.label.toLowerCase()}`).join(", ");
  return (
    <div className="flex h-2.5 gap-0.5" role="img" aria-label={text || "No tasks"}>
      {parts.map((p) => <span key={p.key} title={`${p.label}: ${score[p.key]} of ${score.total}`} className={`h-full min-w-1.5 rounded-[4px] transition hover:brightness-110 ${p.color}`} style={{ flexGrow: score[p.key], flexBasis: 0 }} />)}
    </div>
  );
}

export function PartsKey({ score }: { score?: Score }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-medium text-[#23265a]" aria-label="Colours">
      {PARTS.map((p) => <li key={p.key} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-[3px] ${p.color}`} aria-hidden />{p.label}{score ? <b className="tabular-nums">{score[p.key]}</b> : null}</li>)}
    </ul>
  );
}

export function ScoreBadge({ score, large }: { score: number | null; large?: boolean }) {
  const tone = score === null ? "bg-[#e9e5f1] text-[#4a4d78]" : score >= 75 ? "bg-[#c9ecd0] text-[#0a7040]" : score >= 50 ? "bg-[#ffe6c4] text-[#94480a]" : "bg-[#fdd9de] text-[#b80f36]";
  return <span className={`flex shrink-0 flex-col items-center justify-center rounded-2xl font-bold tabular-nums ${large ? "h-16 w-16 text-[24px]" : "h-12 w-12 text-[18px]"} leading-none ${tone}`} title={score === null ? "No task was due yet" : `Score ${score} out of 100`}>{score ?? "–"}<span className="mt-1 text-[10.5px] font-semibold leading-none">score</span></span>;
}

export function Blank({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#ddd3e2] bg-white/40 px-4 py-9 text-center">
      <img src="/portal/employee/art-clipboard.svg" alt="" className="h-24 w-auto" />
      <p className="mt-3 text-[15.5px] font-bold">{title}</p>
      {children ? <p className="mt-0.5 max-w-[340px] text-[13.5px] leading-5 text-[#4a4d78]">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
export const Bars = ({ count = 4 }: { count?: number }) => <div className="space-y-2.5" aria-busy="true" aria-label="Loading">{Array.from({ length: count }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-[#efe8f3]" />)}</div>;
export const Problem = ({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) => (
  <p role="alert" className="flex items-center gap-3 rounded-xl bg-[#fdd9de] px-3.5 py-2.5 text-[13.5px] font-medium text-[#9c0d2e]"><FaCircleExclamation className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{children}</span>{onRetry ? <button type="button" onClick={onRetry} className="font-bold underline">Try again</button> : null}</p>
);
