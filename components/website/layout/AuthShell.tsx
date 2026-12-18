import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  eyebrow: string;
  title: ReactNode;
  subtitle: string;
  panelTitle: ReactNode;
  panelText: string;
  points: string[];
  children: ReactNode;
  footer: ReactNode;
};

/** Two-panel login/register layout in the RMW-HR navy + metallic gold identity. */
export default function AuthShell({ eyebrow, title, subtitle, panelTitle, panelText, points, children, footer }: AuthShellProps) {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div aria-hidden className="lp-dots pointer-events-none absolute inset-x-0 -top-20 -z-10 h-96" />
      <div className="lp-rise grid overflow-hidden rounded-[2rem] bg-white shadow-[0_40px_100px_-40px_rgba(8,43,77,0.45)] ring-1 ring-[#D0922A]/25 lg:grid-cols-[1fr_1.1fr]">
        {/* Brand panel */}
        <aside className="lp-metal-navy relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
          <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[36px] border-[#D0922A]/15" />
          <div aria-hidden className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full border-[40px] border-white/5" />

          <Link href="/" className="relative inline-flex items-center gap-2 font-display text-lg font-semibold">
            <span className="lp-metal-gold h-7 w-7 rounded-lg" />
            <span>
              RMW<span className="lp-gradient-text">-HR</span>
            </span>
          </Link>

          <div className="relative">
            <h2 className="font-display text-3xl font-semibold leading-tight">{panelTitle}</h2>
            <p className="mt-4 text-sm leading-6 text-white/75">{panelText}</p>
            <ul className="mt-8 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-sm text-white/90">
                  <span className="lp-metal-gold mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">✓</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-[#F2CC70]/80">Free for up to 10 employees · No card required</p>
        </aside>

        {/* Form panel */}
        <section className="relative p-8 sm:p-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D0922A]/30 bg-[#D0922A]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#875512]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D0922A]" />
            {eyebrow}
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 border-t border-slate-100 pt-6 text-sm text-slate-600">{footer}</div>
        </section>
      </div>
    </div>
  );
}
