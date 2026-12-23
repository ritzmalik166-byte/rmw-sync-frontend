"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FaChevronRight, FaSliders } from "react-icons/fa6";
import { AREA, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { BTN, LeaveSheet, plural, STATUS_STYLE } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox, Spinner } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import type { LeaveStatus } from "@/services/employeeLeaveManagement";

/** One request in a list, whichever kind it is. `mine` means the signed-in person has to answer it. */
export type RequestItem = {
  id: number; name: string; image?: string | null; status: LeaveStatus; statusLabel?: string; mine: boolean;
  what: string; note: string; remark?: string | null; from: string; to: string; kind: string; search: string;
};
export type RequestFilter = { id: string; label: string; has: (r: RequestItem) => boolean };

const PAGE = 20;
export const BY_STATUS: RequestFilter[] = [
  { id: "pending", label: "Pending", has: (r) => r.status === "pending" }, { id: "approved", label: "Approved", has: (r) => r.status === "approved" },
  { id: "rejected", label: "Rejected", has: (r) => r.status === "rejected" }, { id: "all", label: "All", has: () => true },
];

/** A titled list of requests with status filters, search, type and date. Three of these sit side by side on desktop. */
export function RequestPanel({ icon, title, items, loading, error, onRetry, onOpen, filters = BY_STATUS, start, kindLabel, className = "" }: {
  icon: ReactNode; title: string; items: RequestItem[]; loading: boolean; error: string | null; onRetry: () => void; onOpen: (id: number) => void;
  filters?: RequestFilter[]; start?: string; kindLabel: string; className?: string;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [more, setMore] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const view = filters.find((f) => f.id === (picked ?? start)) ?? filters[0];
  const kinds = useMemo(() => [...new Set(items.map((r) => r.kind))].sort(), [items]);
  const q = query.trim().toLowerCase();
  const found = items.filter((r) => view.has(r) && (!kind || r.kind === kind) && (!from || r.to >= from) && (!to || r.from <= to) && (!q || r.search.toLowerCase().includes(q)));
  const extra = [kind, from, to].filter(Boolean).length;
  const waiting = items.filter((r) => r.mine).length;
  const first = loading && !items.length;
  const reset = () => { setQuery(""); setKind(""); setFrom(""); setTo(""); setLimit(PAGE); };

  return (
    <section aria-label={title} className={`hrms-card @container flex min-w-0 flex-col p-3.5 sm:p-4 ${className}`}>
      <header className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e2d8fb] text-[17px] text-[#5a34cb]" aria-hidden>{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16.5px] font-bold leading-6 tracking-[-0.02em]">{title}</h2>
          <p className="truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{first ? "Loading…" : waiting ? `${waiting} waiting for you` : plural(items.length, "request")}</p>
        </div>
        {q || extra ? <button type="button" className={`${BTN.plain} h-9! px-3!`} onClick={reset}>Clear</button> : null}
      </header>

      <div role="group" aria-label={`${title}: show`} className={`mt-3 grid gap-1 rounded-xl bg-[#ece5f5] p-1 ${filters.length > 4 ? "grid-cols-3 @min-[520px]:grid-cols-6" : "grid-cols-4"}`}>
        {filters.map((f) => (
          <button key={f.id} type="button" aria-pressed={view.id === f.id} onClick={() => { setPicked(f.id); setLimit(PAGE); }}
            className={`min-w-0 rounded-lg px-0 py-1.5 text-center transition ${view.id === f.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
            <span className="block text-[15px] font-bold leading-[18px] tabular-nums">{first ? "–" : items.filter(f.has).length}</span>
            <span className="block truncate text-[12px] font-semibold leading-4">{f.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-2.5 grid grid-cols-[minmax(0,1fr)_44px] gap-2">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search" />
        <button type="button" aria-expanded={more} aria-label={`${title}: more filters`} onClick={() => setMore((v) => !v)}
          className={`relative flex h-11 items-center justify-center rounded-xl border transition ${more ? "border-[#5a34cb] bg-[#5a34cb] text-white" : "border-[#ddd3e8] bg-white text-[#5a34cb]"}`}>
          <FaSliders aria-hidden />{extra ? <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d8123f] px-1 text-[11px] font-bold text-white">{extra}</span> : null}
        </button>
        {more ? (
          <div className="col-span-2 grid grid-cols-2 gap-x-2 gap-y-3 pb-1 @min-[520px]:grid-cols-3">
            <label className="min-w-0 @max-[520px]:col-span-2"><span className="sr-only">{kindLabel}</span>
              <select className={FIELD} value={kind} onChange={(e) => { setKind(e.target.value); setLimit(PAGE); }}><option value="">{kindLabel}</option>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
            </label>
            {([["From", from, setFrom], ["Until", to, setTo]] as const).map(([name, value, set]) => (
              <label key={name} className="relative min-w-0"><span className="pointer-events-none absolute -top-2 left-2.5 z-[1] rounded bg-white px-1 text-[11px] font-semibold leading-4 text-[#4a4d78]">{name}</span>
                <input type="date" className={`${FIELD} px-2!`} value={value} onChange={(e) => { set(e.target.value); setLimit(PAGE); }} />
              </label>
            ))}
          </div>
        ) : null}
      </div>

      {error ? <div className="mt-3 space-y-2"><ErrorNote>{error}</ErrorNote><button type="button" className={`${BTN.plain} w-full`} onClick={onRetry}>Try again</button></div> : null}

      {/* phones scroll the page; on desktop each list scrolls by itself so the three stay level */}
      <div className="mt-2 min-h-0 flex-1 lg:-mr-2 lg:max-h-[600px] lg:overflow-y-auto lg:pr-2 lg:[scrollbar-color:#cdbff5_transparent] lg:[scrollbar-width:thin]">
        {first ? <div className="space-y-2 pt-1" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-[#efe8f3]" />)}</div>
          : found.length ? (
            <ul className="divide-y divide-[#ece4f0]">
              {found.slice(0, limit).map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => onOpen(r.id)} className="flex w-full min-w-0 items-start gap-3 rounded-xl px-1.5 py-3 text-left transition hover:bg-[#f4effc] focus-visible:outline-2 focus-visible:outline-[#5a34cb]">
                    <UserAvatar name={r.name} image={r.image ?? null} className="h-10 w-10 shrink-0 rounded-xl text-[16px]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold leading-5">{r.name}</span>
                        <span className={`inline-flex h-[22px] shrink-0 items-center rounded-md px-1.5 text-[11.5px] font-semibold ${STATUS_STYLE[r.status].pill}`}>{r.statusLabel ?? STATUS_STYLE[r.status].label}</span>
                      </span>
                      <span className="mt-0.5 block text-[13px] font-medium leading-[18px] text-[#23265a]">{r.what}</span>
                      <span className="block truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{r.note}</span>
                      {r.remark ? <span className="block truncate text-[12.5px] leading-[18px] text-[#4a4d78]">“{r.remark}”</span> : null}
                      {r.mine ? <span className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-bold leading-5 text-[#5a34cb]">Review <FaChevronRight className="text-[10px]" aria-hidden /></span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : error ? null : (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
              <img src="/portal/employee/art-clipboard.svg" alt="" className="h-[76px] w-auto" />
              <p className="mt-2 text-[14px] font-semibold">{q || extra ? "No requests match" : `Nothing under “${view.label}”`}</p>
            </div>
          )}
        {found.length > limit ? <button type="button" className={`${BTN.plain} mt-2 w-full`} onClick={() => setLimit((n) => n + PAGE)}>Show more ({found.length - limit})</button> : null}
      </div>
    </section>
  );
}

export type Choice<A extends string> = { id: A; label: string; icon: ReactNode; tone: string };

/** Everything about one request, with the decision form when there is something to decide. */
export function RequestSheet<A extends string>({ icon, title, subtitle, status, sent, facts, text, children, decide, onClose }: {
  icon: ReactNode; title: string; subtitle: string; status: ReactNode; sent: string; facts: [string, ReactNode][]; text: [string, string | null | undefined][]; children?: ReactNode; onClose: () => void;
  decide?: { legend: string; note?: ReactNode; choices: Choice<A>[]; mustSay: (a: A) => boolean; extra?: (a: A | null) => ReactNode; save: (a: A, remark: string) => Promise<void> } | null;
}) {
  const [action, setAction] = useState<A | null>(null);
  const [remark, setRemark] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mustSay = Boolean(decide && action && decide.mustSay(action));

  async function save() {
    if (!decide || !action) return;
    if (mustSay && !remark.trim()) return setError("Please add a remark.");
    setBusy(true);
    setError(null);
    try {
      await decide.save(action, remark.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your decision.");
      setBusy(false);
    }
  }

  return (
    <LeaveSheet icon={icon} title={title} subtitle={subtitle} busy={busy} onClose={onClose}
      footer={decide ? <><button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Cancel</button><button type="button" className={action === "rejected" ? BTN.danger : BTN.primary} disabled={busy || !action} onClick={() => void save()}>{busy ? <Spinner /> : null}{decide.choices.find((c) => c.id === action)?.label ?? "Save decision"}</button></> : undefined}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">{status}<span className="text-[13px] text-[#4a4d78]">Sent {sent}</span></div>
        <dl className="grid grid-cols-2 gap-2.5">
          {facts.map(([k, v]) => <div key={k} className="min-w-0 rounded-xl bg-[#f1ecff] px-3 py-2"><dt className="text-[12.5px] text-[#4a4d78]">{k}</dt><dd className="break-words text-[14.5px] font-bold leading-5">{v}</dd></div>)}
        </dl>
        {text.map(([k, v]) => (v?.trim() ? <div key={k}><h3 className="text-[13px] font-semibold text-[#4a4d78]">{k}</h3><p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-[21px]">{v}</p></div> : null))}
        {children}
        {decide ? (
          <div className="space-y-3 border-t border-[#e9e0ee] pt-4">
            {decide.note ? <p className="rounded-xl bg-[#ffe6c4] px-3 py-2.5 text-[13.5px] leading-5 text-[#7a3a06]">{decide.note}</p> : null}
            <fieldset disabled={busy}>
              <legend className={LABEL}>{decide.legend}</legend>
              <div className={`grid grid-cols-2 gap-2 ${decide.choices.length === 3 ? "sm:grid-cols-3 max-sm:*:last:col-span-2" : ""}`}>
                {decide.choices.map((c) => (
                  <label key={c.id} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-[13.5px] font-semibold leading-[18px] transition has-focus-visible:ring-2 has-focus-visible:ring-[#6b42e0]/40 ${action === c.id ? "border-[#6b42e0] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white hover:border-[#5a34cb]/50"}`}>
                    <input type="radio" name="request-decision" className="sr-only" checked={action === c.id} onChange={() => { setAction(c.id); setError(null); }} />
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] text-white ${c.tone}`} aria-hidden>{c.icon}</span>{c.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {decide.extra?.(action)}
            <label className="block"><span className={LABEL}>Remark{mustSay ? <span className="text-[#d8123f]"> *</span> : <span className="font-normal text-[#4a4d78]"> (optional)</span>}</span>
              <textarea className={AREA} rows={3} maxLength={1000} value={remark} disabled={busy} onChange={(e) => setRemark(e.target.value)} placeholder="The employee can read this" /></label>
            {error ? <ErrorNote>{error}</ErrorNote> : null}
          </div>
        ) : null}
      </div>
    </LeaveSheet>
  );
}
