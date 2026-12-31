"use client";

import type { ReactNode } from "react";
import {
  FaBuilding, FaCalculator, FaChevronDown, FaCircleQuestion, FaHandHoldingDollar, FaLandmark, FaPiggyBank, FaReceipt, FaScissors, FaShieldHeart, FaUser,
  FaUserCheck, FaUserTie, FaWallet,
} from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { T, smallIcon } from "@/components/portal-dashboard/my-salary/salaryUi";
import { type SalaryMonth, type SalaryOverview, fmtDays, inr, pfLimitText } from "@/services/payroll";

/** Government rules quoted on this tab. Update them here, with the date, when the law changes. */
const LAW = {
  checked: "December 2026",
  pfLimit: 25000, pfLimitFrom: "17 September 2026",
  pfInterest: "8.25%", pfInterestYear: "2025–26",
  esiLimit: 21000,
  taxFreeSalary: "₹12.75 lakh",
};

const cell = "rounded-xl border border-hr-line bg-white p-3";
const body = "text-[12px] leading-[19px] text-hr-text";
const heading = "text-[13px] font-semibold leading-5 text-hr-ink";

function Icon({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${tone}`} aria-hidden>{children}</span>;
}

/** Explains each cut from the salary: why it is made, how it is worked out and who it applies to. */
export default function SalaryGuide({ slip: s, overview }: { slip: SalaryMonth | null; overview: SalaryOverview }) {
  const r = { ...overview.rates, ...(s?.calc?.rates ?? {}) };
  const mine = Number(r.pf_employee_rate), employer = Number(r.pf_employer_rate), pension = Number(r.eps_rate);
  const toPf = Number((employer - pension).toFixed(2));
  const limit = Number(overview.rates.pf_wage_ceiling);
  const wages = s ? s.earned_basic + s.earned_medical + s.earned_special : 0;
  const structure = s?.calc?.structure ?? overview.structure;
  const capped = structure?.pf_wage_mode !== "actual";

  const cuts: { icon: ReactNode; tone: string; name: string; amount: number; goes: string; tag: string; why: string }[] = [
    { icon: <FaScissors />, tone: T.red, name: "Loss of pay", amount: s?.lop_amount ?? 0, goes: "Not earned", tag: T.red, why: s?.lop_days ? `${fmtDays(s.lop_days)} unpaid days${s.sandwich_days ? `, ${fmtDays(s.sandwich_days)} of them from the sandwich policy` : ""}. This is a company rule, not a government cut.` : "For unpaid absence, half days and late marks. A company rule, not a government cut." },
    { icon: <FaPiggyBank />, tone: T.orange, name: "Provident fund (PF)", amount: s?.employee_pf ?? 0, goes: "Still yours", tag: T.green, why: "Your retirement savings, held in your own PF account." },
    { icon: <FaShieldHeart />, tone: T.purple, name: "ESI", amount: s?.esi_employee ?? 0, goes: "Health cover", tag: T.blue, why: "Medical care and sick pay for lower salaries." },
    ...(r.pt_enabled || s?.professional_tax ? [{ icon: <FaLandmark />, tone: T.blue, name: "Professional tax", amount: s?.professional_tax ?? 0, goes: "State government", tag: T.yellow, why: "A small state tax on salaries." }] : []),
    ...(r.tds_enabled || s?.tds ? [{ icon: <FaReceipt />, tone: T.yellow, name: "Income tax (TDS)", amount: s?.tds ?? 0, goes: "Central government", tag: T.yellow, why: "Your yearly income tax, paid in monthly parts." }] : []),
  ];

  const who: { icon: ReactNode; tone: string; name: string; rule: string; you: string | null }[] = [
    { icon: <FaPiggyBank />, tone: T.orange, name: "Provident fund", rule: `Compulsory if PF wages are up to ${inr(LAW.pfLimit)} a month (since ${LAW.pfLimitFrom}). Above that it is optional for new members; existing members normally continue. Applies to companies with 20 or more people.`, you: s ? (s.pf_wages ? "PF is deducted from your pay" : `No PF in ${s.period_label}`) : null },
    { icon: <FaUserCheck />, tone: T.purple, name: "Pension (EPS)", rule: "Paid from your employer's share, so nothing extra is cut from you. A monthly pension needs 10 years of service and starts at 58, or from 50 at a lower amount.", you: s ? (s.employer_eps ? "Your employer pays into your pension" : `No pension payment in ${s.period_label}`) : null },
    { icon: <FaShieldHeart />, tone: T.red, name: "ESI", rule: `For wages (basic and special allowance) up to ${inr(LAW.esiLimit)} a month. You pay ${Number(r.esi_employee_rate)}% and your employer pays ${Number(r.esi_employer_rate)}%.`, you: s ? (s.calc?.esi_applicable ? "ESI applies to you" : "ESI does not apply to you") : null },
    ...(r.tds_enabled || s?.tds ? [{ icon: <FaReceipt />, tone: T.yellow, name: "Income tax", rule: `Under the new tax regime, a salary of up to about ${LAW.taxFreeSalary} a year has no income tax.`, you: s ? (s.tds ? "Tax is deducted from your pay" : `No income tax in ${s.period_label}`) : null }] : []),
  ];

  const parts = [
    { icon: <FaUser />, tone: "bg-hr-late-soft", fg: "text-hr-late-ink", from: "From your salary", rate: mine, to: "Your PF account", value: s?.employee_pf },
    { icon: <FaUserTie />, tone: "bg-hr-half-soft", fg: "text-hr-primary", from: "From your employer", rate: toPf, to: "Your PF account", value: s?.employer_epf },
    { icon: <FaBuilding />, tone: "bg-hr-fill", fg: "text-hr-primary", from: "From your employer", rate: pension, to: "Your pension fund", value: s?.employer_eps },
  ];

  const questions: [string, string][] = [
    ["Is PF money gone?", "No. Your share, your employer's PF share and the interest all belong to you. You can see them in your EPFO passbook."],
    ["Can I stop PF?", "Usually not while you work here, once you are a member. HR can tell you what applies to you."],
    ["Why does my PF change some months?", "PF is worked out on the basic pay and special allowance you earned. Unpaid days lower them, so PF can be lower too. The limit also rose from ₹15,000 to ₹25,000 on 17 September 2026."],
    ["What is a UAN?", "Your Universal Account Number. It stays the same for life and links the PF accounts from all your jobs."],
    ["Can I take PF out while working?", "Yes, for needs such as illness, education, marriage or a house, after 12 months of membership. 25% of the balance has to stay in the account."],
    ["What happens when I leave my job?", "Move your PF to the new employer with the same UAN. If you stay out of PF-covered work for 12 months, you can take the full amount. Withdrawing before 5 years of service can be taxed."],
  ];

  return (
    <div className="grid items-stretch gap-[14px] min-[1400px]:grid-cols-2">
      <HomeCard icon={<FaWallet />} iconClassName={`${T.purple} ${smallIcon}`} title="Why your pay is less than your fixed salary" subtitle={s ? s.period_label : "The cuts a payslip can have"}>
        <ul className="divide-y divide-hr-line">
          {cuts.map((c) => (
            <li key={c.name} className="flex items-start gap-3 py-2.5">
              <Icon tone={c.tone}>{c.icon}</Icon>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className={heading}>{c.name}</span><span className={`rounded-md px-1.5 text-[11px] font-medium leading-5 ${c.tag}`}>{c.goes}</span></p>
                <p className={body}>{c.why}</p>
              </div>
              {s ? <span className="shrink-0 text-[13px] font-medium leading-5 tabular-nums">{c.amount ? `− ${inr(c.amount)}` : "Nil"}</span> : null}
            </li>
          ))}
        </ul>
        {s ? (
          <p className="mt-1 flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-3.5 py-2.5 text-[12.5px] leading-5">
            <span><span className="font-semibold">Take-home</span><span className="block text-[11.5px] leading-[18px] text-hr-text">From a fixed salary of {inr(s.fixed_gross)}</span></span>
            <span className="text-[14px] font-medium tabular-nums">{inr(s.net_pay)}</span>
          </p>
        ) : null}
      </HomeCard>

      <HomeCard icon={<FaPiggyBank />} iconClassName={`${T.orange} ${smallIcon}`} title="Why the government asks for PF" subtitle="It is saving, not a tax">
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {([
            [<FaHandHoldingDollar key="i" />, T.green, "Money for later", "PF builds savings for retirement, or for a time without work."],
            [<FaUserTie key="i" />, T.blue, "Your employer adds too", `You save ${mine}% and your employer pays another ${employer}%.`],
            [<FaCalculator key="i" />, T.purple, "It earns interest", `The PF rate for ${LAW.pfInterestYear} is ${LAW.pfInterest}. The government sets it every year.`],
            [<FaShieldHeart key="i" />, T.red, "It protects your family", "PF membership also brings a pension and life insurance."],
          ] as [ReactNode, string, string, string][]).map(([icon, tone, title, text]) => (
            <li key={title} className={`flex gap-3 ${cell}`}><Icon tone={tone}>{icon}</Icon><p className={`min-w-0 ${body}`}><b className={`block ${heading}`}>{title}</b>{text}</p></li>
          ))}
        </ul>
        <p className={`mt-3 rounded-xl bg-hr-fill px-3.5 py-2.5 ${body}`}>Employers covered by the PF law must deduct it before paying salary and deposit it with the EPFO, the government body that runs PF. The law is the Code on Social Security, 2020.</p>
      </HomeCard>

      <HomeCard icon={<FaCalculator />} iconClassName={`${T.blue} ${smallIcon}`} title="How your PF is calculated" subtitle={s?.pf_wages ? `With your ${s.period_label} numbers` : "Percentages of your PF wages"}>
        <div className={cell}>
          <p className="flex items-baseline justify-between gap-3"><span className={heading}>PF wages</span>{s?.pf_wages ? <span className="text-[13px] font-medium tabular-nums">{inr(s.pf_wages)}</span> : null}</p>
          <p className={body}>
            {capped ? `Your earned basic pay and special allowance, ${s ? pfLimitText(s) : `up to ${inr(limit)}`}.` : "Your full earned basic pay and special allowance."}
            {s?.pf_wages && capped && wages > s.pf_wages ? ` You earned ${inr(wages)}, so the limit was used.` : ""}
            {capped && limit !== LAW.pfLimit ? ` ${inr(limit)} is the limit set in company payroll; the government limit is ${inr(LAW.pfLimit)} from ${LAW.pfLimitFrom}. Please ask HR about this.` : ""}
          </p>
        </div>
        <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
          {parts.map((p) => (
            <li key={p.from + p.to} className={`flex items-center gap-3 rounded-xl p-3 sm:block ${p.tone}`}>
              <span className={`text-[15px] ${p.fg}`} aria-hidden>{p.icon}</span>
              <span className="min-w-0 flex-1 sm:mt-1.5 sm:block"><span className="block text-[12px] leading-5 text-hr-ink">{p.from}</span><span className="block text-[11.5px] leading-[18px] text-hr-muted">{p.to}</span></span>
              <span className="text-right sm:mt-1.5 sm:block sm:text-left"><span className="block text-[13px] font-medium leading-5">{p.rate}%</span>{s?.pf_wages && p.value != null ? <span className="block text-[12px] leading-5 tabular-nums text-hr-ink">{inr(p.value)}</span> : null}</span>
            </li>
          ))}
        </ul>
        {s?.pf_wages ? <p className={`mt-2.5 ${body}`}>{inr(s.pf_wages)} × {mine}% = <b className="font-semibold text-hr-ink">{inr(s.employee_pf)}</b> from your salary. Your PF account received <b className="font-semibold text-hr-ink">{inr(s.employee_pf + s.employer_epf)}</b> in total. Amounts are rounded to the nearest rupee.</p> : null}
      </HomeCard>

      <HomeCard icon={<FaUserCheck />} iconClassName={`${T.green} ${smallIcon}`} title="Who has to pay, by government rules" subtitle={`Checked ${LAW.checked}`}>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {who.map((w) => (
            <li key={w.name} className={`flex gap-3 ${cell}`}>
              <Icon tone={w.tone}>{w.icon}</Icon>
              <div className="min-w-0"><p className={heading}>{w.name}</p><p className={body}>{w.rule}</p>{w.you ? <p className="mt-1.5 text-[11.5px] font-medium leading-[18px] text-hr-primary">{w.you}</p> : null}</div>
            </li>
          ))}
        </ul>
      </HomeCard>

      <HomeCard className="min-[1400px]:col-span-2" icon={<FaCircleQuestion />} iconClassName={`${T.yellow} ${smallIcon}`} title="Common questions" subtitle="Tap a question to read the answer">
        <div className="grid items-start gap-2.5 md:grid-cols-2">
          {questions.map(([q, a]) => (
            <details key={q} className={`group ${cell} py-0!`}>
              <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-hr-primary [&::-webkit-details-marker]:hidden ${heading}`}>{q}<FaChevronDown className="shrink-0 text-[11.5px] text-hr-primary transition group-open:rotate-180" aria-hidden /></summary>
              <p className={`pb-3 ${body}`}>{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-3 text-[11.5px] leading-[18px] text-hr-muted">
          A simple guide, not legal or tax advice. Rules can change, so check the official sites:{" "}
          {[["EPFO", "https://www.epfo.gov.in"], ["ESIC", "https://esic.gov.in"], ["Income Tax", "https://www.incometax.gov.in"]].map(([n, u], i) => <span key={n}>{i ? ", " : ""}<a href={u} target="_blank" rel="noreferrer" className="font-medium text-hr-primary underline underline-offset-2">{n}</a></span>)}.
        </p>
      </HomeCard>
    </div>
  );
}
