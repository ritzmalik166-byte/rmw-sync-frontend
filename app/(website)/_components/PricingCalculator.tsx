"use client";

import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";

import { ADD_ONS, inr, monthlyPrice, PLANS, PLAN_TABLE, type AddOnKey, type PlanKey } from "../_lib/plans";
import { EnquireButton } from "./Enquiry";
import PlanCards from "./PlanCards";

const fits = (max: number | null, employees: number) => max === null || employees <= max;

export default function PricingCalculator() {
  const [yearly, setYearly] = useState(true);
  const [employees, setEmployees] = useState(40);
  const [chosen, setChosen] = useState<PlanKey | null>(null);
  const [addOns, setAddOns] = useState<AddOnKey[]>(["biometric"]);

  const recommended = PLANS.find((p) => fits(p.maxEmployees, employees)) ?? PLANS[PLANS.length - 1];
  const plan = PLANS.find((p) => p.key === chosen && fits(p.maxEmployees, employees)) ?? recommended;
  const base = monthlyPrice(plan.monthly, yearly);
  const lines = ADD_ONS.map((a) => ({ ...a, included: plan.includedAddOns.includes(a.key), price: monthlyPrice(a.monthly, yearly) }));
  const picked = lines.filter((l) => l.included || addOns.includes(l.key));
  const total = base + picked.reduce((sum, l) => sum + (l.included ? 0 : l.price), 0);
  const fullPrice = plan.monthly + picked.reduce((sum, l) => sum + (l.included ? 0 : l.monthly), 0);
  const saving = (fullPrice - total) * 12;
  const setCount = (n: number) => setEmployees(Math.max(1, Math.min(5000, n || 1)));
  const fill = Math.min(100, ((employees - 1) / 499) * 100);

  return (
    <>
      <section className="wrap pb-16 sm:pb-24">
        <PlanCards yearly={yearly} onYearlyChange={setYearly} />
      </section>

      <section id="calculator" className="band bg-[var(--tint)]">
        <div className="wrap">
          <h2 className="t-h2">Work out your price</h2>
          <p className="t-lead mt-4 max-w-2xl">Set your team size and pick the modules you need. The total updates as you go.</p>
          <div className="card mt-10 grid overflow-hidden lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-9 p-5 sm:p-9">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="employee-count" className="t-h4">Number of employees</label>
                  <input id="employee-count" type="number" min={1} max={5000} value={employees} onChange={(e) => setCount(Number(e.target.value))} className="field !w-28 text-right font-medium" />
                </div>
                <input type="range" aria-label="Number of employees" min={1} max={500} value={Math.min(500, employees)} onChange={(e) => setCount(Number(e.target.value))} className="range mt-5" style={{ background: `linear-gradient(90deg, var(--accent-2) ${fill}%, var(--line) ${fill}%)` }} />
                <div className="t-sm mt-1.5 flex justify-between"><span>1</span><span>500 or more</span></div>
              </div>

              <fieldset className="min-w-0">
                <legend className="t-h4">Plan</legend>
                <p className="t-sm">{recommended.name} is the smallest plan that fits {employees} {employees === 1 ? "employee" : "employees"}.</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {PLANS.map((p) => {
                    const ok = fits(p.maxEmployees, employees);
                    return (
                      <label key={p.key} className={`rounded-xl border px-3.5 py-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] ${plan.key === p.key ? "border-[var(--ink)] bg-[var(--tint)] ring-1 ring-[var(--ink)]" : "border-[var(--line)]"} ${ok ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}>
                        <input type="radio" name="plan" className="sr-only" disabled={!ok} checked={plan.key === p.key} onChange={() => setChosen(p.key)} />
                        <span className="t-h4 block">{p.name}</span>
                        <span className="t-sm block">{p.maxEmployees ? `Up to ${p.maxEmployees}` : "Unlimited"}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="t-h4 mb-3">Add-on modules</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {lines.map((l) => (
                    <label key={l.key} className={`flex items-start gap-3 rounded-xl border border-[var(--line)] p-3.5 ${l.included ? "bg-[var(--tint)]" : "cursor-pointer hover:border-[var(--accent)]"}`}>
                      <input
                        type="checkbox"
                        className="mt-0.5 h-5 w-5 flex-none accent-[var(--accent)]"
                        disabled={l.included}
                        checked={l.included || addOns.includes(l.key)}
                        onChange={() => setAddOns((prev) => (prev.includes(l.key) ? prev.filter((k) => k !== l.key) : [...prev, l.key]))}
                      />
                      <span className="min-w-0">
                        <span className="t-h4 block">{l.name}</span>
                        <span className="t-sm block">{l.text}</span>
                        <span className={`t-sm mt-1 block font-medium ${l.included ? "text-emerald-700" : "text-[var(--ink)]"}`}>{l.included ? `Included in ${plan.name}` : `${inr(l.price)} per month`}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="on-dark flex flex-col night p-5 sm:p-9">
              <h3 className="t-h3">Your estimate</h3>
              <dl className="t-sm mt-5 space-y-3">
                <div className="flex justify-between gap-4"><dt>{plan.name} plan, {employees} {employees === 1 ? "employee" : "employees"}</dt><dd className="font-medium text-white">{base === 0 ? "Free" : inr(base)}</dd></div>
                {picked.map((l) => (
                  <div key={l.key} className="flex justify-between gap-4"><dt>{l.name}</dt><dd className="font-medium text-white">{l.included ? "Included" : inr(l.price)}</dd></div>
                ))}
              </dl>
              <div className="mt-6 border-t border-white/20 pt-6" aria-live="polite">
                <p className="flex items-baseline gap-2"><span className="t-h1">{total === 0 ? "Free" : inr(total)}</span>{total ? <span>per month</span> : null}</p>
                {total ? <p className="t-sm mt-1">{inr(total * 12)} a year{yearly ? ", billed yearly" : ", billed monthly"}</p> : null}
                {saving > 0 ? <p className="t-sm mt-3 font-medium text-[var(--sun)]">You save {inr(saving)} a year by paying yearly</p> : null}
              </div>
              <div className="mt-8 grid gap-3 lg:mt-auto lg:pt-8">
                <Link href={`/register?plan=${plan.key}`} className="btn btn-sun">Continue with {plan.name}</Link>
                <EnquireButton topic="Pricing and plans" className="btn btn-ghost-dark">Talk about pricing</EnquireButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2 className="t-h2">Compare the plans</h2>
          <div className="card relative mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label="Plan comparison table">
            <table className="w-full min-w-[44rem] border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)]">
                  <th scope="col" className="t-h4 sticky left-0 bg-white px-5 py-4 text-left">Feature</th>
                  {PLANS.map((p) => <th key={p.key} scope="col" className="t-h4 px-4 py-4">{p.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {PLAN_TABLE.map((g) => (
                  <Fragment key={g.group}>
                    <tr className="bg-[var(--tint)]"><th scope="colgroup" colSpan={5} className="t-sm px-5 py-2.5 text-left font-medium text-[var(--ink)]"><span className="sticky left-5">{g.group}</span></th></tr>
                    {g.rows.map((r) => (
                      <tr key={r.label} className="border-t border-[var(--line)]">
                        <th scope="row" className="t-sm sticky left-0 max-w-44 bg-white px-5 py-3.5 text-left font-medium sm:max-w-none">{r.label}</th>
                        {r.values.map((v, i) => (
                          <td key={i} className="t-sm px-4 py-3.5 text-center">
                            {v === true ? <><Check className="mx-auto h-5 w-5 text-emerald-700" aria-hidden /><span className="sr-only">Included</span></> : v === false ? <><Minus className="mx-auto h-4 w-4 text-slate-400" aria-hidden /><span className="sr-only">Not included</span></> : v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
