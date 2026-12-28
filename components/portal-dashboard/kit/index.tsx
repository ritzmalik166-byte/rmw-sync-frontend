"use client";

import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";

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

export function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-11 w-full rounded-lg border border-hr-field bg-white px-3 text-[13px] text-hr-ink outline-none transition-colors placeholder:text-hr-muted focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 ${className}`} {...rest} />;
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

// ---------------------------------------------------------------- table

export type Column<T> = { id: string; head: string; cell: (row: T) => ReactNode; /** Extra classes for the heading and the cells, such as `max-sm:hidden`. */ className?: string };

/** The first column names the row. `hrefOf` makes the whole row open a page. */
export function DataTable<T>({ label, columns, rows, keyOf, hrefOf }: { label: string; columns: Column<T>[]; rows: T[]; keyOf: (row: T) => string; hrefOf?: (row: T) => string | undefined }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr className="border-y border-hr-line bg-hr-subtle">
            {columns.map((c) => <th key={c.id} scope="col" className={`whitespace-nowrap px-4 py-2 text-[12px] font-medium text-hr-muted first:pl-5 last:pr-5 ${c.className ?? ""}`}>{c.head}</th>)}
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
                    <th key={c.id} scope="row" className={`${cls} max-w-0 font-semibold sm:max-w-none`}>
                      {href ? <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-hr-primary">{c.cell(row)}</Link> : c.cell(row)}
                    </th>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------- modal and drawer

/** A native dialog: the browser keeps the focus inside, and Escape closes it. `side`: a drawer from the right. */
export function Modal({ open, onClose, title, children, footer, side = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    else if (!open && dialog?.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className={`bg-white p-0 text-hr-ink shadow-[0_24px_60px_rgba(16,24,40,.25)] backdrop:bg-hr-nav/50 [font-family:var(--font-inter),system-ui,sans-serif] ${side ? "ml-auto mr-0 h-dvh max-h-none w-full max-w-[440px]" : "m-auto w-[calc(100%-32px)] max-w-[420px] rounded-xl"}`}>
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 px-5 pt-4">
          <h2 className="text-[16px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-9 w-9 items-center justify-center rounded-lg text-hr-muted hover:bg-hr-fill"><X size={18} aria-hidden /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-1.5 text-[13px] leading-5 text-hr-muted">{children}</div>
        {footer ? <footer className="flex justify-end gap-2 border-t border-hr-line px-5 py-3">{footer}</footer> : null}
      </div>
    </dialog>
  );
}
