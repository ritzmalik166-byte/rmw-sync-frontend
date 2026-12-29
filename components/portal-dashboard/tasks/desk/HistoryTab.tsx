"use client";

import { useEffect, useState } from "react";
import { FaClockRotateLeft } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { localDate } from "@/lib/myTasks";
import { type DeskPerson, type TaskEvent, deskRequest, rangeText, ymd } from "@/lib/taskDesk";
import { Bars, Blank, EVENT, Problem, RangePicker, field, pickRange } from "./deskUi";

type Page = { items: TaskEvent[]; more: boolean };

/** Every step of every task, day by day. */
export default function HistoryTab({ orgId, department, people, version, onOpen }: { orgId: string; department: number | null; people: DeskPerson[]; version: number; onOpen: (id: number) => void }) {
  const [range, setRange] = useState(() => pickRange("week"));
  const [person, setPerson] = useState("");
  const [event, setEvent] = useState("");
  const chosen = people.some((p) => String(p.user_id) === person) ? person : ""; // the department filter may have removed them
  const query = { from: range.from, to: range.to, ...(chosen ? { employee_id: chosen } : {}), ...(event ? { event } : {}), ...(department ? { department_id: department } : {}) };
  return (
    <HomeCard icon={<FaClockRotateLeft />} iconClassName="bg-hr-half-soft text-hr-primary" title="History" subtitle={rangeText(range)}>
      <RangePicker value={range} onChange={setRange} />
      <div className="mt-2.5 grid max-w-[640px] grid-cols-2 gap-2.5">
        <select aria-label="Employee" value={chosen} onChange={(e) => setPerson(e.target.value)} className={field}><option value="">Everyone</option>{people.map((p) => <option key={p.user_id} value={p.user_id}>{p.user_name}</option>)}</select>
        <select aria-label="Activity" value={event} onChange={(e) => setEvent(e.target.value)} className={field}><option value="">All activity</option>{Object.entries(EVENT).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}</select>
      </div>
      <Days key={JSON.stringify([orgId, query])} orgId={orgId} query={query} version={version} onOpen={onOpen} />
    </HomeCard>
  );
}

function Days({ orgId, query, version, onOpen }: { orgId: string; query: Record<string, string | number>; version: number; onOpen: (id: number) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const key = JSON.stringify(query);
  useEffect(() => {
    let gone = false;
    deskRequest<Page>(orgId, "/history", { query: JSON.parse(key) }).then((p) => { if (!gone) { setPage(p); setError(null); } }, (e: Error) => { if (!gone) setError(e.message); });
    return () => { gone = true; };
  }, [orgId, key, version, retry]);
  const more = async () => {
    if (!page) return;
    setBusy(true);
    try {
      const next = await deskRequest<Page>(orgId, "/history", { query: { ...query, before: page.items[page.items.length - 1].id } });
      setPage((now) => ({ items: [...(now?.items ?? []), ...next.items.filter((x) => !now?.items.some((y) => y.id === x.id))], more: next.more }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const days = new Map<string, TaskEvent[]>();
  for (const e of page?.items ?? []) { const d = ymd(new Date(e.created_at)); days.set(d, [...(days.get(d) ?? []), e]); }

  return (
    <div className="mt-4 space-y-5">
      {error ? <Problem onRetry={() => setRetry((n) => n + 1)}>{error}</Problem> : null}
      {!page ? error ? null : <Bars /> : page.items.length ? [...days].map(([d, items]) => (
        <section key={d} aria-label={localDate(items[0].created_at, { dateStyle: "full" })}>
          <h3 className="mb-2 flex items-center gap-3 text-[13px] font-semibold">{d === ymd(new Date()) ? "Today" : localDate(items[0].created_at, { weekday: "long", day: "numeric", month: "long" })}<span className="h-px flex-1 bg-hr-line" aria-hidden /></h3>
          <ul className="grid gap-2 lg:grid-cols-2">
            {items.map((e) => {
              const inner = (
                <>
                  <span className="relative shrink-0">
                    <UserAvatar name={e.employee_name} image={e.employee_image} className="h-10 w-10 rounded-full text-[16px]" />
                    <span className={`absolute -bottom-1 -right-1 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-white text-[11px] ${EVENT[e.event].cls}`} aria-hidden>{EVENT[e.event].icon}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-5">{e.task_title}</span>
                    <span className="line-clamp-2 text-[11.5px] leading-[17px] text-hr-muted"><b className="font-semibold text-hr-ink">{EVENT[e.event].label}</b>{e.actor_id === e.employee_id ? ` by ${e.employee_name}` : ` · ${e.employee_name}, by ${e.actor_name ?? "someone"}`}{e.note ? ` · ${e.note}` : ""}</span>
                  </span>
                  <span className="shrink-0 self-start text-[11.5px] leading-5 tabular-nums text-hr-muted">{localDate(e.created_at, { hour: "numeric", minute: "2-digit" })}</span>
                </>
              );
              const cls = "flex h-full w-full items-center gap-3 rounded-xl border border-hr-line bg-white px-3 py-2.5 text-left";
              return <li key={e.id} className="min-w-0">{e.task_exists ? <button type="button" onClick={() => onOpen(e.task_id)} aria-haspopup="dialog" className={`${cls} transition hover:border-hr-primary/50 hover:bg-hr-subtle active:scale-[0.99]`}>{inner}</button> : <div className={cls}>{inner}</div>}</li>;
            })}
          </ul>
        </section>
      )) : <Blank title="Nothing happened in this period">Choose other dates to see earlier work.</Blank>}
      {page?.more ? <button type="button" disabled={busy} onClick={more} className="h-10 w-full rounded-xl bg-hr-half-soft text-[13px] font-semibold text-hr-primary transition hover:bg-hr-half-soft disabled:opacity-60">{busy ? "Loading…" : "Show earlier activity"}</button> : null}
    </div>
  );
}
