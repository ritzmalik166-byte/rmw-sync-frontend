"use client";

import { useState, type ReactNode } from "react";
import { FaArrowRight, FaCheck, FaHouse, FaLink, FaLock, FaUser } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { count, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { changesBetween, dashboardFor, RANK, settle, type AccessData, type AccessPerson, type Category, type Level, type Service, type Services } from "@/lib/featureAccess";
import { CATEGORY, DashboardPill, LevelPicker, ServiceIcon, Switch } from "./accessUi";

export const placeOf = (p: AccessPerson) => [p.designation || p.role_name, p.department_name].filter(Boolean).join(" · ") || "Employee";

/** Why somebody has the dashboard they have, in one line. */
export function dashboardReason(p: AccessPerson, services: Services, list: Service[]): string {
  const on = list.filter((s) => s.category === "management" && services[s.id]);
  if (p.always_management) return `Comes with the ${p.role_name || "owner"} role.`;
  if (!on.length) return "No management feature is switched on.";
  return on.length === 1 ? `Because ${on[0].label} is switched on.` : `Because ${on[0].label} and ${count(on.length - 1, "other feature")} are switched on.`;
}

/** The switches of one person. `draft` is what the page shows; it only counts after saving. */
export function PersonAccess({ data, person: p, draft, onDraft, withHeader = true }: { data: AccessData; person: AccessPerson; draft: Services; onDraft: (next: Services) => void; withHeader?: boolean }) {
  const [category, setCategory] = useState<Category>("management");
  const { me } = data;
  const now = dashboardFor(p, draft, data.services);
  const moves = now !== p.dashboard;
  const inCategory = (c: Category) => data.services.filter((s) => s.category === c);
  const groups = [...new Set(inCategory(category).map((s) => s.group))].map((name) => ({ name, items: inCategory(category).filter((s) => s.group === name) }));

  const mayGive = (s: Service, l: Level) => s.category === "employee" || !me.may_give || RANK[l] <= (me.may_give[s.id] ? RANK[me.may_give[s.id]!] : 0);
  const set = (changes: Services) => onDraft(settle(draft, changes, data.services));
  /** What switching on gives: the least first, HR can raise it. */
  const first = (s: Service) => p.services[s.id] ?? s.levels[0];
  const canSwitchOn = (s: Service) => mayGive(s, s.levels[0]);

  return (
    <div className="space-y-4">
      {withHeader ? (
        <header className="flex items-center gap-3.5">
          <UserAvatar name={p.user_name} image={p.user_image} className="h-14 w-14 rounded-2xl text-[22px]" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[19px] font-bold leading-6 tracking-[-0.03em]">{p.user_name}</h2>
            <p className="truncate text-[13.5px] leading-5 text-[#4a4d78]">{placeOf(p)}</p>
          </div>
        </header>
      ) : null}

      <div className="flex items-center gap-3 rounded-2xl border border-[#e2d8ee] bg-gradient-to-r from-[#f4effe] to-[#fff6ee] p-3" role="status">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[18px] ${CATEGORY[now].tile}`} aria-hidden>{CATEGORY[now].icon}</span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-[14.5px] font-bold leading-5">
            {moves ? <><span className="font-medium text-[#5c5f82] line-through">{CATEGORY[p.dashboard].name}</span><FaArrowRight className="text-[11px] text-[#5a34cb]" aria-hidden /></> : null}
            {CATEGORY[now].name}
          </p>
          <p className="text-[12.5px] leading-[18px] text-[#4a4d78]">{moves ? "Changes when you save. " : ""}{dashboardReason(p, draft, data.services)}</p>
        </div>
      </div>

      {p.locked ? <p className="flex items-center gap-2.5 rounded-xl bg-[#fff1dc] px-3.5 py-2.5 text-[13.5px] font-medium text-[#8a4200]"><FaLock className="shrink-0" aria-hidden />{p.locked}</p> : null}

      <div role="tablist" aria-label="Kind of feature" className="grid grid-cols-2 gap-2">
        {(["employee", "management"] as const).map((c) => {
          const list = inCategory(c), on = list.filter((s) => draft[s.id]).length, active = c === category;
          return (
            <button key={c} type="button" role="tab" aria-selected={active} onClick={() => setCategory(c)}
              className={`flex min-w-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition sm:p-3 ${active ? "border-[#5a34cb] bg-white shadow-[0_4px_14px_rgba(90,52,203,0.16)]" : "border-[#e4dcea] bg-white/50 hover:border-[#5a34cb]/40"}`}>
              <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[16px] min-[400px]:flex ${CATEGORY[c].tile}`} aria-hidden>{CATEGORY[c].icon}</span>
              <span className="min-w-0">
                <span className={`block text-[13.5px] font-bold leading-[18px] sm:text-[14.5px] ${active ? "text-[#5a34cb]" : ""}`}>{CATEGORY[c].short} features</span>
                <span className="block text-[12.5px] leading-[18px] text-[#4a4d78]">{on} of {list.length} on</span>
              </span>
            </button>
          );
        })}
      </div>

      {category === "employee" ? (
        <p className="text-[13px] leading-[18px] text-[#4a4d78]">Everyone has these. Switch one off to hide it from {p.user_name}. <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-[#23265a]"><FaHouse className="text-[#0a7040]" aria-hidden />Home</span> and <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-[#23265a]"><FaUser className="text-[#0a7040]" aria-hidden />My info</span> are always there.</p>
      ) : (
        <p className="text-[13px] leading-[18px] text-[#4a4d78]">Switch on only what {p.user_name} needs. The management dashboard comes with the first one.</p>
      )}

      {groups.map(({ name, items }) => {
        const free = items.filter(canSwitchOn), allOn = items.every((s) => draft[s.id]);
        return (
          <section key={name} aria-label={name} className="rounded-2xl border border-[#e9e0ee] bg-[#faf6fb] p-2.5 sm:p-3">
            <header className="flex items-center justify-between gap-3 px-1 pb-2">
              <h3 className="text-[14px] font-bold tracking-[-0.01em]">{name} <span className="ml-1 text-[12.5px] font-medium text-[#5c5f82] tabular-nums">{items.filter((s) => draft[s.id]).length}/{items.length}</span></h3>
              {!p.locked && items.length > 1 && (allOn || free.length) ? (
                <button type="button" onClick={() => set(Object.fromEntries((allOn ? items : free.filter((s) => !draft[s.id])).map((s) => [s.id, allOn ? null : first(s)])))} className="-my-1.5 h-10 shrink-0 rounded-lg px-2 text-[13px] font-semibold text-[#5a34cb] hover:underline">
                  {allOn ? "Switch all off" : "Switch all on"}
                </button>
              ) : null}
            </header>
            <ul className="grid gap-2 min-[1400px]:grid-cols-2">
              {items.map((s) => {
                const level = draft[s.id], blocked = Boolean(p.locked) || (!level && !canSwitchOn(s)), needs = s.needs.map((id) => data.services.find((x) => x.id === id)?.label).filter(Boolean);
                return (
                  <li key={s.id} className={`rounded-xl border bg-white p-3 transition ${level ? "border-[#cfc0f3]" : "border-[#ece5ef]"}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[16px] transition ${level ? CATEGORY[s.category].tile : "bg-[#efebf3] text-[#6a6d8f]"}`} aria-hidden><ServiceIcon id={s.id} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-2 text-[14px] font-semibold leading-5">{s.label}{s.sensitive ? <span className="rounded-md bg-[#fde3cf] px-1.5 text-[11px] font-semibold leading-[18px] text-[#9a3d00]">Sensitive</span> : null}</p>
                        <p className="text-[12.5px] leading-[17px] text-[#4a4d78]">{s.description}</p>
                      </div>
                      <Switch on={Boolean(level)} disabled={blocked} label={`${s.label} for ${p.user_name}`} onChange={() => set({ [s.id]: level ? null : first(s) })} />
                    </div>
                    {level && s.levels.length > 1 ? <div className="mt-2.5"><LevelPicker levels={s.levels} value={level} label={s.label} disabled={Boolean(p.locked)} max={(l) => mayGive(s, l)} onChange={(l) => set({ [s.id]: l })} /></div> : null}
                    {level && needs.length ? <p className="mt-2 flex items-center gap-2 text-[12px] text-[#4a4d78]"><FaLink className="shrink-0 text-[#5a34cb]" aria-hidden />Works together with {needs.join(", ")}</p> : null}
                    {!level && !p.locked && blocked ? <p className="mt-2 flex items-center gap-2 text-[12px] text-[#4a4d78]"><FaLock className="shrink-0" aria-hidden />You can only give what you have yourself</p> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** What is about to change, with undo and save. */
export function SaveBar({ data, person: p, draft, busy, onUndo, onSave }: { data: AccessData; person: AccessPerson; draft: Services; busy: boolean; onUndo: () => void; onSave: () => void }): ReactNode {
  const changes = Object.keys(changesBetween(p.services, draft)).length;
  const now = dashboardFor(p, draft, data.services);
  return (
    <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2.5">
      <p className="min-w-0 flex-1 basis-[180px] text-[13.5px] font-medium leading-[18px]">
        <b>{count(changes, "change")}</b> not saved{now !== p.dashboard ? <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12.5px] text-[#4a4d78]">Will open the <DashboardPill type={now} /></span> : null}
      </p>
      <div className="flex gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">
        <button type="button" disabled={busy} onClick={onUndo} className={plainBtn}>Undo</button>
        <button type="button" disabled={busy} onClick={onSave} className={primaryBtn}><FaCheck aria-hidden />{busy ? "Saving…" : "Save access"}</button>
      </div>
    </div>
  );
}
