"use client";

import { useEffect, useState } from "react";

import { SectionHeading } from "./Reveal";

const ROLES = [
  {
    key: "owner",
    role: "Founders & Owners",
    headline: "See the whole company in one glance",
    gradient: "from-[#6E2BF2] via-[#8B5CF6] to-[#C026D3]",
    points: ["Live presence across every branch", "Multi-organisation control", "Payroll-ready numbers every month"],
    metric: ["All sites", "live in one dashboard"],
  },
  {
    key: "hr",
    role: "HR Teams",
    headline: "Stop chasing registers and spreadsheets",
    gradient: "from-[#FF7A59] via-[#F43F5E] to-[#8B5CF6]",
    points: ["Auto late / half-day calculation", "Leave & regularization automation", "One-click Excel exports"],
    metric: ["0 registers", "attendance calculated for you"],
  },
  {
    key: "manager",
    role: "Managers & Team Leads",
    headline: "Approve, assign and track from anywhere",
    gradient: "from-[#C026D3] via-[#14B8A6] to-[#2EE6A8]",
    points: ["Team attendance in real time", "Approve leave & comp-off in a tap", "Assign tasks in bulk"],
    metric: ["1 tap", "to approve a request"],
  },
  {
    key: "employee",
    role: "Employees",
    headline: "Self-service that just works",
    gradient: "from-[#F5B941] via-[#FF7A59] to-[#E879F9]",
    points: ["Check in from web or Android", "See balances & history instantly", "Chat with the team inside the portal"],
    metric: ["24/7", "access to their own records"],
  },
];

const ROLE_ICONS = ["♛", "✿", "⚑", "☺"];

export default function Roles() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => (i + 1) % ROLES.length), 5000);
    return () => window.clearInterval(id);
  }, [index]);

  return (
    <section id="roles" className="relative scroll-mt-20 bg-[#FAF7FF] py-24 sm:py-32">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Built for everyone"
          title={
            <>
              Loved by owners, HR, managers <span className="lp-gradient-text">and employees</span>
            </>
          }
        />

        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ROLES.map((r, i) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setIndex(i)}
              className={`group flex items-center gap-3 rounded-2xl border p-4 text-left transition duration-300 ${
                i === index
                  ? "border-brand/40 bg-white shadow-[0_20px_40px_-20px_rgba(110,43,242,0.5)]"
                  : "border-slate-200 bg-slate-50 hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white"
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl text-white transition ${r.gradient} ${
                  i === index ? "scale-110 shadow-lg" : "opacity-80 group-hover:opacity-100"
                }`}
              >
                {ROLE_ICONS[i]}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-sm font-semibold text-ink sm:text-base">{r.role}</span>
                <span className="hidden text-xs text-slate-500 sm:block">{r.points[0]}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-8 overflow-hidden rounded-[2rem]">
          <div className="flex transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)]" style={{ transform: `translateX(-${index * 100}%)` }}>
            {ROLES.map((r) => (
              <div key={r.key} className={`relative w-full shrink-0 overflow-hidden bg-gradient-to-br ${r.gradient} p-8 text-white sm:p-12 lg:p-16`}>
                <div aria-hidden className="lp-grid absolute inset-0 opacity-20" />
                <div aria-hidden className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full border-[40px] border-white/10" />
                <div aria-hidden className="absolute -right-6 top-10 h-40 w-40 rounded-full border-[20px] border-white/10" />
                <div className="relative grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">{r.role}</p>
                    <h3 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">{r.headline}</h3>
                    <ul className="mt-8 space-y-3">
                      {r.points.map((p) => (
                        <li key={p} className="flex items-center gap-3 text-base text-white/95">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs backdrop-blur">✓</span>
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-3xl border border-white/25 bg-white/15 p-8 backdrop-blur-md">
                    <p className="font-display text-5xl font-semibold sm:text-6xl">{r.metric[0]}</p>
                    <p className="mt-2 text-white/85">{r.metric[1]}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
