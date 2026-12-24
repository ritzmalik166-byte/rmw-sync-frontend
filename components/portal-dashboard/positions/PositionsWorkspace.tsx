"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { FaCheck, FaCircleCheck, FaCircleExclamation, FaIdBadge, FaLock, FaPen, FaPlus, FaTrashCan, FaUserPen, FaUserPlus, FaUserShield, FaUsers, FaXmark } from "react-icons/fa6";
import { FIELD, Tabs } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { TeamScene } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { count, Faces, iconBtn, plainBtn, SearchBox } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { roleLabel, usePositions, type Item, type Kind, type PositionPerson, type Positions } from "@/lib/orgPositions";
import { AssignDialog, DeleteDialog, ItemDialog, itemLabel } from "./PositionDialogs";

type Tab = "people" | "designations" | "roles";
type Popup = { kind: Kind; mode: "create" } | { kind: Kind; mode: "rename" | "people" | "delete"; item: Item } | { mode: "assign"; people: PositionPerson[] };

const PAGE = 30, NONE = "none";
const ROLE_NOTE: Record<string, string> = {
  admin: "Opens and changes everything", hr: "Opens the management dashboard and its features", manager: "Opens the management dashboard", employee: "Opens the employee dashboard",
};

/** Roles, designations, and who holds which. HR and admins change everything; others what they were given. */
export default function PositionsWorkspace({ orgId }: { orgId: string }) {
  return <Suspense fallback={null}><Workspace orgId={orgId} /></Suspense>;
}

