"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import type { MapPerson } from "@/lib/teamMap";
import { personNote } from "@/lib/teamMap";

export const primaryBtn = "inline-flex h-10 items-center justify-center gap-2.5 rounded-xl bg-hr-primary px-4 text-[13px] font-semibold text-white transition hover:bg-hr-primary-dark active:scale-[0.98] disabled:opacity-55";
export const plainBtn = "inline-flex h-10 items-center justify-center gap-2.5 rounded-xl border border-hr-line bg-white px-4 text-[13px] font-semibold text-hr-ink transition hover:border-hr-primary hover:text-hr-primary active:scale-[0.98] disabled:opacity-55";
export const dangerBtn = "inline-flex h-10 items-center justify-center gap-2.5 rounded-xl bg-hr-absent px-4 text-[13px] font-semibold text-white transition hover:bg-hr-absent active:scale-[0.98] disabled:opacity-55";
export const iconBtn = "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] text-hr-muted transition hover:bg-hr-fill hover:text-hr-primary disabled:opacity-40";

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A popup in the middle of the screen, or a sheet from the bottom on phones. */
export function Dialog({ title, subtitle, onClose, footer, children }: { title: string; subtitle?: ReactNode; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // phones: focusing a field would throw the keyboard up straight away
    const first = matchMedia("(pointer: fine)").matches ? panel.current?.querySelector<HTMLElement>("[data-autofocus]") : null;
    (first ?? panel.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      // only the popup on top reacts
      const open = document.querySelectorAll("[data-structure-dialog]");
      if (open[open.length - 1] !== panel.current || document.getElementById("colleague-name")) return;
      if (e.key === "Escape") { e.stopPropagation(); close.current(); }
      if (e.key !== "Tab") return;
      const items = [...panel.current!.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea,a[href]")].filter((x) => x.offsetParent);
      if (!items.length) return;
      const at = document.activeElement, last = items[items.length - 1];
      if (e.shiftKey && (at === items[0] || at === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); items[0].focus(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey, true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-hr-nav/55 [font-family:var(--font-inter),system-ui,sans-serif] sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}><BackCloses onClose={() => onClose()} />
      <div ref={panel} data-structure-dialog role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        className="hrms-popup success-banner-enter flex max-h-[calc(100dvh-2rem)] w-full max-w-[520px] flex-col text-hr-ink outline-none max-sm:max-w-none max-sm:rounded-b-none!">
        <header className="border-b border-hr-line bg-white text-hr-ink flex shrink-0 items-center gap-3 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-[16px] font-semibold leading-6 [overflow-wrap:anywhere]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[12px] leading-[18px] text-hr-muted [overflow-wrap:anywhere]">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-hr-muted transition hover:bg-hr-fill"><FaXmark aria-hidden /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
        {footer ? <footer className="flex shrink-0 gap-2.5 border-t border-hr-line bg-hr-subtle p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:justify-end sm:pb-4 max-sm:[&>*]:flex-1">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

export function SearchBox({ value, onChange, label, autoFocus }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean }) {
  return (
    <label className="flex h-10 min-w-0 items-center gap-2.5 rounded-xl border border-hr-field bg-white px-3.5 focus-within:border-hr-primary focus-within:ring-2 focus-within:ring-hr-primary/20">
      <FaMagnifyingGlass className="shrink-0 text-[12px] text-hr-primary" aria-hidden />
      <span className="sr-only">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} data-autofocus={autoFocus || undefined} className="min-w-0 flex-1 bg-transparent text-[13px] text-hr-ink outline-none placeholder:text-hr-muted" />
      {value ? <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="-mr-1.5 flex h-8 w-8 items-center justify-center text-hr-muted hover:text-hr-primary"><FaXmark aria-hidden /></button> : null}
    </label>
  );
}

export const matches = (p: MapPerson, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || [p.user_name, p.designation, p.role_name, p.department_name].join(" ").toLowerCase().includes(q);
};

export type Choice = { person: MapPerson; note?: string; /** Why this person cannot be chosen. */ blocked?: string };

/** A searchable list to tick people in. With `single`, choosing one replaces the other and tapping again clears it. */
export function PeopleList({ choices, value, onChange, single, autoFocus, short }: {
  choices: Choice[]; value: number[]; onChange: (ids: number[]) => void; single?: boolean; autoFocus?: boolean; /** Keep the list low, inside a form. */ short?: boolean;
}) {
  const [query, setQuery] = useState("");
  const shown = choices.filter((c) => matches(c.person, query));
  const toggle = (id: number) => onChange(value.includes(id) ? value.filter((x) => x !== id) : single ? [id] : [...value, id]);
  return (
    <div className="space-y-2">
      <SearchBox value={query} onChange={setQuery} label="Search by name or role" autoFocus={autoFocus} />
      <ul role="listbox" aria-multiselectable={!single} aria-label="People" className={`space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-hr-line bg-white p-1.5 ${short ? "max-h-[212px]" : "max-h-[min(400px,48dvh)]"}`}>
        {shown.map(({ person: p, note, blocked }) => {
          const on = value.includes(p.user_id);
          return (
            <li key={p.user_id}>
              <button type="button" role="option" aria-selected={on} disabled={Boolean(blocked)} onClick={() => toggle(p.user_id)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition disabled:opacity-55 ${on ? "bg-hr-half-soft" : "enabled:hover:bg-hr-subtle"}`}>
                <UserAvatar view={false} name={p.user_name} image={p.user_image} className="h-8 w-8 rounded-full text-[13.5px]" />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[18px]">{p.user_name}</span><span className="block truncate text-[11.5px] leading-4 text-hr-muted">{blocked ?? note ?? personNote(p)}</span></span>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 text-[11px] ${single ? "rounded-full" : "rounded-md"} ${on ? "border-hr-primary bg-hr-primary text-white" : "border-hr-field bg-white text-transparent"}`} aria-hidden><FaCheck /></span>
              </button>
            </li>
          );
        })}
        {!shown.length ? <li className="px-3 py-6 text-center text-[12.5px] text-hr-muted">{query ? `No one matches “${query.trim()}”` : "No one to choose"}</li> : null}
      </ul>
    </div>
  );
}

/** The same list inside a form: shows who is chosen and opens on demand. */
export function PeopleField({ label, choices, value, onChange, single, empty }: { label: string; choices: Choice[]; value: number[]; onChange: (ids: number[]) => void; single?: boolean; empty: string }) {
  const [open, setOpen] = useState(false);
  const chosen = value.flatMap((id) => choices.find((c) => c.person.user_id === id)?.person ?? []);
  const id = useId();
  return (
    <div>
      <span id={id} className={LABEL}>{label}</span>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-hr-field bg-white p-1.5" role="group" aria-labelledby={id}>
        {chosen.map((p) => (
          <span key={p.user_id} className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-hr-half-soft pl-1 text-[12px] font-semibold text-hr-primary">
            <UserAvatar name={p.user_name} image={p.user_image} className="h-6 w-6 rounded-full text-[11px]" /><span className="truncate">{p.user_name}</span>
            <button type="button" onClick={() => onChange(value.filter((x) => x !== p.user_id))} aria-label={`Remove ${p.user_name}`} className="flex h-8 w-7 shrink-0 items-center justify-center text-[11px] hover:text-hr-absent-ink"><FaXmark aria-hidden /></button>
          </span>
        ))}
        {!chosen.length ? <span className="px-1.5 text-[12.5px] text-hr-muted">{empty}</span> : null}
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="ml-auto h-8 shrink-0 rounded-lg bg-hr-fill px-3 text-[12px] font-semibold text-hr-primary transition hover:bg-hr-half-soft">{open ? "Done" : single && chosen.length ? "Change" : "Choose"}</button>
      </div>
      {open ? <div className="mt-2"><PeopleList choices={choices} value={value} onChange={(v) => { onChange(v); if (single && v.length) setOpen(false); }} single={single} short autoFocus /></div> : null}
    </div>
  );
}

/** Overlapping photos with "+3". */
export function Faces({ people, max = 5, className = "h-8 w-8 text-[12px]" }: { people: MapPerson[]; max?: number; className?: string }) {
  if (!people.length) return null;
  return (
    <span className="flex -space-x-2" aria-hidden>
      {people.slice(0, max).map((p) => <UserAvatar key={p.user_id} name={p.user_name} image={p.user_image} className={`rounded-full border-2 border-white ${className}`} />)}
      {people.length > max ? <span className={`relative flex items-center justify-center rounded-full border-2 border-white bg-hr-fill font-semibold text-hr-text ${className} text-[11px]!`}>+{people.length - max}</span> : null}
    </span>
  );
}
