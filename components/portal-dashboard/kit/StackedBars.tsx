"use client";

import { Skeleton } from "@/components/portal-dashboard/kit";

export type BarPart = { id: string; label: string; /** A background class. */ bar: string; n: number };
export type BarItem = { key: string; label: string; /** Second line of the label on phones. */ sub?: string; /** Heading of the details and the name for screen readers. */ title: string; current?: boolean; parts: BarPart[] };

/** Thin stacked columns with a legend. Hover, tap or focus a column for its numbers. `items` null: loading. */
export default function StackedBars({ items, legend, columns = 6 }: { items: BarItem[] | null; legend: { id: string; label: string; bar: string }[]; columns?: number }) {
  const max = Math.max(1, ...(items ?? []).map((d) => d.parts.reduce((sum, p) => sum + p.n, 0)));
  return (
    <>
      <ul className="mt-3 flex flex-1 items-end justify-around gap-1" aria-busy={!items || undefined}>
        {items ? items.map(({ key, label, sub, title, current, parts }) => (
          <li key={key} tabIndex={0} aria-label={`${title}: ${parts.map((p) => `${p.label} ${p.n}`).join(", ")}`} className="group relative flex min-w-0 flex-1 flex-col items-center rounded-lg pt-1 hover:bg-hr-subtle focus-visible:outline-offset-0">
            <span className="flex h-[146px] w-[34px] max-w-full flex-col-reverse gap-0.5" aria-hidden>
              {parts.filter((p) => p.n).map((p) => <span key={p.id} className={`w-full shrink-0 last:rounded-t-[5px] ${p.bar}`} style={{ height: `calc(${(p.n / max) * 100}% - 2px)` }} />)}
            </span>
            <span className={`mt-2 whitespace-nowrap pb-1 text-[12px] leading-4 ${current ? "font-semibold" : "text-hr-muted"}`} aria-hidden>{label}{sub ? <> <span className="max-sm:block max-sm:text-center">{sub}</span></> : null}</span>
            <span className="hrms-popup pointer-events-none absolute bottom-[calc(100%-24px)] left-1/2 z-10 hidden w-36 -translate-x-1/2 px-3 py-2 text-[12px] leading-5 group-first:left-0 group-first:translate-x-0 group-last:left-auto group-last:right-0 group-last:translate-x-0 group-hover:block group-focus:block" aria-hidden>
              <b className="block font-semibold">{title}</b>
              {parts.map((p) => <span key={p.id} className="flex items-center gap-1.5 text-hr-muted"><span className={`h-2 w-2 rounded-[2px] ${p.bar}`} />{p.label}<b className="ml-auto font-semibold text-hr-ink">{p.n}</b></span>)}
            </span>
          </li>
        )) : Array.from({ length: columns }, (_, i) => <li key={i} className="pb-7 pt-1"><Skeleton className="h-[146px] w-[34px]" /></li>)}
      </ul>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-hidden>{legend.map((x) => <li key={x.id} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-[2px] ${x.bar}`} />{x.label}</li>)}</ul>
    </>
  );
}