function Workspace({ orgId }: { orgId: string }) {
  const params = useSearchParams(), pathname = usePathname();
  const asked = params.get("tab");
  const tab: Tab = asked === "roles" || asked === "designations" ? asked : "people";
  const { positions: p, error, reload, change, busy } = usePositions(orgId);
  const [popup, setPopup] = useState<Popup | null>(() => (params.get("new") === "role" ? { kind: "role", mode: "create" } : null));
  const [toast, setToast] = useState<string | null>(null);
  const [filter, setFilter] = useState({ query: "", role: "", designation: "" });
  const [selected, setSelected] = useState<number[]>([]);
  const close = useCallback(() => setPopup(null), []);
  const done = (text: string) => { setPopup(null); setSelected([]); setToast(text); };
  // Next.js keeps useSearchParams in step with the native history calls
  const go = (id: Tab) => { setSelected([]); window.history.replaceState(null, "", id === "people" ? pathname : `${pathname}?tab=${id}`); };
  const show = (kind: Kind, id: number | typeof NONE) => { setFilter({ query: "", role: "", designation: "", [kind]: String(id) }); go("people"); };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!p) return error ? <ErrorBlock message={error} onRetry={reload} /> : <div className="space-y-[14px]" aria-busy="true" aria-label="Loading roles and designations"><div className="h-[190px] animate-pulse rounded-[22px] bg-white/70" /><div className="h-12 animate-pulse rounded-xl bg-white/70" /><div className="h-96 animate-pulse rounded-[18px] bg-white/70" /></div>;

  const without = p.people.filter((x) => !x.designation_id && !x.is_owner).length;
  const heroBtn = "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-[13.5px] font-semibold transition max-sm:flex-1 sm:px-4 sm:text-[14px]";
  const common = { p, busy, change, onClose: close, onDone: done };
  return (
    <div className="space-y-[14px] pb-2 text-[#0b0b4f]">
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-5 text-white shadow-[0_14px_30px_rgba(74,47,174,0.3)] sm:p-6 md:min-h-[176px]">
        <span className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
        <TeamScene className="pointer-events-none absolute bottom-2 right-3 hidden h-[160px] md:block xl:right-10" idPrefix="pos" />
        <div className="relative md:max-w-[54%]">
          <h2 className="text-[23px] font-bold leading-8 tracking-[-0.03em] sm:text-[27px] sm:leading-9">Roles &amp; designations</h2>
          <p className="mt-1 max-w-[520px] text-[14px] leading-[21px] text-[#e6e0ff]">A role decides what someone can open. A designation is their job title.</p>
          {p.me.create ? (
            <div className="mt-4 flex gap-2 sm:gap-2.5">
              <button type="button" onClick={() => setPopup({ kind: "designation", mode: "create" })} className={`${heroBtn} bg-white text-[#4a29b0] hover:bg-[#f1ecff]`}><FaPlus aria-hidden /> New designation</button>
              <button type="button" onClick={() => setPopup({ kind: "role", mode: "create" })} className={`${heroBtn} bg-white/15 ring-1 ring-white/25 hover:bg-white/25`}><FaPlus aria-hidden /> New role</button>
            </div>
          ) : null}
        </div>
      </section>

      {/* phones: wide enough for the longest word */}
      <div className="max-sm:*:auto-cols-auto">
      <Tabs label="Show" value={tab} onChange={go} options={[
        { id: "people", label: "People", count: p.people.length }, { id: "designations", label: "Designations", count: p.designations.length }, { id: "roles", label: "Roles", count: p.roles.length },
      ]} />
      </div>
      {error ? <ErrorBlock message={`Could not refresh: ${error}`} onRetry={reload} /> : null}

      {tab === "people" ? <PeopleTab p={p} filter={filter} setFilter={(f) => { setFilter(f); setSelected([]); }} selected={selected} setSelected={setSelected} assign={(people) => setPopup({ mode: "assign", people })} /> : null}
      {tab === "designations" ? <ItemsTab kind="designation" p={p} open={setPopup} show={show} without={without} /> : null}
      {tab === "roles" ? <ItemsTab kind="role" p={p} open={setPopup} show={show} without={0} /> : null}

      {popup?.mode === "assign" ? <AssignDialog people={popup.people} {...common} />
        : popup?.mode === "delete" ? <DeleteDialog kind={popup.kind} item={popup.item} {...common} />
        : popup ? <ItemDialog kind={popup.kind} mode={popup.mode} item={"item" in popup ? popup.item : undefined} {...common} /> : null}

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[100001] flex justify-center px-4 lg:bottom-10" role="status" aria-live="polite">
        {toast ? (
          <div className="success-banner-enter pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-[#221a59] py-2 pl-4 pr-2 text-[14px] font-medium leading-5 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)]">
            <FaCircleCheck className="shrink-0 text-[#6fe0a3]" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]">{toast}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"><FaXmark aria-hidden /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

type Filter = { query: string; role: string; designation: string };

function PeopleTab({ p, filter, setFilter, selected, setSelected, assign }: {
  p: Positions; filter: Filter; setFilter: (f: Filter) => void; selected: number[]; setSelected: (ids: number[]) => void; assign: (people: PositionPerson[]) => void;
}) {
  const [limit, setLimit] = useState(PAGE);
  const found = useMemo(() => {
    const q = filter.query.trim().toLowerCase();
    return p.people.filter((x) => (!filter.role || String(x.role_id) === filter.role) && (!filter.designation || String(x.designation_id ?? NONE) === filter.designation)
      && (!q || [x.user_name, x.emp_code, x.user_email, x.designation, x.role_name, x.department_name].join(" ").toLowerCase().includes(q)));
  }, [p, filter]);
  const shown = found.slice(0, limit), filtered = Boolean(filter.query.trim() || filter.role || filter.designation);
  const all = found.length > 0 && found.every((x) => selected.includes(x.user_id));
  const toggle = (id: number) => setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const box = (on: boolean) => <span className={`flex h-5 w-5 items-center justify-center rounded-md border-2 text-[10px] ${on ? "border-[#5a34cb] bg-[#5a34cb] text-white" : "border-[#c9c0d8] bg-white text-transparent"}`} aria-hidden><FaCheck /></span>;
  return (
    <HomeCard icon={<FaUsers />} iconClassName="bg-[#e2d8fb] text-[17px] text-[#5a34cb]" title="People" subtitle={`${count(found.length, "person", "people")}${filtered ? " found" : ""}`}
      action={p.me.update && found.length ? (
        <button type="button" role="checkbox" aria-checked={all} onClick={() => setSelected(all ? [] : found.map((x) => x.user_id))} className="flex h-10 items-center gap-2.5 rounded-xl px-2.5 text-[13.5px] font-semibold text-[#4a4d78] hover:bg-[#f1ecff]">{box(all)}Select all</button>
      ) : null}>
      <div className="mb-3.5 grid grid-cols-2 gap-2.5 lg:grid-cols-[minmax(0,1fr)_190px_220px]">
        <div className="col-span-2 lg:col-span-1"><SearchBox value={filter.query} onChange={(query) => setFilter({ ...filter, query })} label="Search name, code or title" /></div>
        <select aria-label="Role" className={FIELD} value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })}><option value="">All roles</option>{p.roles.map((r) => <option key={r.id} value={r.id}>{roleLabel(r.name)}</option>)}</select>
        <select aria-label="Designation" className={FIELD} value={filter.designation} onChange={(e) => setFilter({ ...filter, designation: e.target.value })}><option value="">All designations</option><option value={NONE}>No designation</option>{p.designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      </div>

      {!found.length ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#ddd3e2] bg-white/40 px-4 py-10 text-center">
          <p className="text-[15px] font-semibold">No one matches</p>
          <button type="button" className={`${plainBtn} mt-3`} onClick={() => setFilter({ query: "", role: "", designation: "" })}>Clear filters</button>
        </div>
      ) : (
        <ul className="divide-y divide-[#efe8f3] rounded-2xl border border-[#e9e0ee] bg-white/60">
          {shown.map((x) => {
            const on = selected.includes(x.user_id);
            return (
              <li key={x.user_id} className={`flex min-w-0 items-center gap-2 px-2.5 py-2.5 transition first:rounded-t-2xl last:rounded-b-2xl sm:gap-3 sm:px-3.5 ${on ? "bg-[#f1ecff]" : "hover:bg-[#f8f5ff]"}`}>
                {p.me.update ? <button type="button" role="checkbox" aria-checked={on} aria-label={`Select ${x.user_name}`} onClick={() => toggle(x.user_id)} className="flex h-10 w-8 shrink-0 items-center justify-center">{box(on)}</button> : null}
                <UserAvatar name={x.user_name} image={x.user_image} className="h-10 w-10 shrink-0 self-start rounded-xl text-[17px] md:self-center" />
                <div className="grid min-w-0 flex-1 gap-x-4 gap-y-1.5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)_minmax(0,1fr)] md:items-center">
                  <span className="min-w-0">
                    <span className="block truncate text-[14.5px] font-semibold leading-5" title={x.user_name}>{x.user_name}</span>
                    <span className="block truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{[x.emp_code, x.department_name].filter(Boolean).join(" · ") || "No code"}</span>
                  </span>
                  <span className="contents max-md:flex max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                    <span className="min-w-0 max-w-full"><span className="inline-block max-w-full truncate rounded-lg bg-[#ece5ff] px-2 align-middle text-[12.5px] font-semibold leading-6 text-[#4a29b0]">{roleLabel(p.role.get(x.role_id ?? 0)?.name)}</span></span>
                    <span className="min-w-0 max-w-full">{x.designation
                      ? <span title={x.designation} className="inline-block max-w-full truncate rounded-lg bg-[#deecfd] px-2 align-middle text-[12.5px] font-semibold leading-6 text-[#0b57b0]">{x.designation}</span>
                      : <span className="text-[12.5px] leading-6 text-[#5c5f82]">No designation</span>}</span>
                  </span>
                </div>
                {p.me.update ? <button type="button" onClick={() => assign([x])} aria-label={`Change role and designation of ${x.user_name}`} className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f1ecff] text-[13px] font-semibold text-[#4a29b0] transition hover:bg-[#5a34cb] hover:text-white max-sm:w-10 sm:px-3.5"><FaUserPen aria-hidden /><span className="max-sm:hidden">Change</span></button> : null}
              </li>
            );
          })}
        </ul>
      )}
      {found.length > shown.length ? <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[13.5px] text-[#4a4d78]"><span>Showing {shown.length} of {found.length}</span><button type="button" className={plainBtn} onClick={() => setLimit((n) => n + PAGE)}>Show more</button></div> : null}

      {selected.length ? (
        <div className="success-banner-enter sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 mt-3.5 flex items-center gap-2 rounded-2xl bg-[#221a59] p-2 pl-4 text-white shadow-[0_12px_30px_rgba(30,18,90,0.35)] lg:bottom-4">
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{selected.length} selected</span>
          <button type="button" onClick={() => setSelected([])} className="h-11 rounded-xl px-3 text-[13.5px] font-semibold hover:bg-white/15">Clear</button>
          <button type="button" onClick={() => assign(p.people.filter((x) => selected.includes(x.user_id)))} className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-3.5 text-[13.5px] font-semibold text-[#4a29b0] hover:bg-[#f1ecff]"><FaUserPen aria-hidden />Change<span className="max-sm:hidden"> role or designation</span></button>
        </div>
      ) : null}
    </HomeCard>
  );
}

function ItemsTab({ kind, p, open, show, without }: { kind: Kind; p: Positions; open: (popup: Popup) => void; show: (kind: Kind, id: number | typeof NONE) => void; without: number }) {
  const [query, setQuery] = useState("");
  const isRole = kind === "role";
  const items: (Item & { built_in?: boolean; can_give?: boolean })[] = isRole ? p.roles : p.designations;
  const found = items.filter((i) => itemLabel(kind, i).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <HomeCard icon={isRole ? <FaUserShield /> : <FaIdBadge />} iconClassName={`text-[17px] ${isRole ? "bg-[#e2d8fb] text-[#5a34cb]" : "bg-[#d3e6fd] text-[#0b62c8]"}`} title={isRole ? "Roles" : "Designations"} subtitle={count(items.length, kind)}>
      {without ? (
        <button type="button" onClick={() => show("designation", NONE)} className="mb-3.5 flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-[#f8d3ab] bg-[#fff3e4] px-3.5 py-2 text-left text-[13.5px] font-semibold text-[#94480a] transition hover:bg-[#ffe9d0]">
          <FaCircleExclamation className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{count(without, "person has", "people have")} no designation</span><span className="shrink-0 underline">Show</span>
        </button>
      ) : null}
      {items.length > 6 ? <div className="mb-3.5"><SearchBox value={query} onChange={setQuery} label={`Search ${kind}s`} /></div> : null}
      {!found.length ? <p className="rounded-2xl border border-dashed border-[#ddd3e2] px-4 py-10 text-center text-[14px] text-[#4a4d78]">{query ? `No ${kind} matches “${query.trim()}”` : `No ${kind}s yet`}</p> : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {found.map((item) => {
            const people = p.holders(kind, item.id), label = itemLabel(kind, item);
            const canAdd = p.me.update && (!isRole || item.can_give);
            return (
              <li key={item.id} className="flex min-w-0 flex-col rounded-2xl border border-[#e9e0ee] bg-white/75 p-3.5 transition hover:border-[#5a34cb]/45 hover:shadow-[0_8px_18px_rgba(88,70,140,0.14)]">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15.5px] font-bold leading-6 tracking-[-0.01em] [overflow-wrap:anywhere]">{label}</h3>
                    {isRole ? <p className="text-[12.5px] leading-[18px] text-[#4a4d78]">{ROLE_NOTE[item.name] ?? "Opens what Feature Access gives"}</p> : null}
                  </div>
                  {item.built_in ? <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-lg bg-[#e9e5f1] px-2 text-[12px] font-semibold text-[#4a4d78]"><FaLock className="text-[10px]" aria-hidden />Built in</span> : (
                    <span className="-mr-1.5 -mt-1.5 flex shrink-0">
                      {p.me.update ? <button type="button" className={iconBtn} title="Rename" aria-label={`Rename ${label}`} onClick={() => open({ kind, mode: "rename", item })}><FaPen aria-hidden /></button> : null}
                      {p.me.delete ? <button type="button" className={`${iconBtn} hover:bg-[#fdd9de]! hover:text-[#b80f36]!`} title="Delete" aria-label={`Delete ${label}`} onClick={() => open({ kind, mode: "delete", item })}><FaTrashCan aria-hidden /></button> : null}
                    </span>
                  )}
                </div>
                <div className="mt-auto flex min-h-10 items-center gap-2 pt-3">
                  {people.length ? (
                    <button type="button" onClick={() => show(kind, item.id)} aria-label={`Show ${count(people.length, "person", "people")} with ${label}`} className="flex min-h-10 min-w-0 items-center gap-2.5 text-[13px] font-semibold text-[#5a34cb] hover:underline"><Faces people={people} max={3} /><span className="truncate">{count(people.length, "person", "people")}</span></button>
                  ) : <span className="text-[13px] text-[#4a4d78]">No one yet</span>}
                  {canAdd ? <button type="button" onClick={() => open({ kind, mode: "people", item })} aria-label={`Add people to ${label}`} className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#f1ecff] px-3 text-[13px] font-semibold text-[#4a29b0] transition hover:bg-[#5a34cb] hover:text-white"><FaUserPlus aria-hidden />Add</button> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </HomeCard>
  );
}
