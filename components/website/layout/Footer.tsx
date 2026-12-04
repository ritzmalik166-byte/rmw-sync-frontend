import Link from "next/link";

import { NAV_SECTIONS } from "@/components/website/landing/data";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Product tour", href: "/#tour" },
      { label: "Why RMWSync", href: "/#compare" },
      { label: "Pricing", href: "/#pricing" },
    ],
  },
  {
    title: "Modules",
    links: [
      { label: "Biometric attendance", href: "/#features" },
      { label: "Leave & regularization", href: "/#features" },
      { label: "Payroll inputs", href: "/#features" },
      { label: "Exit management", href: "/#features" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/#about" },
      { label: "FAQ", href: "/#faq" },
      { label: "Contact", href: "/#contact" },
      { label: "Login", href: "/login" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#05071A] text-slate-400">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.4fr_2fr] lg:px-8">
        <div>
          <Link href="/#home" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-2 font-display font-bold text-white">R</span>
            <span className="font-display text-lg font-semibold text-white">
              RMW<span className="lp-gradient-text">Sync</span>
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-6">
            The connected HR &amp; attendance suite. Biometric sync, leave, tasks, chat, payroll inputs and exits in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {NAV_SECTIONS.slice(0, 4).map((s) => (
              <a key={s.id} href={`/#${s.id}`} className="rounded-full border border-white/10 px-3 py-1 text-xs transition hover:border-brand-2 hover:text-white">
                {s.label}
              </a>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((c) => (
            <div key={c.title}>
              <p className="font-display text-sm font-semibold text-white">{c.title}</p>
              <ul className="mt-4 space-y-3 text-sm">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("/#") ? (
                      <a href={l.href} className="transition hover:text-white">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="transition hover:text-white">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} RMWSync. All rights reserved.</p>
          <p>Made in India · Hosted securely</p>
        </div>
      </div>
      <p aria-hidden className="pointer-events-none select-none text-center font-display text-[18vw] font-bold leading-none tracking-tighter text-white/[0.03]">
        RMWSync
      </p>
    </footer>
  );
}
