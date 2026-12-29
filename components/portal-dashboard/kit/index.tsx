"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { ChevronDown, X, type LucideIcon } from "lucide-react";
import { useBackToClose } from "@/components/portal-dashboard/kit/useBackToClose";

/** The building blocks of both dashboards (version 2). Colours are the `hr-*` tokens in app/globals.css. */

export type Tone = "blue" | "green" | "amber" | "red" | "violet" | "gray";
const TONES: Record<Tone, { soft: string; bar: string }> = {
  blue: { soft: "bg-hr-half-soft text-hr-half-ink", bar: "bg-hr-primary" },
  green: { soft: "bg-hr-success-soft text-hr-success-ink", bar: "bg-hr-success" },
  amber: { soft: "bg-hr-late-soft text-hr-late-ink", bar: "bg-hr-late" },
  red: { soft: "bg-hr-absent-soft text-hr-absent-ink", bar: "bg-hr-absent" },
  violet: { soft: "bg-hr-leave-soft text-hr-leave-ink", bar: "bg-hr-leave" },
  gray: { soft: "bg-hr-fill text-hr-text", bar: "bg-hr-muted" },
};

// ---------------------------------------------------------------- buttons and fields

const VARIANTS = {
  primary: "bg-hr-primary text-white hover:bg-hr-primary-dark",
  secondary: "border border-hr-field bg-white text-hr-ink hover:bg-hr-subtle",
  danger: "bg-hr-absent text-white hover:bg-hr-absent-ink",
  gold: "bg-hr-gold text-hr-nav hover:bg-hr-gold-dark",
  /** On the dark banner. */
  outline: "border border-[#6d86a8] text-white hover:bg-white/10",
};
export type ButtonVariant = keyof typeof VARIANTS;
export const buttonCls = (variant: ButtonVariant = "secondary", className = "") =>
  `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${className}`;

export function Button({ variant, className, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonCls(variant, className)} {...rest} />;
}

/** For inputs, selects and text areas. Phones show them at 16px (app/globals.css), so iOS does not zoom in. */
export const fieldCls = "min-h-11 w-full rounded-lg border border-hr-field bg-white px-3 text-[13px] text-hr-ink outline-none transition-colors placeholder:text-hr-muted focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 disabled:bg-hr-fill disabled:text-hr-muted";
export function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${fieldCls} ${className}`} {...rest} />;
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return <div className="min-w-0"><label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-semibold leading-4 text-hr-text">{label}</label>{children}</div>;
}

export const linkCls = "whitespace-nowrap text-[12px] font-semibold text-hr-primary hover:text-hr-primary-dark hover:underline";

// ---------------------------------------------------------------- cards

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[20px] font-semibold leading-7 tracking-[-0.01em] text-hr-ink">{title}</h1>
        {description ? <p className="mt-0.5 text-[13px] leading-5 text-hr-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** `flush`: the content reaches the edges of the card, for tables. */
export function SectionCard({ title, subtitle, action, children, flush = false, className = "" }: {
  title: ReactNode; subtitle?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean; className?: string;
}) {
  return (
    <section className={`hrms-card min-w-0 text-hr-ink ${flush ? "overflow-hidden" : "px-5 py-4"} ${className}`}>
      <header className={`flex flex-wrap items-center justify-between gap-2 ${flush ? "px-5 py-3.5" : ""}`}>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-[18px]">{title}</h2>
          {subtitle ? <p className="mt-1 text-[12px] leading-4 text-hr-muted">{subtitle}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function IconTile({ icon: Icon, tone = "gray", size = "md" }: { icon: LucideIcon; tone?: Tone; size?: "md" | "lg" }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-[10px] ${size === "lg" ? "h-11 w-11" : "h-9 w-9"} ${TONES[tone].soft}`} aria-hidden>
      <Icon size={size === "lg" ? 22 : 18} strokeWidth={size === "lg" ? 2 : 1.8} />
    </span>
  );
}

