"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { FaCheck, FaCircleNotch, FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";

/** One person on the Employees page, ready to show. */
export type Person = {
  id: string; key: string; name: string; code: string; role: string; email: string; phone: string; joined: string; image: string | null;
  /** Active: punched in since 1 November 2026. */
  active: boolean; management: boolean; /** Switched off by HR. */ left: boolean; leaving: string | null;
  /** Shown for inactive people, already formatted. */
  lastSeen: string | null;
};

export type FormProps = { orgId: number; person: Person; onClose: () => void; onDone: (message: string, reload?: boolean) => void };

/** A form that opens on the page itself, above the list of people. */
export function FormPanel({ icon, title, subtitle, busy, onClose, children }: {
  icon: ReactNode; title: string; subtitle: ReactNode; busy: boolean; onClose: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section ref={ref} tabIndex={-1} aria-label={title} className="hrms-card success-banner-enter scroll-mt-[72px] text-hr-ink outline-none lg:scroll-mt-4">
      <header className="flex items-center gap-3 border-b border-hr-line px-4 py-3 sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-hr-half-soft text-[15px] text-hr-primary" aria-hidden>{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-5">{title}</h2>
          <p className="text-[12px] leading-[18px] text-hr-muted">{subtitle}</p>
        </div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close form" className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-hr-muted transition-colors hover:bg-hr-fill disabled:opacity-50"><FaXmark aria-hidden /></button>
      </header>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export const FormFooter = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap justify-end gap-2 border-t border-hr-line bg-white pt-4 max-md:sticky max-md:bottom-[calc(62px+env(safe-area-inset-bottom))] max-md:z-10 max-md:-mx-4 max-md:-mb-4 max-md:rounded-b-xl max-md:px-4 max-md:py-3 max-md:*:flex-1">{children}</div>
);

export const Spinner = () => <FaCircleNotch className="animate-spin" aria-hidden />;
export const Star = () => <span className="text-hr-absent-ink" aria-hidden> *</span>;

export function SearchBox({ value, onChange, placeholder, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <FaMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-hr-muted" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${FIELD} pl-10!`} />
    </div>
  );
}

/** One selectable person in the ticket form. */
export function PickRow({ person, on, onPick, many }: { person: Person; on: boolean; onPick: () => void; many: boolean }) {
  return (
    <li>
      <button type="button" role={many ? "checkbox" : "radio"} aria-checked={on} onClick={onPick}
        className={`flex w-full min-w-0 items-center gap-2.5 rounded-xl border p-2 text-left transition ${on ? "border-hr-primary bg-hr-fill" : "border-hr-line bg-white hover:border-hr-primary/50"}`}>
        <UserAvatar view={false} name={person.name} image={person.image} className="h-8 w-8 rounded-full text-[13.5px]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold leading-5">{person.name}</span>
          <span className="block truncate text-[11.5px] leading-4 text-hr-muted">{person.code} · {person.role}</span>
        </span>
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center text-[11px] ${many ? "rounded-md" : "rounded-full"} ${on ? "bg-hr-primary text-white" : "border-2 border-hr-leave/25 bg-white"}`} aria-hidden>{on ? <FaCheck /> : null}</span>
      </button>
    </li>
  );
}

export function Face({ x, y, r, skin, hair, shirt, id }: { x: number; y: number; r: number; skin: string; hair: string; shirt: string; id: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 30})`}>
      <clipPath id={id}><circle r="30" /></clipPath>
      <circle r="34" fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <circle r="30" fill="#e9e0ff" />
        <path d="M-26 34c0-18 10-25 26-25s26 7 26 25z" fill={shirt} />
        <rect x="-6" y="4" width="12" height="12" rx="5" fill={skin} />
        <circle cy="-4" r="13" fill={skin} />
        <path d="M-14-3c-2-16 6-20 14-20s17 5 14 20c-3-7-6-9-11-10-6 2-13 2-17 10z" fill={hair} />
      </g>
    </g>
  );
}
