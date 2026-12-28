"use client";

import Link from "next/link";
import { FaUsers, FaVideo } from "react-icons/fa6";
import { canEnter, fmtLeft, fmtWhen, meetingPath, nextMeeting, startOf, useMeetings, useNow } from "@/lib/meetings";

/** On the home page of everybody who is invited: the next meeting with a running counter. Nothing when there is none. */
export default function MeetingCounter({ orgId, className = "" }: { orgId: string; className?: string }) {
  const { data, drift } = useMeetings(orgId);
  const now = useNow(drift);
  const m = data ? nextMeeting(data.meetings, now) : null;
  if (!m || !data) return null;
  const left = startOf(m) - now, open = canEnter(m, now, data.early_min), soon = m.status === "live" || left <= 10 * 60_000;
  const days = Math.floor(left / 86_400_000);
  return (
    <section aria-label="Next meeting" className={`relative flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden rounded-[20px] px-4 py-3.5 text-white shadow-[0_10px_24px_rgba(74,47,174,0.28)] sm:px-5 ${soon ? "bg-gradient-to-r from-[#b3261e] via-[#c2410c] to-[#d9560b]" : "bg-gradient-to-r from-[#2a1f6b] via-[#4a2fae] to-[#7145e2]"} ${className}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white/15 text-[17px]" aria-hidden><FaVideo /></span>
      <div className="min-w-0 flex-1 basis-[180px]">
        <p className="text-[11.5px] font-semibold text-white/85">{m.status === "live" ? "Meeting is running" : "Next meeting"}</p>
        <h2 className="truncate text-[15.5px] font-bold leading-6 tracking-[-0.02em]">{m.title}</h2>
        <p className="flex flex-wrap items-center gap-x-3 text-[12px] leading-5 text-white/90"><span>{fmtWhen(m.starts_at)}</span><span>Host: {m.is_owner ? "you" : m.owner_name}</span><span className="inline-flex items-center gap-1.5"><FaUsers aria-hidden /> {m.member_count}</span></p>
      </div>
      <div className="flex items-center gap-4 max-sm:w-full max-sm:justify-between">
        <div className="text-left sm:text-right" role="timer">
          <p className="text-[11px] leading-4 text-white/85">{left > 0 ? "Starts in" : "Started"}</p>
          <p className="text-[21px] font-bold leading-7 tracking-[-0.02em] tabular-nums">{left <= 0 ? fmtLeft(-left) : days >= 2 ? `${days} days` : fmtLeft(left)}</p>
        </div>
        <Link href={meetingPath(orgId, m.code)} aria-disabled={!open} tabIndex={open ? undefined : -1} onClick={(e) => { if (!open) e.preventDefault(); }}
          title={open ? undefined : `You can join from ${data.early_min} minutes before the start`}
          className={`flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-bold transition ${open ? "bg-white text-[#3d2596] hover:bg-[#f1ecff]" : "cursor-not-allowed bg-white/20 text-white/85"}`}>Join</Link>
      </div>
    </section>
  );
}
