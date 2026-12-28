"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FaBuilding, FaCheck, FaCircleCheck, FaClock, FaClockRotateLeft, FaPen, FaPlus, FaRotateLeft, FaTrashCan, FaUserClock, FaUserPlus, FaUserSlash, FaUsers, FaXmark } from "react-icons/fa6";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { SearchBox, count, iconBtn, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtDate } from "@/lib/employeePortal";
import { type Shift, type ShiftChange, type ShiftSetupData, hours, offLabel, shiftApi } from "@/lib/shiftAttendance";
import { AssignForm, type AssignTo, Confirm, type Save, ShiftForm } from "./ShiftForms";
import { HeroArt, Loading, Notice, SELECT, ShiftLimits, WeekStrip, chip } from "./shiftUi";

type View = "shifts" | "departments" | "people" | "changes";
type Popup = { kind: "shift"; shift: Shift | null } | { kind: "assign"; to: AssignTo } | { kind: "delete"; shift: Shift } | { kind: "undo"; change: ShiftChange };
const STEP = 24;

/** Shifts, and who works them, on one page. */
export default function ShiftSetup({ orgId }: { orgId: string }) {
  const wantsNew = useSearchParams().get("new") === "1";
  const [data, setData] = useState<ShiftSetupData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>("shifts");
  const [popup, setPopup] = useState<Popup | null>(wantsNew ? { kind: "shift", shift: null } : null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try { setData(await shiftApi.setup(orgId)); setError(null); } catch (e) { setError(e instanceof Error ? e.message : "Could not load the shifts."); } finally { setBusy(false); }
  }, [orgId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);
  const close = useCallback(() => setPopup(null), []);
  const save: Save = useCallback(async (work, done) => {
    try { setData(await work); setPopup(null); setToast(done); return null; } catch (e) { return e instanceof Error ? e.message : "Something went wrong. Please try again."; }
  }, []);

  if (!data) return error ? <ErrorBlock message={error} onRetry={load} /> : <Loading />;
  const without = data.people.filter((p) => p.shift_id === null);
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");
  const nameOf = (id: number | null) => data.shifts.find((s) => s.id === id)?.shift_name ?? null;

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero keepFacts eyebrow={<><FaClock className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Time &amp; pay</>} title="Shifts" text="Set the working days and hours, then choose who works them. Every other day is a weekly off."
        art={<HeroArt src="/portal/employee/art-calendar-purple.webp" />}
        facts={[{ label: "Shifts", value: data.shifts.length, icon: <FaClock /> }, { label: "On a shift", value: data.people.length - without.length, icon: <FaUserClock /> }, { label: "No shift", value: without.length, icon: <FaUserSlash /> }]}
        actions={<><HeroButton icon={<FaPlus />} onClick={() => setPopup({ kind: "shift", shift: null })}>New shift</HeroButton><HeroRefresh busy={busy} onClick={load} /></>} />

      {error ? <ErrorBlock message={`Could not refresh: ${error}`} onRetry={load} /> : null}
      {without.length && data.shifts.length ? (
        <Notice action={<button type="button" className={`${plainBtn} max-sm:w-full`} onClick={() => setPopup({ kind: "assign", to: { target: "employee", ids: without.map((p) => p.user_id) } })}><FaUserPlus aria-hidden /> Set shift</button>}>
          <b className="font-semibold">{count(without.length, "person has", "people have")} no shift:</b> {without.slice(0, 5).map((p) => p.user_name).join(", ")}{without.length > 5 ? ` and ${without.length - 5} more` : ""}. They are calculated with the company&apos;s standard hours, {hours(data.company_default)}, off {offLabel(data.company_default.working_days)}.
        </Notice>
      ) : null}

      <HistoryViewSwitch<View> value={view} onChange={setView} options={[
        { id: "shifts", label: "Shifts", icon: <FaClock /> }, { id: "departments", label: "Depts", icon: <FaBuilding /> }, { id: "people", label: "People", icon: <FaUsers /> }, { id: "changes", label: "Changes", icon: <FaClockRotateLeft /> },
      ]} />

      <section className={show("shifts")} aria-label="Shifts">
        {data.shifts.length ? (
          <ul className="grid gap-[14px] md:grid-cols-2 xl:grid-cols-3">
            {data.shifts.map((s) => {
              const units = data.departments.filter((d) => d.shift_id === s.id).map((d) => d.department_name);
              return (
                <li key={s.id} className="hrms-card flex min-w-0 flex-col gap-3 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[16px] text-[#5a34cb]" aria-hidden><FaClock /></span>
                    <div className="min-w-0 flex-1"><h2 className="text-[14.5px] font-bold leading-6 tracking-[-0.02em] [overflow-wrap:anywhere]">{s.shift_name}</h2><p className="text-[13px] leading-5 text-[#23265a] tabular-nums">{hours(s)}</p></div>
                    <div className="-mr-2 -mt-1 flex">
                      <button type="button" className={iconBtn} onClick={() => setPopup({ kind: "shift", shift: s })} aria-label={`Edit ${s.shift_name}`} title="Edit"><FaPen aria-hidden /></button>
                      <button type="button" className={`${iconBtn} hover:bg-[#fdd9de]! hover:text-[#b80f36]!`} onClick={() => setPopup({ kind: "delete", shift: s })} aria-label={`Delete ${s.shift_name}`} title="Delete"><FaTrashCan aria-hidden /></button>
                    </div>
                  </div>
                  <WeekStrip days={s.working_days} />
                  <ShiftLimits shift={s} />
                  <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                    <p className="min-w-0 text-[12px] leading-[18px]"><b className="font-semibold">{count(s.people, "person", "people")}</b><span className="block truncate text-[#4a4d78]">{units.length ? units.join(", ") : "No department"}</span></p>
                    <button type="button" className={`${plainBtn} h-9! shrink-0`} onClick={() => setPopup({ kind: "assign", to: { target: "employee", ids: [], shift_id: s.id } })}><FaUserPlus aria-hidden /> Add people</button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <div className="hrms-card p-4"><HomeEmpty>No shifts yet. Add the first one, then choose who works it.</HomeEmpty></div>}
      </section>

      <div className="grid items-start gap-[14px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className={show("people")}><People data={data} nameOf={nameOf} onAssign={(ids) => setPopup({ kind: "assign", to: { target: "employee", ids } })} /></div>
        <div className="space-y-[14px] lg:-order-none">
          <HomeCard className={show("departments")} icon={<FaBuilding />} iconClassName="bg-[#deecfd] text-[#0b62c8]" title="Department shifts" subtitle="Everyone in it follows this, unless they have their own">
            {data.departments.length ? (
              <ul className="space-y-2">
                {data.departments.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/70 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-5">{d.department_name} <span className="font-normal text-[#4a4d78]">· {count(d.people, "person", "people")}</span></p>
                      <p className={`text-[12px] leading-[18px] ${d.shift_id ? "text-[#23265a]" : "font-semibold text-[#a84a00]"}`}>{nameOf(d.shift_id) ?? "No shift"}{d.since ? <span className="text-[#4a4d78]"> since {fmtDate(d.since, { day: "numeric", month: "short" })}</span> : null}</p>
                      {d.next ? <p className="text-[11.5px] leading-[18px] text-[#5a34cb]">{nameOf(d.next.shift_id)} from {fmtDate(d.next.from)}</p> : null}
                    </div>
                    <button type="button" className={`${plainBtn} h-9! shrink-0`} disabled={!data.shifts.length} aria-label={`${d.shift_id ? "Change" : "Set"} shift of ${d.department_name}`} onClick={() => setPopup({ kind: "assign", to: { target: "department", ids: [d.id], shift_id: d.shift_id ?? undefined } })}>{d.shift_id ? "Change" : "Set"}</button>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No departments yet. Create them under Teams &amp; departments.</HomeEmpty>}
          </HomeCard>
          <HomeCard className={show("changes")} icon={<FaClockRotateLeft />} iconClassName="bg-[#ffe6c4] text-[#94480a]" title="Shift changes" subtitle="Who was put on which shift, and from when">
            {data.history.length ? (
              <ul className="max-h-[420px] space-y-1 overflow-y-auto [scrollbar-width:thin]">
                {data.history.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 border-b border-[#f0e8f0] py-2 last:border-0">
                    <div className="min-w-0 flex-1 text-[12.5px] leading-5"><b className="font-semibold">{h.target_name}</b> <span aria-hidden>→</span> {h.shift_name ?? "Department shift"}<span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">From {fmtDate(h.effective_from)}{h.assigned_by ? ` · by ${h.assigned_by}` : ""}</span></div>
                    <button type="button" className={iconBtn} onClick={() => setPopup({ kind: "undo", change: h })} aria-label={`Undo change for ${h.target_name}`} title="Undo"><FaRotateLeft aria-hidden /></button>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No changes yet.</HomeEmpty>}
          </HomeCard>
        </div>
      </div>

      {popup?.kind === "shift" ? <ShiftForm orgId={orgId} shift={popup.shift} save={save} onClose={close} /> : null}
      {popup?.kind === "assign" ? <AssignForm orgId={orgId} data={data} to={popup.to} save={save} onClose={close} /> : null}
      {popup?.kind === "delete" ? <Confirm title={`Delete “${popup.shift.shift_name}”?`} text="It can only be deleted when nobody works it any more. Past days calculated with it keep their result." action="Delete shift" done="Shift deleted" work={() => shiftApi.remove(orgId, popup.shift.id)} save={save} onClose={close} /> : null}
      {popup?.kind === "undo" ? <Confirm title="Undo this change?" text={`${popup.change.target_name} goes back to the shift that applied before ${fmtDate(popup.change.effective_from)}. Days since then are calculated again.`} action="Undo change" done="Change undone" work={() => shiftApi.undo(orgId, popup.change.id)} save={save} onClose={close} /> : null}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[100001] flex justify-center px-4 lg:bottom-28" role="status" aria-live="polite">
        {toast ? <div className="success-banner-enter pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-[#221a59] py-2 pl-4 pr-2 text-[13px] font-medium leading-5 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)]"><FaCircleCheck className="shrink-0 text-[#6fe0a3]" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]">{toast}</span><button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"><FaXmark aria-hidden /></button></div> : null}
      </div>
    </div>
  );
}

/** Everyone with the shift they work today. Tick people to give them a shift of their own. */
function People({ data, nameOf, onAssign }: { data: ShiftSetupData; nameOf: (id: number | null) => string | null; onAssign: (ids: number[]) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [picked, setPicked] = useState<number[]>([]);
  const [limit, setLimit] = useState(STEP);
  const q = query.trim().toLowerCase();
  const list = data.people.filter((p) =>
    (filter === "all" || (filter === "own" ? p.source === "employee" : filter === "none" ? p.shift_id === null : filter === `s${p.shift_id}` || filter === `d${p.department_id}`))
    && (!q || `${p.user_name} ${p.emp_code ?? ""} ${p.department_name ?? ""}`.toLowerCase().includes(q)));
  const chosen = picked.filter((id) => data.people.some((p) => p.user_id === id));
  const allOn = list.length > 0 && list.every((p) => chosen.includes(p.user_id));
  const toggle = (id: number) => setPicked(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
  return (
    <HomeCard icon={<FaUsers />} iconClassName="bg-[#e4d2fb] text-[#5a34cb]" title="Employees" subtitle="Give someone a shift that differs from their department">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,200px)] lg:max-xl:grid-cols-1">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(STEP); }} label="Name, code or department" />
        <select aria-label="Filter employees" value={filter} onChange={(e) => { setFilter(e.target.value); setLimit(STEP); }} className={SELECT}>
          <option value="all">Everyone</option><option value="own">With their own shift</option><option value="none">Without a shift</option>
          <optgroup label="Shift">{data.shifts.map((s) => <option key={s.id} value={`s${s.id}`}>{s.shift_name}</option>)}</optgroup>
          <optgroup label="Department">{data.departments.map((d) => <option key={d.id} value={`d${d.id}`}>{d.department_name}</option>)}</optgroup>
        </select>
      </div>
      <div className="my-2.5 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" disabled={!list.length} onClick={() => setPicked(allOn ? chosen.filter((id) => !list.some((p) => p.user_id === id)) : [...new Set([...chosen, ...list.map((p) => p.user_id)])])} className="h-9 text-[12.5px] font-semibold text-[#5a34cb] hover:underline disabled:opacity-50">{allOn ? "Clear these" : `Select all ${list.length}`}</button>
        {chosen.length ? <><span className="text-[12.5px] text-[#4a4d78]">{chosen.length} selected</span><button type="button" className={`${primaryBtn} ml-auto max-sm:w-full`} disabled={!data.shifts.length} onClick={() => onAssign(chosen)}><FaClock aria-hidden /> Set shift</button></> : null}
      </div>
      {list.length ? (
        <ul className="grid gap-2 xl:grid-cols-2">
          {list.slice(0, limit).map((p) => {
            const on = chosen.includes(p.user_id);
            return (
              <li key={p.user_id} className="min-w-0">
                <button type="button" aria-pressed={on} onClick={() => toggle(p.user_id)} className={`flex h-full w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition ${on ? "border-[#5a34cb] bg-[#f1ecff]" : "border-[#ebe2ee] bg-white/70 hover:border-[#5a34cb]/50"}`}>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-[10px] ${on ? "border-[#5a34cb] bg-[#5a34cb] text-white" : "border-[#c9c0d8] bg-white text-transparent"}`} aria-hidden><FaCheck /></span>
                  <UserAvatar view={false} name={p.user_name} image={p.user_image} className="h-8 w-8 rounded-full text-[13.5px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-5">{p.user_name}<span className="font-normal text-[#4a4d78]"> · {p.department_name ?? "No department"}</span></span>
                    <span className="block truncate text-[11.5px] leading-[18px] text-[#4a4d78]">{nameOf(p.shift_id) ?? "Company standard hours"}</span>
                    {p.next ? <span className="block truncate text-[11.5px] leading-4 text-[#5a34cb]">{nameOf(p.next.shift_id) ?? "Department shift"} from {fmtDate(p.next.from)}</span> : null}
                  </span>
                  {p.source === "employee" ? <span className={`${chip} bg-[#d9f3e0] text-[#0a7040]`}>Own</span> : p.source === "default" ? <span className={`${chip} bg-[#ffe6c4] text-[#94480a]`}>None</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : <HomeEmpty>No one matches.</HomeEmpty>}
      {list.length > limit ? <button type="button" className={`${plainBtn} mt-3 w-full`} onClick={() => setLimit(limit + STEP * 2)}>Show more ({list.length - limit} left)</button> : null}
    </HomeCard>
  );
}
