"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FaBell, FaXmark } from "react-icons/fa6";
import { fmtLeft, meetingPath, startOf, useMeetings, useNow } from "@/lib/meetings";

const STEPS = [1, 5, 10];
const KEY = "meeting-alerts-closed";
const readClosed = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; } };

/** On every page of the portal: an alert 10, 5 and 1 minute before a meeting. Each one can be closed; the next one comes back. */
export default function MeetingAlerts({ orgId }: { orgId: string }) {
  const { data, drift } = useMeetings(orgId);
  const now = useNow(drift);
  const [closed, setClosed] = useState<string[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
  useEffect(() => setClosed(readClosed()), []);
  const due = useMemo(() => (data?.meetings ?? []).flatMap((m) => {
    const left = startOf(m) - now;
    if ((m.status !== "scheduled" && m.status !== "live") || left <= 0) return [];
    const step = STEPS.find((s) => left <= s * 60_000);
    return step ? [{ m, left, step, key: `${m.id}:${startOf(m)}:${step}` }] : [];
  }).filter((x) => !closed.includes(x.key)), [data, now, closed]);
  if (!due.length) return null;
  const close = (key: string) => { const next = [...closed, key].slice(-50); setClosed(next); sessionStorage.setItem(KEY, JSON.stringify(next)); };
  return (
    <div role="alert" className="fixed right-3 top-3 z-[100001] flex w-[min(360px,calc(100vw-1.5rem))] flex-col gap-2.5 [font-family:var(--font-inter),system-ui,sans-serif]">
      {due.slice(0, 3).map(({ m, left, key }) => (
        <div key={key} className="hrms-popup success-banner-enter flex items-start gap-3 p-3.5 text-hr-ink">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-late-soft text-[15px] text-hr-late-ink" aria-hidden><FaBell /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold leading-5">Meeting in <span aria-live="off" className="tabular-nums">{fmtLeft(left)}</span></p>
            <p className="truncate text-[12.5px] leading-5 text-hr-muted">{m.title}</p>
            <Link href={meetingPath(orgId, m.code)} onClick={() => close(key)} className="mt-2 inline-flex h-9 items-center rounded-xl bg-hr-primary px-4 text-[12.5px] font-semibold text-white hover:bg-hr-primary-dark">Join now</Link>
          </div>
          <button type="button" onClick={() => close(key)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-hr-muted hover:bg-hr-fill"><FaXmark aria-hidden /></button>
        </div>
      ))}
    </div>
  );
}