/** `share`: 0 to 100, drawn as the thin bar. */
export function StatCard({ label, value, hint, icon, tone, share, loading = false }: {
  label: string; value: ReactNode; hint: ReactNode; icon: LucideIcon; tone: Tone; share: number; loading?: boolean;
}) {
  return (
    <div className="hrms-card min-w-0 px-3.5 py-4 text-hr-ink sm:px-[18px]" aria-busy={loading || undefined}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] leading-4 text-hr-muted">{label}</p>
          {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-0.5 text-[28px] font-bold leading-[34px]">{value}</p>}
        </div>
        <IconTile icon={icon} tone={tone} size="lg" />
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-sm bg-hr-track" aria-hidden>
        <div className={`h-full rounded-sm transition-[width] duration-500 motion-reduce:transition-none ${TONES[tone].bar}`} style={{ width: `${Math.min(100, Math.max(0, share))}%` }} />
      </div>
      <p className="mt-1.5 text-[12px] leading-4 text-hr-muted">{hint}</p>
    </div>
  );
}

// ---------------------------------------------------------------- small parts

export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-xl px-2.5 py-[3px] text-[12px] font-semibold leading-4 ${TONES[tone].soft}`}>{children}</span>;
}

export function FilterTabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (id: T) => void; options: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`min-h-11 shrink-0 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:-outline-offset-2 ${value === o.id ? "bg-hr-half-soft text-hr-primary" : "text-hr-text hover:bg-hr-subtle"}`}>
          {o.label}{o.count === undefined ? "" : ` ${o.count}`}
        </button>
      ))}
    </div>
  );
}

/** One line with an icon: an empty list, or something that went wrong. */
/** The icon above a centred empty message. */
export const EmptyIcon = ({ icon: Icon }: { icon: LucideIcon }) => <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-fill text-hr-text" aria-hidden><Icon size={22} /></span>;

export function EmptyState({ icon, title, children, action, tone = "gray" }: { icon: LucideIcon; title: ReactNode; children?: ReactNode; action?: ReactNode; tone?: Tone }) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold leading-4">{title}</p>
        {children ? <p className="mt-0.5 text-[12px] leading-4 text-hr-muted">{children}</p> : null}
      </div>
      {action}
    </div>
  );
}

export const Skeleton = ({ className = "" }: { className?: string }) => <span className={`block animate-pulse rounded-md bg-hr-track motion-reduce:animate-none ${className}`} aria-hidden />;

export function SkeletonRows({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-9 w-9 shrink-0 rounded-[10px]" /><div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-3/5" /><Skeleton className="h-3 w-2/5" /></div></div>)}
    </div>
  );
}

// ---------------------------------------------------------------- list: a table on tablets and desktops, cards on phones

export type Column<T> = {
  id: string; head: string; cell: (row: T) => ReactNode; /** Extra classes for the heading and the cells. */ className?: string;
  /** On phones: `aside` sits at the end of the card, `hide` is left out. Everything else opens with a tap. */
  phone?: "aside" | "hide";
};

type DataTableProps<T> = {
  label: string; columns: Column<T>[]; rows: T[]; keyOf: (row: T) => string;
  /** Makes the row open a page. */
  hrefOf?: (row: T) => string | undefined; openLabel?: string;
  /** Buttons for one row: the last column of the table, the bottom of the opened card. */
  actions?: (row: T) => ReactNode;
};

/** The first column names the row. */
export function DataTable<T>({ label, columns, rows, keyOf, hrefOf, openLabel = "Open", actions }: DataTableProps<T>) {
  return (
    <>
      <ul className="border-t border-hr-line md:hidden" aria-label={label}>
        {rows.map((row) => <DataCard key={keyOf(row)} row={row} columns={columns} href={hrefOf?.(row)} openLabel={openLabel} actions={actions?.(row)} />)}
      </ul>
      <div className="overflow-x-auto max-md:hidden">
        <table className="w-full border-collapse text-left text-[13px]">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr className="border-y border-hr-line bg-hr-subtle">
              {columns.map((c) => <th key={c.id} scope="col" className={`whitespace-nowrap px-4 py-2 text-[12px] font-medium text-hr-muted first:pl-5 last:pr-5 ${c.className ?? ""}`}>{c.head}</th>)}
              {actions ? <th scope="col" className="px-5 py-2"><span className="sr-only">Actions</span></th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const href = hrefOf?.(row);
              return (
                <tr key={keyOf(row)} className={`relative border-b border-hr-hairline last:border-b-0 ${href ? "transition-colors hover:bg-hr-subtle" : ""}`}>
                  {columns.map((c, i) => {
                    const cls = `px-4 py-[9px] first:pl-5 last:pr-5 ${c.className ?? ""}`;
                    if (i) return <td key={c.id} className={cls}>{c.cell(row)}</td>;
                    return (
                      <th key={c.id} scope="row" className={`${cls} font-semibold`}>
                        {href ? <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-hr-primary">{c.cell(row)}</Link> : c.cell(row)}
                      </th>
                    );
                  })}
                  {actions ? <td className="relative z-[1] px-5 py-[9px]"><div className="flex justify-end gap-2">{actions(row)}</div></td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function DataCard<T>({ row, columns, href, openLabel, actions }: { row: T; columns: Column<T>[]; href?: string; openLabel: string; actions?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [title, ...rest] = columns;
  const details = rest.filter((c) => !c.phone);
  return (
    <li className="border-b border-hr-hairline last:border-b-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-[13px] active:bg-hr-subtle focus-visible:-outline-offset-2">
        <span className="min-w-0 flex-1 font-semibold">{title.cell(row)}</span>
        {rest.filter((c) => c.phone === "aside").map((c) => <span key={c.id} className="shrink-0">{c.cell(row)}</span>)}
        <ChevronDown size={16} className={`shrink-0 text-hr-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open ? (
        <div className="bg-hr-subtle px-4 py-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
            {details.map((c) => <div key={c.id} className="min-w-0"><dt className="text-[12px] leading-4 text-hr-muted">{c.head}</dt><dd className="mt-0.5 break-words font-medium leading-5">{c.cell(row)}</dd></div>)}
          </dl>
          {href || actions ? <div className="mt-3 flex flex-wrap gap-2 [&>*]:flex-1">{actions}{href ? <Link href={href} className={buttonCls("secondary")}>{openLabel}</Link> : null}</div> : null}
        </div>
      ) : null}
    </li>
  );
}

