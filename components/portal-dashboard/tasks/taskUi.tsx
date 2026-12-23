"use client";

import type { ReactNode } from "react";
import {
  FaBoxOpen, FaCheck, FaChevronRight, FaCircleCheck, FaFlag, FaHourglassHalf, FaInbox, FaMagnifyingGlass, FaPlay, FaRotateLeft,
} from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import type { TaskStage } from "@/lib/myTasks";

/** Shared by the task list and task detail pages. Colours follow the attendance pages. */
export const STAGE: Record<TaskStage, { label: string; icon: ReactNode; solid: string; chip: string; step: number }> = {
  new: { label: "New", icon: <FaInbox />, solid: "bg-[#6b2fd0] text-white", chip: "bg-[#ece5ff] text-[#5a34cb]", step: 0 },
  received: { label: "Received", icon: <FaBoxOpen />, solid: "bg-[#5c5f82] text-white", chip: "bg-[#e6e4ef] text-[#3b3f6b]", step: 1 },
  "in-progress": { label: "In progress", icon: <FaPlay />, solid: "bg-[#0b70e0] text-white", chip: "bg-[#deecfd] text-[#0b57b0]", step: 2 },
  delay: { label: "Delayed", icon: <FaHourglassHalf />, solid: "bg-[#fb7a0a] text-white", chip: "bg-[#fee0c0] text-[#a84a00]", step: 2 },
  review: { label: "In review", icon: <FaMagnifyingGlass />, solid: "bg-[#fba806] text-white", chip: "bg-[#fdedbd] text-[#855400]", step: 3 },
  approved: { label: "Approved", icon: <FaCircleCheck />, solid: "bg-[#0b9a55] text-white", chip: "bg-[#c9ecd0] text-[#0a7f45]", step: 4 },
  rejected: { label: "Sent back", icon: <FaRotateLeft />, solid: "bg-[#f3184a] text-white", chip: "bg-[#fdd9de] text-[#b80f36]", step: 1 },
};
export const STAGES = Object.keys(STAGE) as TaskStage[];
const STEPS = ["New", "Received", "Working", "Submitted", "Approved"];

export const PRIORITY: Record<string, { label: string; cls: string }> = {
  high: { label: "High", cls: "text-[#d3123f]" },
  medium: { label: "Medium", cls: "text-[#c25700]" },
  low: { label: "Low", cls: "text-[#0b57b0]" },
};

export const DUE_TONE = { late: "text-[#b80f36]", soon: "text-[#a84a00]", calm: "text-[#4a4d78]", done: "text-[#0a7f45]" };
export const ghostBtn = "inline-flex h-10 items-center justify-center gap-2.5 rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-3.5 text-[14px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] disabled:opacity-60";
export const headIcon = "max-sm:h-8 max-sm:w-8 max-sm:text-[15px]";

export function StageChip({ stage }: { stage: TaskStage }) {
  const s = STAGE[stage];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[12.5px] font-semibold ${s.chip}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{s.label}</span>;
}

export function PriorityFlag({ priority }: { priority: string }) {
  const p = PRIORITY[priority] ?? PRIORITY.medium;
  return <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12.5px] font-semibold ${p.cls}`}><FaFlag className="text-[11px]" aria-hidden />{p.label}<span className="sr-only"> priority</span></span>;
}

/** Five-part bar: how far a task has moved from New to Approved. */
export function TrackBar({ stage }: { stage: TaskStage }) {
  const s = STAGE[stage];
  return (
    <div className="grid grid-cols-5 gap-1" role="img" aria-label={`Step ${s.step + 1} of 5: ${s.label}`}>
      {STEPS.map((name, i) => <span key={name} className={`h-1.5 rounded-full ${i <= s.step ? s.solid : "bg-[#e6e1ef]"}`} />)}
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
            {i ? <span className={`absolute right-1/2 top-[15px] h-[3px] w-full sm:top-[18px] ${i <= step ? "bg-[#0b9a55]" : "bg-[#ddd3e2]"}`} aria-hidden /> : null}
            <span className={`relative z-[1] flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#fbf4ee] text-[12px] sm:h-10 sm:w-10 sm:text-[14px] ${done ? "bg-[#0b9a55] text-white" : i === step ? solid : "bg-[#e6e1ef] text-[#5c5f82]"}`} aria-hidden>
              {done ? <FaCheck /> : i === step ? icon : i + 1}
            </span>
            <span className={`mt-1 w-full truncate text-[11px] leading-4 sm:text-[13px] ${i === step ? "font-bold" : "text-[#4a4d78]"}`}>{name}</span>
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
      className="group flex w-full items-center gap-3 rounded-xl border border-[#e9e0e6] bg-white/60 p-2 text-left transition hover:border-[#cdbff5] hover:bg-white active:scale-[0.99]">
      <UserAvatar name={name} image={image} className="h-10 w-10 rounded-full text-[17px]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold leading-5 group-hover:text-[#5a34cb]">{name}</span>
        {note ? <span className="line-clamp-2 text-[12.5px] leading-[17px] text-[#4a4d78]">{note}</span> : null}
      </span>
      {badge}
      <FaChevronRight className="shrink-0 text-[11px] text-[#8a86a8] group-hover:text-[#5a34cb]" aria-hidden />
    </button>
  );
}
