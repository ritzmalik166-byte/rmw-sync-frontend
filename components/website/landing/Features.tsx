"use client";

import { useState, type ReactNode } from "react";

import { FEATURE_GROUPS } from "./data";
import Reveal, { SectionHeading } from "./Reveal";

const featureIcons = ["◉", "⌁", "◈", "✦", "⬡", "◐"];

function BentoCard({
  className = "",
  title,
  text,
  children,
  delay = 0,
}: {
  className?: string;
  title: string;
  text: string;
  children?: ReactNode;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_30px_60px_-30px_rgba(110,43,242,0.45)] sm:p-7">
        <h3 className="font-display text-lg font-semibold text-ink sm:text-xl">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
        {children ? <div className="mt-6 flex-1">{children}</div> : null}
      </div>
    </Reveal>
  );
}

export default function Features() {
  const [active, setActive] = useState(FEATURE_GROUPS[0].key);
  const group = FEATURE_GROUPS.find((g) => g.key === active) ?? FEATURE_GROUPS[0];

  return (
    <section id="features" className="relative scroll-mt-20 bg-slate-50 py-24 sm:py-32">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What it can do"
          title={
            <>
              Everything HR needs. <span className="lp-gradient-text">Nothing it doesn&apos;t.</span>
            </>
          }
          text="16+ connected modules, from biometric attendance to exit management, all sharing one employee record."
        />

        {/* Bento highlights */}
        <div className="mt-16 grid auto-rows-auto gap-5 md:grid-cols-6">
          <BentoCard
            className="md:col-span-4"
            title="Real-time biometric attendance"
            text="Punches from eSSL / eTimeTrack devices reach the cloud in seconds and are matched to employees automatically."
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ink p-4 text-xs text-white">
              {["Device", "Office agent", "RMWSync cloud", "HR dashboard"].map((n, i, arr) => (
                <div key={n} className="flex items-center gap-3">
                  <span className={`rounded-xl px-3 py-2 ${i === 2 ? "bg-gradient-to-r from-brand to-brand-2" : "bg-white/10"}`}>{n}</span>
                  {i < arr.length - 1 ? <span className="lp-flow h-0.5 w-6 rounded-full sm:w-10" /> : null}
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" title="IP-safe check-in" text="Web and app punches only from your whitelisted office networks." delay={80}>
            <div className="space-y-2">
              {[
                ["Office HQ", "103.21.x.x", true],
                ["Branch Noida", "49.36.x.x", true],
                ["Home Wi-Fi", "Blocked", false],
              ].map(([l, ip, ok]) => (
                <div key={l as string} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-medium text-ink">{l}</span>
                  <span className={ok ? "text-emerald-600" : "text-rose-500"}>{ok ? `✓ ${ip}` : `✕ ${ip}`}</span>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" title="Smart status engine" text="Late, half day, short leave: calculated, not guessed." delay={120}>
            <div className="flex flex-wrap gap-2">
              {[
                ["Present", "bg-emerald-50 text-emerald-600"],
                ["Late", "bg-amber-50 text-amber-600"],
                ["Half Day", "bg-orange-50 text-orange-600"],
                ["Short Leave", "bg-sky-50 text-sky-600"],
                ["Absent", "bg-rose-50 text-rose-600"],
              ].map(([l, c]) => (
                <span key={l} className={`rounded-full px-3 py-1 text-xs font-semibold ${c}`}>
                  {l}
                </span>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" title="3-level permissions" text="Organisation → Role → Employee, down to every action." delay={160}>
            <div className="space-y-2">
              {["Organisation", "Role", "Employee"].map((l, i) => (
                <div key={l} className="rounded-xl bg-gradient-to-r from-brand/10 to-brand-2/10 px-3 py-2 text-xs font-medium text-ink" style={{ marginLeft: i * 16 }}>
                  {l}
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" title="Android app" text="Check-in, leave and chat from every employee's pocket." delay={200}>
            <div className="mx-auto flex h-28 w-20 flex-col gap-1.5 rounded-2xl border-4 border-ink bg-white p-1.5">
              <span className="h-3 rounded bg-gradient-to-r from-brand to-brand-2" />
              <span className="h-2 rounded bg-slate-100" />
              <span className="h-2 w-2/3 rounded bg-slate-100" />
              <span className="mt-auto h-5 rounded-lg bg-emerald-400" />
            </div>
          </BentoCard>
        </div>

        {/* Full overview tabs */}
        <div className="mt-24">
          <Reveal className="text-center">
            <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Full feature overview</h3>
            <p className="mt-3 text-slate-600">Pick a category to explore every capability.</p>
          </Reveal>

          <div className="lp-scrollbar-none mt-8 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center">
            {FEATURE_GROUPS.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => setActive(g.key)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  g.key === active
                    ? "bg-ink text-white shadow-lg shadow-ink/20"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-ink hover:ring-brand/40"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <p key={`tag-${group.key}`} className="lp-fade mt-6 text-center font-display text-lg text-brand">
            {group.tagline}
          </p>

          <div key={group.key} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((f, i) => (
              <div
                key={f.title}
                className="lp-card-in group flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand/30 hover:shadow-lg hover:shadow-brand/10"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand/15 to-brand-2/15 text-lg text-brand transition group-hover:from-brand group-hover:to-brand-2 group-hover:text-white">
                  {featureIcons[i % featureIcons.length]}
                </span>
                <div>
                  <p className="font-semibold text-ink">{f.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
