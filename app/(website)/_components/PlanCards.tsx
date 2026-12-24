"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { inr, monthlyPrice, PLANS, YEARLY_DISCOUNT } from "../_lib/plans";

export function BillingToggle({ yearly, onChange }: { yearly: boolean; onChange: (yearly: boolean) => void }) {
  return (
    <div role="group" aria-label="Billing period" className="inline-flex rounded-xl border border-[var(--line)] bg-white p-1">
      {[false, true].map((v) => (
        <button key={String(v)} type="button" aria-pressed={yearly === v} onClick={() => onChange(v)} className={`t-sm min-h-11 rounded-lg px-4 font-medium transition-colors ${yearly === v ? "night text-white" : "text-[var(--ink)]"}`}>
          {v ? `Yearly, save ${YEARLY_DISCOUNT * 100}%` : "Monthly"}
        </button>
      ))}
    </div>
  );
}

export default function PlanCards(props: { yearly?: boolean; onYearlyChange?: (yearly: boolean) => void }) {
  const [own, setOwn] = useState(true);
  const yearly = props.yearly ?? own;

  return (
    <div className="mt-8">
      <BillingToggle yearly={yearly} onChange={props.onYearlyChange ?? setOwn} />
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => {
          const price = monthlyPrice(p.monthly, yearly);
          return (
            <article key={p.key} className={`flex flex-col rounded-2xl p-6 ${p.highlight ? "on-dark night" : "card"}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="t-h3">{p.name}</h3>
                {p.highlight ? <span className="t-sm rounded-md bg-[var(--sun)] px-2 font-medium text-[var(--ink-deep)]">All-round choice</span> : null}
              </div>
              <p className="t-sm mt-2 min-h-11">{p.blurb}</p>
              <p className="mt-5 flex items-baseline gap-1.5"><span className="t-h1">{price === 0 ? "Free" : inr(price)}</span>{price ? <span className="t-sm">per month</span> : null}</p>
              <p className="t-sm">{price === 0 ? "No card needed" : yearly ? `${inr(price * 12)} billed yearly` : "Billed monthly"}</p>
              <ul className="t-sm mb-7 mt-5 space-y-2.5">
                {p.includes.map((f) => (
                  <li key={f} className="flex gap-2.5"><Check className={`mt-0.5 h-4 w-4 flex-none ${p.highlight ? "text-[var(--sun)]" : "text-emerald-700"}`} aria-hidden />{f}</li>
                ))}
              </ul>
              <Link href={`/register?plan=${p.key}`} className={`btn mt-auto ${p.highlight ? "btn-sun" : "btn-outline"}`}>{p.monthly === 0 ? "Create free account" : `Choose ${p.name}`}</Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
