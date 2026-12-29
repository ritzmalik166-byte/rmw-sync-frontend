"use client";

import type { ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { buttonCls } from "@/components/portal-dashboard/kit";

export type HeroFact = { label: string; value: ReactNode; icon: ReactNode };

/** The first block of a page: what it is, its main numbers and its main buttons. */
export function PageHero({ eyebrow, title, text, facts, actions, children, keepFacts = false }: {
  eyebrow?: ReactNode; title: ReactNode; text: ReactNode; facts?: HeroFact[]; actions?: ReactNode; /** Under the text, such as a progress bar. */ children?: ReactNode; /** Desktop too. Without it the facts are for phones and tablets, because the page has stat cards there. */ keepFacts?: boolean;
}) {
  return (
    <section className="hrms-card px-4 py-4 text-hr-ink sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-[280px]">
          {eyebrow ? <p className="text-[12px] font-medium leading-4 text-hr-muted">{eyebrow}</p> : null}
          <h2 className="mt-0.5 text-[18px] font-semibold leading-7 [overflow-wrap:anywhere]">{title}</h2>
          <p className="text-[13px] leading-5 text-hr-muted">{text}</p>
        </div>
        {actions ? <div className="flex flex-wrap gap-2 max-md:w-full">{actions}</div> : null}
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
      {facts?.length ? <HeroFacts facts={facts} className={keepFacts ? "" : "lg:hidden"} /> : null}
    </section>
  );
}

export function HeroFacts({ facts, className = "" }: { facts: HeroFact[]; className?: string }) {
  return (
    <dl className={`mt-4 grid auto-cols-fr grid-flow-col divide-x divide-hr-line border-t border-hr-line pt-3 ${className}`}>
      {facts.map((f) => (
        <div key={f.label} className="flex min-w-0 items-center gap-3 px-2 first:pl-0 sm:px-4">
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-hr-fill text-[14px] text-hr-text sm:flex" aria-hidden>{f.icon}</span>
          <div className="flex min-w-0 flex-col-reverse"><dt className="text-[12px] leading-4 text-hr-muted">{f.label}</dt><dd className="truncate text-[17px] font-semibold leading-6">{f.value}</dd></div>
        </div>
      ))}
    </dl>
  );
}

export function HeroButton({ icon, children, onClick, disabled }: { icon: ReactNode; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={buttonCls("primary", "max-md:flex-1")}><span aria-hidden>{icon}</span> {children}</button>;
}

export function HeroRefresh({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} disabled={busy} aria-label="Refresh" title="Refresh" className={buttonCls("secondary", "w-11 !px-0")}><RotateCw size={16} className={busy ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden /></button>;
}
