"use client";

import Link from "next/link";
import { Users, Video } from "lucide-react";
import { IconTile, buttonCls } from "@/components/portal-dashboard/kit";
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
    <section aria-label="Next meeting" className={`hrms-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 text-hr-ink ${soon ? "!border-hr-late" : ""} ${className}`}>
      <IconTile icon={Video} tone={soon ? "amber" : "blue"} size="lg" />
      <div className="min-w-0 flex-1 basis-[180px]">
        <p className="text-[12px] text-hr-muted">{m.status === "live" ? "Meeting is running" : "Next meeting"}</p>
        <h2 className="truncate text-[15px] font-semibold leading-5">{m.title}</h2>
        <p className="flex flex-wrap items-center gap-x-3 text-[12px] leading-5 text-hr-muted"><span>{fmtWhen(m.starts_at)}</span><span>Host: {m.is_owner ? "you" : m.owner_name}</span><span className="inline-flex items-center gap-1.5"><Users size={13} aria-hidden /> {m.member_count}</span></p>
      </div>
      <div className="flex items-center gap-4 max-sm:w-full max-sm:justify-between">
        <div className="text-left sm:text-right" role="timer">
          <p className="text-[11px] leading-4 text-hr-muted">{left > 0 ? "Starts in" : "Started"}</p>
          <p className="text-[20px] font-semibold leading-6">{left <= 0 ? fmtLeft(-left) : days >= 2 ? `${days} days` : fmtLeft(left)}</p>
        </div>
        <Link href={meetingPath(orgId, m.code)} aria-disabled={!open} tabIndex={open ? undefined : -1} onClick={(e) => { if (!open) e.preventDefault(); }}
          title={open ? undefined : `You can join from ${data.early_min} minutes before the start`}
          className={buttonCls(open ? "primary" : "secondary", open ? "" : "cursor-not-allowed opacity-60")}>Join</Link>
      </div>
    </section>
  );
}