/** Phones only: the main thing to do on a page, floating above the tab bar. */
export function FloatingAction({ href, onClick, icon: Icon, children }: { href?: string; onClick?: () => void; icon: LucideIcon; children: ReactNode }) {
  const cls = "fixed bottom-[calc(78px+env(safe-area-inset-bottom))] right-4 z-[10030] flex min-h-12 items-center gap-2 rounded-full bg-hr-primary px-5 text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(29,78,216,.35)] md:hidden";
  const inner = <><Icon size={18} aria-hidden />{children}</>;
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

// ---------------------------------------------------------------- modal, drawer and sheet

/**
 * A dialog in the middle of the screen; on phones a sheet from the bottom. `side`: a drawer from the right, a full page on phones.
 * It is a native dialog, so the browser keeps the focus inside. Escape, the back button and a tap outside close it.
 */
export function Modal({ open, onClose, title, subtitle, children, footer, side = false, wide = false }: {
  open: boolean; onClose: () => void; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; side?: boolean; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useBackToClose(open, onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    if (!dialog.open) dialog.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; dialog.close(); };
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === ref.current && onClose()}
      className={`hrms-dialog overflow-hidden bg-white p-0 text-hr-ink shadow-[0_24px_60px_rgba(16,24,40,.25)] backdrop:bg-hr-nav/50 [font-family:var(--font-inter),system-ui,sans-serif] ${side
        ? "m-0 ml-auto h-dvh max-h-none w-full max-w-none md:max-w-[440px]"
        : `m-auto w-[calc(100%-32px)] rounded-xl max-md:mb-0 max-md:w-full max-md:max-w-none max-md:rounded-b-none max-md:rounded-t-2xl ${wide ? "md:max-w-[560px]" : "md:max-w-[440px]"}`}`}>
      <div className={`flex flex-col ${side ? "h-full pt-[env(safe-area-inset-top)]" : "max-h-[90dvh]"}`}>
        {side ? null : <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-hr-field md:hidden" aria-hidden />}
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3 md:pt-4">
          <div className="min-w-0"><h2 className="text-[16px] font-semibold leading-6">{title}</h2>{subtitle ? <p className="text-[12px] leading-4 text-hr-muted">{subtitle}</p> : null}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-hr-muted hover:bg-hr-fill"><X size={18} aria-hidden /></button>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 text-[13px] leading-5 ${footer ? "pb-5" : "pb-[calc(20px+env(safe-area-inset-bottom))]"}`}>{open ? children : null}</div>
        {footer ? <footer className="flex shrink-0 justify-end gap-2 border-t border-hr-line px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 max-md:[&>*]:flex-1">{footer}</footer> : null}
      </div>
    </dialog>
  );
}
