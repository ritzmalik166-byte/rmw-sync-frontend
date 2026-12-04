import Link from "next/link";

import { HERO_STATS, INDUSTRIES } from "./data";
import { Avatar, DashboardMock, FloatCard } from "./Mockups";
import { CountUp } from "./Reveal";

/* Hero uses CSS-only entrance animations (lp-rise) so it is visible even before JS hydrates. */
export default function Hero() {
  return (
    <section id="home" className="relative isolate overflow-hidden bg-white pb-16 pt-32 sm:pt-36 lg:pb-20">
      {/* soft light background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="lp-dots absolute inset-0 opacity-60" />
        <div className="lp-blob absolute -left-40 -top-20 h-[30rem] w-[30rem] rounded-full bg-brand/15 blur-3xl" />
        <div className="lp-blob lp-blob-delay absolute -right-32 top-24 h-[32rem] w-[32rem] rounded-full bg-brand-2/15 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-white" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:px-8">
        <div>
          <span className="lp-rise inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 py-1 pl-1 pr-3 text-xs font-medium text-ink">
            <span className="rounded-full bg-gradient-to-r from-brand to-brand-2 px-2 py-0.5 font-semibold text-white">New</span>
            Biometric live sync &amp; Android app are here →
          </span>
          <h1 className="lp-rise mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl xl:text-[4.1rem]" style={{ animationDelay: "80ms" }}>
            Attendance, leave &amp; HR, <span className="lp-gradient-text">finally in sync.</span>
          </h1>
          <p className="lp-rise mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg" style={{ animationDelay: "160ms" }}>
            RMWSync connects your biometric machines, your people and your policies in one HR suite. From first punch to
            final settlement, everything is automatic, accurate and audit-ready.
          </p>
          <div className="lp-rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "240ms" }}>
            <Link
              href="/register?plan=basic"
              className="lp-shine group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-brand to-brand-2 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_40px_-12px_rgba(110,43,242,0.8)] transition hover:-translate-y-0.5"
            >
              Start a free account
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              Book a demo
            </a>
          </div>
          <div className="lp-rise mt-8 flex items-center gap-4 text-sm text-slate-500" style={{ animationDelay: "320ms" }}>
            <div className="flex -space-x-2">
              {["Aarav Mehta", "Diya Sharma", "Kabir Singh", "Meera Iyer"].map((n, i) => (
                <span key={n} className="rounded-full ring-2 ring-white">
                  <Avatar name={n} i={i} size={32} />
                </span>
              ))}
            </div>
            <p>Free for up to 10 employees · No credit card</p>
          </div>
        </div>

        <div className="lp-rise-zoom relative" style={{ animationDelay: "200ms" }}>
          <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand/20 via-brand-2/10 to-transparent blur-2xl" />
          <div className="lp-float-slow relative">
            <DashboardMock />
          </div>
          <FloatCard className="lp-float absolute -left-4 top-16 hidden w-52 text-ink sm:block lg:-left-12">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">☝</span>
              <div>
                <p className="text-[11px] font-semibold">Biometric punch</p>
                <p className="text-[10px] text-slate-500">Aarav checked in · 09:12</p>
              </div>
            </div>
          </FloatCard>
          <FloatCard className="lp-float lp-float-delay absolute -bottom-6 right-2 hidden w-56 text-ink sm:block lg:-right-8">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">✓</span>
              <div className="flex-1">
                <p className="text-[11px] font-semibold">Leave approved</p>
                <p className="text-[10px] text-slate-500">Diya · Casual · 08–09 Dec</p>
              </div>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
              <div className="lp-grow h-full w-2/3 rounded-full bg-gradient-to-r from-brand to-brand-2" />
            </div>
          </FloatCard>
        </div>
      </div>

      {/* stats band */}
      <div className="mx-auto mt-20 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-y-8 rounded-3xl bg-gradient-to-r from-[#F6F0FF] via-white to-[#FDF0FB] px-4 py-8 ring-1 ring-brand/10 md:grid-cols-4 md:divide-x md:divide-brand/10">
          {HERO_STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-display text-3xl font-semibold text-ink sm:text-4xl">
                <CountUp value={s.value} />
                <span className="lp-gradient-text">{s.suffix}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* industries marquee */}
      <div className="mt-14">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Built for every kind of workplace</p>
        <div className="lp-marquee-mask mt-6 overflow-hidden">
          <div className="lp-marquee flex w-max gap-4">
            {[...INDUSTRIES, ...INDUSTRIES].map((name, i) => (
              <span key={`${name}-${i}`} className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-5 py-2 text-sm text-slate-600 shadow-sm">
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
