"use client";

import type { ReactNode } from "react";
import {
  FaBoxOpen, FaCheck, FaChevronRight, FaCircleCheck, FaFlag, FaHourglassHalf, FaInbox, FaMagnifyingGlass, FaPlay, FaRotateLeft,
} from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { buttonCls } from "@/components/portal-dashboard/kit";
import type { TaskStage } from "@/lib/myTasks";

/** Shared by the task list and task detail pages. Colours follow the attendance pages. */
export const STAGE: Record<TaskStage, { label: string; icon: ReactNode; solid: string; chip: string; step: number }> = {
  new: { label: "New", icon: <FaInbox />, solid: "bg-hr-leave text-white", chip: "bg-hr-half-soft text-hr-primary", step: 0 },
  received: { label: "Received", icon: <FaBoxOpen />, solid: "bg-hr-muted text-white", chip: "bg-hr-fill text-hr-text", step: 1 },
  "in-progress": { label: "In progress", icon: <FaPlay />, solid: "bg-hr-primary text-white", chip: "bg-hr-half-soft text-hr-primary", step: 2 },
  delay: { label: "Delayed", icon: <FaHourglassHalf />, solid: "bg-hr-late text-white", chip: "bg-hr-late-soft text-hr-late-ink", step: 2 },
  review: { label: "In review", icon: <FaMagnifyingGlass />, solid: "bg-hr-late text-white", chip: "bg-hr-late-soft text-hr-late-ink", step: 3 },
  approved: { label: "Approved", icon: <FaCircleCheck />, solid: "bg-hr-success text-white", chip: "bg-hr-success-soft text-hr-success-ink", step: 4 },
  rejected: { label: "Sent back", icon: <FaRotateLeft />, solid: "bg-hr-absent text-white", chip: "bg-hr-absent-soft text-hr-absent-ink", step: 1 },
};
export const STAGES = Object.keys(STAGE) as TaskStage[];
const STEPS = ["New", "Received", "Working", "Submitted", "Approved"];

export const PRIORITY: Record<string, { label: string; cls: string }> = {
  high: { label: "High", cls: "text-hr-absent-ink" },
  medium: { label: "Medium", cls: "text-hr-late-ink" },
  low: { label: "Low", cls: "text-hr-primary" },
};

export const DUE_TONE = { late: "text-hr-absent-ink", soon: "text-hr-late-ink", calm: "text-hr-muted", done: "text-hr-success-ink" };
export const ghostBtn = buttonCls("secondary");
export const headIcon = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";

export function StageChip({ stage }: { stage: TaskStage }) {
  const s = STAGE[stage];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11.5px] font-semibold ${s.chip}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{s.label}</span>;
}

export function PriorityFlag({ priority }: { priority: string }) {
  const p = PRIORITY[priority] ?? PRIORITY.medium;
  return <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] font-semibold ${p.cls}`}><FaFlag className="text-[11px]" aria-hidden />{p.label}<span className="sr-only"> priority</span></span>;
}

/** Five-part bar: how far a task has moved from New to Approved. */
export function TrackBar({ stage }: { stage: TaskStage }) {
  const s = STAGE[stage];
  return (
    <div className="grid grid-cols-5 gap-1" role="img" aria-label={`Step ${s.step + 1} of 5: ${s.label}`}>
      {STEPS.map((name, i) => <span key={name} className={`h-1.5 rounded-full ${i <= s.step ? s.solid : "bg-hr-fill"}`} />)}
    </div>
  );
}

/** The same five steps with names, for the task page. */
export function TrackSteps({ stage }: { stage: TaskStage }) {
  const { step, solid, icon } = STAGE[stage];
  return (
    <ol className="grid grid-cols-5" aria-label="Task progress">
      {STEPS.map((name, i) => {
        const done = i < step || stage === "approved";
        return (
          <li key={name} className="relative flex min-w-0 flex-col items-center text-center" aria-current={i === step ? "step" : undefined}>
            {i ? <span className={`absolute right-1/2 top-[15px] h-[3px] w-full sm:top-[18px] ${i <= step ? "bg-hr-success" : "bg-hr-line"}`} aria-hidden /> : null}
            <span className={`relative z-[1] flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-hr-late/25 text-[11.5px] sm:h-9 sm:w-9 sm:text-[13px] ${done ? "bg-hr-success text-white" : i === step ? solid : "bg-hr-fill text-hr-muted"}`} aria-hidden>
              {done ? <FaCheck /> : i === step ? icon : i + 1}
            </span>
            <span className={`mt-1 w-full truncate text-[11px] leading-4 sm:text-[12px] ${i === step ? "font-semibold" : "text-hr-muted"}`}>{name}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** A tappable person row; opens the profile popup. */
export function PersonRow({ name, image, note, badge, onClick }: {
  name: string; image?: string | null; note?: ReactNode; badge?: ReactNode; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog" title={`View ${name}’s profile`}
      className="group flex w-full items-center gap-3 rounded-xl border border-hr-line bg-white p-2 text-left transition hover:border-hr-line hover:bg-white active:scale-[0.99]">
      <UserAvatar name={name} image={image} className="h-9 w-9 rounded-full text-[15px]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold leading-5 group-hover:text-hr-primary">{name}</span>
        {note ? <span className="line-clamp-2 text-[11.5px] leading-[17px] text-hr-muted">{note}</span> : null}
      </span>
      {badge}
      <FaChevronRight className="shrink-0 text-[11px] text-hr-muted group-hover:text-hr-primary" aria-hidden />
    </button>
  );
}
