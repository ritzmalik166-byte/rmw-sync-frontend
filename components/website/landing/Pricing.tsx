"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ADD_ONS, PLANS, PLAN_TABLE, YEARLY_DISCOUNT, type AddOnKey, type Plan, type PlanKey } from "./data";
import Reveal, { SectionHeading } from "./Reveal";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function effectiveMonthly(price: number, yearly: boolean) {
  return yearly ? Math.round(price * (1 - YEARLY_DISCOUNT)) : price;
}

function recommendedPlan(employees: number): Plan {
  return PLANS.find((p) => p.maxEmployees === null || employees <= p.maxEmployees) ?? PLANS[PLANS.length - 1];
}

function Cell({ value }: { value: boolean | string }) {
  if (value === true) return <span className="text-lg font-bold text-brand">✓</span>;
  if (value === false) return <span className="text-slate-300">—</span>;
  return <span className="text-xs font-medium text-slate-600">{value}</span>;
}

export default function Pricing() {
  const [yearly, setYearly] = useState(true);
  const [employees, setEmployees] = useState(40);
  const [planOverride, setPlanOverride] = useState<PlanKey | null>(null);
  const [addOns, setAddOns] = useState<AddOnKey[]>(["biometric"]);
  const [showTable, setShowTable] = useState(false);

  const autoPlan = recommendedPlan(employees);
  const overridePlan = planOverride ? PLANS.find((p) => p.key === planOverride) : undefined;
  // An override is only valid if that plan can hold the chosen headcount.
  const plan =
    overridePlan && (overridePlan.maxEmployees === null || employees <= overridePlan.maxEmployees) ? overridePlan : autoPlan;

  const quote = useMemo(() => {
    const base = effectiveMonthly(plan.monthly, yearly);
    const lines = ADD_ONS.filter((a) => addOns.includes(a.key)).map((a) => {
      const included = plan.includedAddOns.includes(a.key);
      return { ...a, included, price: included ? 0 : effectiveMonthly(a.monthly, yearly) };
    });
    const perMonth = base + lines.reduce((sum, l) => sum + l.price, 0);
    const fullMonthly = plan.monthly + lines.reduce((s, l) => s + (l.included ? 0 : l.monthly), 0);
    return {
      base,
      lines,
      perMonth,
      perYear: perMonth * 12,
      savingsYear: yearly ? (fullMonthly - perMonth) * 12 : 0,
      perEmployee: employees > 0 ? perMonth / employees : 0,
    };
  }, [plan, addOns, yearly, employees]);

  const toggleAddOn = (key: AddOnKey) =>
    setAddOns((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const sliderPct = ((employees - 1) / (1000 - 1)) * 100;

  return (
    <section id="pricing" className="relative scroll-mt-20 overflow-hidden bg-slate-50 py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-gradient-to-b from-brand/15 to-transparent blur-3xl" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Pricing"
          title={
            <>
              Simple plans. <span className="lp-gradient-text">Fully customisable.</span>
            </>
          }
          text="Start free, pick the plan that fits your headcount, and switch on only the modules you need. Pay in rupees, no hidden fees."
        />

        {/* billing toggle */}
        <Reveal className="mt-10 flex justify-center">
          <div className="relative inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200">
            <span
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-ink transition-transform duration-300 ${yearly ? "translate-x-full" : "translate-x-0"}`}
            />
            <button type="button" onClick={() => setYearly(false)} className={`relative z-10 w-32 rounded-full py-2 text-sm font-semibold transition ${!yearly ? "text-white" : "text-slate-600"}`}>
              Monthly
            </button>
            <button type="button" onClick={() => setYearly(true)} className={`relative z-10 w-32 rounded-full py-2 text-sm font-semibold transition ${yearly ? "text-white" : "text-slate-600"}`}>
              Yearly <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${yearly ? "bg-mint text-ink" : "bg-mint/20 text-emerald-700"}`}>−{YEARLY_DISCOUNT * 100}%</span>
            </button>
          </div>
        </Reveal>

        {/* plan cards */}
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((p, i) => {
            const price = effectiveMonthly(p.monthly, yearly);
            const selected = plan.key === p.key;
            return (
              <Reveal key={p.key} delay={i * 80}>
                <div
                  className={`relative flex h-full flex-col rounded-3xl p-7 transition duration-300 hover:-translate-y-1 ${
                    p.highlight
                      ? "lp-border-glow bg-ink text-white shadow-[0_40px_80px_-30px_rgba(110,43,242,0.6)]"
                      : "bg-white text-ink ring-1 ring-slate-200 hover:shadow-xl"
                  }`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-brand to-brand-2 px-3 py-1 text-xs font-semibold text-white shadow-lg">
                      Most popular
                    </span>
                  ) : null}
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                    {selected ? (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.highlight ? "bg-white/10 text-fuchsia-300" : "bg-brand/10 text-brand"}`}>
                        In your quote
                      </span>
                    ) : null}
                  </div>
                  <p className={`mt-2 text-sm ${p.highlight ? "text-slate-300" : "text-slate-500"}`}>{p.blurb}</p>
                  <div className="mt-6 flex items-end gap-1">
                    <span className="font-display text-4xl font-semibold">{price === 0 ? "Free" : inr(price)}</span>
                    {price > 0 ? <span className={`pb-1 text-sm ${p.highlight ? "text-slate-400" : "text-slate-500"}`}>/month</span> : null}
                  </div>
                  <p className={`mt-1 h-4 text-xs ${p.highlight ? "text-slate-400" : "text-slate-400"}`}>
                    {price > 0 && yearly ? `${inr(price * 12)} billed yearly` : price > 0 ? "Billed monthly" : "Free forever"}
                  </p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {p.includes.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] ${p.highlight ? "bg-fuchsia-300 text-ink" : "bg-brand/10 text-brand"}`}>✓</span>
                        <span className={p.highlight ? "text-slate-200" : "text-slate-600"}>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/register?plan=${p.key}`}
                    className={`mt-8 inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition ${
                      p.highlight
                        ? "bg-gradient-to-r from-brand to-brand-2 text-white hover:opacity-90"
                        : "bg-ink text-white hover:bg-brand"
                    }`}
                  >
                    {p.monthly === 0 ? "Start for free" : `Choose ${p.name}`}
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* configurator */}
        <Reveal className="mt-20">
          <div className="overflow-hidden rounded-[2rem] bg-white shadow-[0_40px_100px_-40px_rgba(16,12,60,0.35)] ring-1 ring-slate-200">
            <div className="grid lg:grid-cols-[1.35fr_1fr]">
              <div className="p-6 sm:p-10">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Build your plan</span>
                <h3 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">Customise RMWSync for your team</h3>

                {/* employees */}
                <div className="mt-8">
                  <div className="flex items-end justify-between">
                    <label htmlFor="lp-employees" className="text-sm font-semibold text-ink">
                      How many employees?
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={employees}
                        onChange={(e) => setEmployees(Math.max(1, Math.min(5000, Number(e.target.value) || 1)))}
                        className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 text-right font-display text-lg font-semibold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                  </div>
                  <input
                    id="lp-employees"
                    type="range"
                    min={1}
                    max={1000}
                    value={Math.min(employees, 1000)}
                    onChange={(e) => setEmployees(Number(e.target.value))}
                    className="lp-range mt-4 w-full"
                    style={{ background: `linear-gradient(90deg, #6E2BF2, #C026D3) 0 0 / ${Math.min(100, sliderPct)}% 100% no-repeat, #E2E8F0` }}
                  />
                  <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                    <span>1</span>
                    <span>10</span>
                    <span>50</span>
                    <span>200</span>
                    <span>1000+</span>
                  </div>
                </div>

                {/* plan chips */}
                <div className="mt-8">
                  <p className="text-sm font-semibold text-ink">Plan</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PLANS.map((p) => {
                      const fits = p.maxEmployees === null || employees <= p.maxEmployees;
                      const isActive = plan.key === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          disabled={!fits}
                          onClick={() => setPlanOverride(p.key)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            isActive
                              ? "border-brand bg-brand/5 ring-2 ring-brand/20"
                              : fits
                                ? "border-slate-200 hover:border-brand/40"
                                : "cursor-not-allowed border-slate-100 opacity-40"
                          }`}
                        >
                          <p className="text-sm font-semibold text-ink">{p.name}</p>
                          <p className="text-[11px] text-slate-500">{p.maxEmployees ? `Up to ${p.maxEmployees}` : "Unlimited"}</p>
                        </button>
                      );
                    })}
                  </div>
                  {planOverride === null || plan.key === autoPlan.key ? (
                    <p className="mt-2 text-xs text-slate-400">Recommended for {employees} employees: <b className="text-brand">{autoPlan.name}</b></p>
                  ) : null}
                </div>

                {/* add-ons */}
                <div className="mt-8">
                  <p className="text-sm font-semibold text-ink">Add-on modules</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {ADD_ONS.map((a) => {
                      const included = plan.includedAddOns.includes(a.key);
                      const on = included || addOns.includes(a.key);
                      return (
                        <button
                          key={a.key}
                          type="button"
                          disabled={included}
                          onClick={() => toggleAddOn(a.key)}
                          className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                            on ? "border-brand/40 bg-brand/[0.04]" : "border-slate-200 hover:border-brand/30"
                          } ${included ? "cursor-default" : ""}`}
                        >
                          <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? "bg-gradient-to-r from-brand to-brand-2" : "bg-slate-200"}`}>
                            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink">{a.name}</span>
                            <span className="block truncate text-[11px] text-slate-500">{a.text}</span>
                          </span>
                          <span className={`shrink-0 text-xs font-semibold ${included ? "text-emerald-600" : "text-slate-500"}`}>
                            {included ? "Included" : `+${inr(effectiveMonthly(a.monthly, yearly))}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* summary */}
              <div className="relative overflow-hidden bg-ink p-6 text-white sm:p-10">
                <div className="lp-blob absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/40 blur-3xl" />
                <div className="relative">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fuchsia-300">Your estimate</p>
                  <div className="mt-6 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-300">
                        {plan.name} plan · {employees} employees
                      </span>
                      <span className="font-semibold">{quote.base === 0 ? "Free" : inr(quote.base)}</span>
                    </div>
                    {quote.lines.map((l) => (
                      <div key={l.key} className="flex justify-between">
                        <span className="text-slate-300">{l.name}</span>
                        <span className={l.included ? "text-mint" : "font-semibold"}>{l.included ? "Included" : inr(l.price)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="my-6 h-px bg-white/10" />
                  <p className="text-sm text-slate-400">Total per month</p>
                  <p key={quote.perMonth} className="lp-fade font-display text-5xl font-semibold">
                    {quote.perMonth === 0 ? "Free" : inr(quote.perMonth)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/5 p-3">
                      <p className="text-slate-400">Per employee</p>
                      <p className="mt-1 text-base font-semibold">{inr(quote.perEmployee)}/mo</p>
                    </div>
                    <div className="rounded-xl bg-white/5 p-3">
                      <p className="text-slate-400">{yearly ? "Billed yearly" : "Per year"}</p>
                      <p className="mt-1 text-base font-semibold">{inr(quote.perYear)}</p>
                    </div>
                  </div>
                  {quote.savingsYear > 0 ? (
                    <p className="mt-4 rounded-xl bg-mint/15 px-3 py-2 text-xs font-semibold text-mint">
                      You save {inr(quote.savingsYear)} a year with yearly billing
                    </p>
                  ) : null}
                  <Link
                    href={`/register?plan=${plan.key}`}
                    className="lp-shine relative mt-8 flex w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-brand to-brand-2 px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    Get started with {plan.name} →
                  </Link>
                  <a href="#contact" className="mt-3 block text-center text-xs text-slate-400 underline-offset-4 hover:text-white hover:underline">
                    Need 1,000+ seats or on-premise hosting? Talk to sales
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* compare table */}
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-slate-200 transition hover:ring-brand/40"
          >
            {showTable ? "Hide" : "Compare"} all plan features
            <span className={`transition-transform ${showTable ? "rotate-180" : ""}`}>⌄</span>
          </button>
        </div>
        {showTable ? (
          <div className="lp-fade mt-8 overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-5 text-sm font-semibold text-slate-500">Features</th>
                  {PLANS.map((p) => (
                    <th key={p.key} className="px-4 py-5 text-center">
                      <p className={`font-display text-base font-semibold ${p.highlight ? "text-brand" : "text-ink"}`}>{p.name}</p>
                      <p className="text-xs font-normal text-slate-400">
                        {p.monthly === 0 ? "Free" : `${inr(effectiveMonthly(p.monthly, yearly))}/mo`}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PLAN_TABLE.map((g) => (
                  <PlanGroup key={g.group} group={g} />
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function PlanGroup({ group }: { group: (typeof PLAN_TABLE)[number] }) {
  return (
    <>
      <tr className="bg-slate-50">
        <td colSpan={5} className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
          {group.group}
        </td>
      </tr>
      {group.rows.map((r) => (
        <tr key={r.label} className="border-t border-slate-100">
          <td className="px-6 py-3.5 text-sm text-ink">{r.label}</td>
          {r.values.map((v, i) => (
            <td key={i} className={`px-4 py-3.5 text-center ${i === 2 ? "bg-brand/[0.03]" : ""}`}>
              <Cell value={v} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
