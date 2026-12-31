"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  FaArrowRotateRight, FaBriefcase, FaCalendarDays, FaChartColumn, FaCircleInfo, FaClockRotateLeft, FaFileExcel, FaFileInvoice, FaFilePdf, FaIndianRupeeSign, FaLandmark,
  FaPiggyBank, FaRegClock, FaRegHourglassHalf, FaScissors, FaShieldHeart, FaTriangleExclamation, FaUser, FaUserTie, FaWallet,
} from "react-icons/fa6";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { FixedSalary, MoneyGroup, PayslipBody, PfSteps, SlipButtons, StatusTag, T, quietBtn, smallIcon } from "./salaryUi";
import { PAYSLIP_DOWNLOADS, type SalaryMonth, type SalaryOverview, fmtDays, inr } from "@/services/payroll";
import { downloadHistoryExcel } from "@/lib/salaryExcel";
import { fmtDate } from "@/lib/employeePortal";

type View = "slip" | "history" | "pf" | "second";

const SERIES = [
  { key: "net", name: "Take-home", color: "var(--color-hr-success)" },
  { key: "deductions", name: "Deductions", color: "var(--color-hr-late)" },
  { key: "lop", name: "Loss of pay", color: "var(--color-hr-absent)" },
];
const idOf = (m: { period_year: number; period_month: number }) => `${m.period_year}-${m.period_month}`;
/** Indian financial year (April to March) a month falls in, named by its first year. */
const yearOf = (m: SalaryMonth) => (m.period_month >= 4 ? m.period_year : m.period_year - 1);
const short = (m: SalaryMonth) => `${m.period_label.slice(0, 3)} ${m.period_year}`;
const smallBtn = "inline-flex h-9 items-center gap-2 max-md:h-11 rounded-xl border border-hr-line bg-white px-3 text-[12.5px] font-semibold transition disabled:opacity-60";

/**
 * One person's salary: payslips, history, provident fund and the rules behind them. Employees see their own on
 * My Salary; HR sees the same page for anyone (`person` set), with salary changes in place of the guide.
 */
export default function SalaryView({ overview, months, person, actions, second, onReload, onDownload, onDownloadAll, onFail }: {
  overview: SalaryOverview; months: SalaryMonth[];
  /** Whose salary HR is looking at. Left out on the employee's own page. */
  person?: { name: string; about: string; photo: ReactNode };
  actions: ReactNode;
  /** The page beside the payslips. */
  second: { label: string; short: string; icon: ReactNode; content: (slip: SalaryMonth | null) => ReactNode };
  onReload: () => Promise<void>; onDownload: (m: SalaryMonth, kind: "pdf" | "xlsx") => Promise<void>;
  /** Every listed payslip as PDF, in one file. */
  onDownloadAll?: (months: SalaryMonth[]) => Promise<void>;
  /** Return true when the page has dealt with the error itself. */
  onFail?: (e: unknown) => boolean;
}) {
  const mine = !person;
  const { rates, current_month: current } = overview;
  const [view, setView] = useState<View>("slip");
  const [period, setPeriod] = useState("all");
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; kind: "pdf" | "xlsx" } | null>(null);
  const [loading, setLoading] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The chart library leaves its last axis amount in a hidden element; clear it when the page locks.
  useEffect(() => () => document.getElementById("recharts_measurement_span")?.remove(), []);

  const years = [...new Set(months.map(yearOf))];
  const chosen = period === "all" ? months : period.startsWith("fy") ? months.filter((m) => yearOf(m) === Number(period.slice(2))) : months.slice(0, Number(period));
  const slip = chosen.find((m) => idOf(m) === picked) ?? chosen[0] ?? null;
  const sum = (get: (m: SalaryMonth) => number) => chosen.reduce((a, m) => a + get(m), 0);
  const t = {
    earned: sum((m) => m.gross_earned), deductions: sum((m) => m.total_deductions), net: sum((m) => m.net_pay),
    mine: sum((m) => m.employee_pf), employer: sum((m) => m.employer_epf), pension: sum((m) => m.employer_eps),
  };
  const span = chosen.length > 1 ? `${short(chosen[chosen.length - 1])} to ${short(chosen[0])}` : chosen[0]?.period_label ?? "";

  const attempt = async (work: () => Promise<void>) => {
    setError(null);
    try {
      await work();
    } catch (e) {
      if (onFail?.(e)) return;
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  };
  const download = async (m: SalaryMonth, kind: "pdf" | "xlsx") => {
    setBusy({ id: idOf(m), kind });
    await attempt(() => onDownload(m, kind));
    setBusy(null);
  };
  const downloadAll = async () => { setZipping(true); await attempt(async () => onDownloadAll?.(chosen)); setZipping(false); };
  const reload = async () => { setLoading(true); await attempt(onReload); setLoading(false); };
  const busyFor = (m: SalaryMonth) => (busy?.id === idOf(m) ? busy.kind : null);
  const show = (...v: View[]) => (v.includes(view) ? "" : "max-lg:hidden");

  const opens = fmtDate(current.payslip_available_from, { day: "numeric", month: "long", year: "numeric" });
  const chart = [...chosen].reverse().map((m) => ({ label: m.period_label.slice(0, 3), full: m.period_label, net: m.net_pay, deductions: m.total_deductions, lop: m.lop_amount }));
  const rules: { icon: ReactNode; tone: string; title: string; text: string }[] = [
    { icon: <FaCalendarDays />, tone: T.blue, title: "Days paid", text: `${rates.pay_days_basis === "fixed_30" ? "Every month counts as 30 days" : "All days of the month count"}. Weekly offs, holidays and approved leave are paid.` },
    { icon: <FaScissors />, tone: T.red, title: "Loss of pay", text: `1 day for an unpaid absence, ${rates.half_day_lop} for a half day and ${rates.late_deduction_days} for every ${rates.lates_per_deduction} late marks.${slip?.attendance?.sandwiches ? " Weekly offs and holidays next to an absence without approved leave count too (sandwich policy)." : ""}` },
    { icon: <FaWallet />, tone: T.green, title: "Earned salary", text: "Fixed salary × days paid ÷ days in the month." },
    { icon: <FaPiggyBank />, tone: T.orange, title: "Provident fund", text: `${mine ? "You pay" : "The employee pays"} ${rates.pf_employee_rate}% of earned basic and special allowance${overview.structure?.pf_wage_mode === "actual" ? "" : `, on up to ${inr(rates.pf_wage_ceiling)}`}. ${mine ? "Your" : "The"} employer adds ${rates.pf_employer_rate}%, of which ${rates.eps_rate}% goes to pension.` },
    { icon: <FaShieldHeart />, tone: T.purple, title: "ESI", text: `${rates.esi_employee_rate}% of earned basic and special allowance, only if they are ${inr(rates.esi_wage_limit)} or less in a full month.` },
    ...(rates.pt_enabled || rates.tds_enabled ? [{ icon: <FaLandmark />, tone: T.yellow, title: "Taxes", text: `Professional tax: ${rates.pt_enabled ? `${inr(rates.pt_monthly_amount)} a month` : "none"}. Income tax: ${rates.tds_enabled ? "a monthly estimate under the new regime" : "not deducted"}.` }] : []),
  ];

  const pfCard = (className: string) => (
    <HomeCard icon={<FaPiggyBank />} iconClassName={`${T.orange} ${smallIcon}`} title="Provident fund" subtitle={span || "No months yet"} className={`flex h-full flex-col ${className}`} bodyClassName="flex flex-1 flex-col pt-3.5">
      <HistoryTiles light items={[
        { k: mine ? "You" : "Employee", v: inr(t.mine), icon: <FaUser />, bg: "bg-hr-late-soft", fg: "text-hr-late-ink" },
        { k: "Employer", v: inr(t.employer), icon: <FaUserTie />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
        { k: "Pension", v: inr(t.pension), icon: <FaShieldHeart />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
      ]} />
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-3.5 py-2.5">
        <p className="text-[12.5px] font-semibold leading-5">In {mine ? "your" : "the"} PF account<span className="block text-[11.5px] font-normal leading-[18px] text-hr-text">{mine ? "Your" : "Employee"} share + employer</span></p>
        <p className="text-[15px] font-medium tabular-nums">{inr(t.mine + t.employer)}</p>
      </div>
    </HomeCard>
  );

  const lockedMonth = (
    <div className="flex items-center gap-3 rounded-xl border border-dashed border-hr-line bg-hr-subtle px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft text-[13.5px] text-hr-primary" aria-hidden><FaRegHourglassHalf /></span>
      <p className="min-w-0 text-[11.5px] leading-[18px] text-hr-muted"><b className="block text-[13px] font-semibold leading-5 text-hr-ink">{current.label}</b>Month in progress. Payslip opens on {opens}</p>
    </div>
  );

  return (
    <div className="space-y-4 text-hr-ink [font-family:var(--font-inter),system-ui,sans-serif]">
      <div className="grid gap-[14px] min-[1400px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art={person?.photo} title={person?.name ?? "Salary overview"} subtitle={person?.about ?? (slip ? `Payslips up to ${months[0].period_label}` : "Your payslips will appear here")}
          actions={(
            <>
              {months.length ? (
                <select value={period} onChange={(e) => { setPeriod(e.target.value); setPicked(null); }} aria-label="Salary period" className={`${quietBtn} min-w-0 cursor-pointer max-md:flex-1`}>
                  <option value="all">All months</option>
                  {months.length > 3 ? <option value="3">Last 3 months</option> : null}
                  {months.length > 6 ? <option value="6">Last 6 months</option> : null}
                  {years.map((y) => <option key={y} value={`fy${y}`}>FY {y}–{String(y + 1).slice(2)}</option>)}
                </select>
              ) : null}
              <button type="button" onClick={reload} disabled={loading} aria-label="Refresh" className={`${quietBtn} w-10 px-0! max-md:w-11`}><FaArrowRotateRight className={loading ? "animate-spin" : ""} aria-hidden /></button>
              {actions}
            </>
          )}>
          <div className="relative grid gap-2.5 md:grid-cols-2">
            {slip ? (
              <>
                <MoneyGroup title={slip.period_label} note={`${fmtDays(slip.payable_days)} of ${slip.pay_basis_days} days paid`} items={[
                  { label: "Earned", value: slip.gross_earned, icon: <FaIndianRupeeSign />, solid: "bg-hr-primary" },
                  { label: "Deducted", value: slip.total_deductions, icon: <FaScissors />, solid: "bg-hr-late" },
                  { label: "Take-home", value: slip.net_pay, icon: <FaWallet />, solid: "bg-hr-success" },
                ]} />
                <MoneyGroup title={`Total, ${chosen.length} ${chosen.length === 1 ? "month" : "months"}`} note={span} items={[
                  { label: "Earned", value: t.earned, icon: <FaIndianRupeeSign />, solid: "bg-hr-primary" },
                  { label: "Deducted", value: t.deductions, icon: <FaScissors />, solid: "bg-hr-late" },
                  { label: "Take-home", value: t.net, icon: <FaWallet />, solid: "bg-hr-success" },
                ]} />
              </>
            ) : <div className="md:col-span-2">{overview.structure ? lockedMonth : <HomeEmpty>{mine ? "No salary has been set for you yet. Please contact HR." : "No salary has been set for this employee yet."}</HomeEmpty>}</div>}
          </div>
        </HistoryHero>

        {pfCard(slip ? "max-lg:hidden" : "")}
      </div>

      {error ? <p role="alert" className="flex items-start gap-2 rounded-xl bg-hr-absent-soft px-4 py-3 text-[12.5px] leading-5 text-hr-absent-ink"><FaTriangleExclamation className="mt-[3px] shrink-0" aria-hidden />{error}</p> : null}

      <HistoryViewSwitch<View> value={view} onChange={setView} options={[
        { id: "slip", label: "Payslip", icon: <FaFileInvoice /> },
        ...(slip ? [{ id: "history" as const, label: "History", icon: <FaClockRotateLeft /> }, { id: "pf" as const, label: "PF & pay", icon: <FaPiggyBank /> }] : []),
        { id: "second", label: second.short, icon: second.icon },
      ]} />
      <div role="group" aria-label="Salary page" className="grid grid-cols-2 gap-1 rounded-xl border border-hr-line bg-white p-1.5 max-lg:hidden">
        {([["slip", mine ? "My salary" : "Payslips", <FaWallet key="i" />], ["second", second.label, second.icon]] as [View, string, ReactNode][]).map(([id, label, icon]) => {
          const on = (view === "second") === (id === "second");
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => setView(id)}
              className={`flex h-10 items-center justify-center gap-2.5 rounded-xl text-[13px] font-semibold transition active:scale-[0.98] ${on ? "bg-hr-primary text-white" : "text-hr-ink hover:bg-hr-fill"}`}>
              <span aria-hidden className={on ? "" : "text-hr-primary"}>{icon}</span>{label}
            </button>
          );
        })}
      </div>

      {view === "second" ? second.content(slip) : slip ? (
        <>
          {/* phones and tablets: under the tabs, so the tabs stay where they are */}
          {view === "pf" ? pfCard("lg:hidden") : null}
          <div className={`grid items-start gap-[14px] min-[1400px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] ${show("slip", "history")}`}>
            <HomeCard className={show("slip")} icon={<FaFileInvoice />} iconClassName={`${T.purple} ${smallIcon}`} title={`${slip.period_label} payslip`} subtitle={<span className="flex flex-wrap items-center gap-x-2 gap-y-1">{slip.payslip_no} <StatusTag status={slip.status} /></span>}
              action={PAYSLIP_DOWNLOADS ? <div className="max-sm:hidden"><SlipButtons label={slip.period_label} busy={busyFor(slip)} onPick={(k) => download(slip, k)} /></div> : undefined}>
              {PAYSLIP_DOWNLOADS ? <div className="mb-3 sm:hidden"><SlipButtons label={slip.period_label} busy={busyFor(slip)} onPick={(k) => download(slip, k)} /></div> : null}
              <PayslipBody slip={slip} mine={mine} />
              {slip.status !== "finalized" ? <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-[18px] text-hr-muted"><FaCircleInfo className="mt-[2px] shrink-0 text-hr-primary" aria-hidden />Provisional means {mine ? "HR has not closed this month yet" : "this month is not closed yet"}, so an approved correction can still change it.</p> : null}
            </HomeCard>

            <HomeCard className={`min-[1400px]:h-0 min-[1400px]:min-h-full min-[1400px]:flex min-[1400px]:flex-col ${show("history")}`} bodyClassName="min-[1400px]:flex min-[1400px]:min-h-0 min-[1400px]:flex-1 min-[1400px]:flex-col" icon={<FaClockRotateLeft />} iconClassName={`${T.blue} ${smallIcon}`} title="Payslip history" subtitle="Tap a month to open it"
              action={PAYSLIP_DOWNLOADS ? (
                <div className="flex gap-1.5">
                  {onDownloadAll ? <button type="button" onClick={downloadAll} disabled={zipping} title="Download every listed payslip as PDF" className={`${smallBtn} text-hr-absent-ink hover:border-hr-absent`}><FaFilePdf aria-hidden /> {zipping ? "Preparing…" : "All"}</button> : null}
                  <button type="button" onClick={() => attempt(() => downloadHistoryExcel(chosen, span))} className={`${smallBtn} text-hr-success-ink hover:border-hr-success`}><FaFileExcel aria-hidden /> Excel</button>
                </div>
              ) : undefined}>
              {lockedMonth}
              <ul className="mt-2 grid gap-2 sm:max-[1399px]:grid-cols-2 lg:max-[1399px]:max-h-[412px] lg:max-[1399px]:overflow-y-auto [scrollbar-width:thin] min-[1400px]:-mr-2 min-[1400px]:min-h-0 min-[1400px]:flex-1 min-[1400px]:auto-rows-max min-[1400px]:overflow-y-auto min-[1400px]:pr-2">
                {chosen.map((m) => {
                  const on = m === slip;
                  return (
                    <li key={idOf(m)} className={`flex items-center gap-2 rounded-xl border pr-2.5 transition ${on ? "border-hr-primary bg-hr-fill" : "border-hr-line bg-white hover:border-hr-primary/50"}`}>
                      <button type="button" aria-current={on} onClick={() => { setPicked(idOf(m)); setView("slip"); }} aria-label={`Open ${m.period_label} payslip`}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left focus-visible:outline-2 focus-visible:outline-hr-primary">
                        <span className={`flex h-[44px] w-[46px] shrink-0 flex-col items-center justify-center rounded-xl ${on ? "bg-hr-primary text-white" : "bg-hr-half-soft text-hr-primary"}`}>
                          <span className="text-[12.5px] font-semibold leading-[18px]">{m.period_label.slice(0, 3)}</span><span className="text-[11px] leading-[14px]">{m.period_year}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium leading-6 tabular-nums">{inr(m.net_pay)}</span>
                          <span className="block truncate text-[11.5px] leading-4 text-hr-muted">{fmtDays(m.payable_days)} of {m.pay_basis_days} days{m.status === "finalized" ? " · Final" : ""}</span>
                        </span>
                      </button>
                      <SlipButtons compact label={m.period_label} busy={busyFor(m)} onPick={(k) => download(m, k)} />
                    </li>
                  );
                })}
              </ul>
            </HomeCard>
          </div>

          <div className={`grid items-stretch gap-[14px] md:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-3 ${show("history", "pf")}`}>
            <HomeCard className={`flex flex-col md:max-[1399px]:col-span-2 ${show("history")}`} icon={<FaChartColumn />} iconClassName={`${T.green} ${smallIcon}`} title="Salary by month" subtitle="How the fixed salary was split" bodyClassName="flex flex-1 flex-col">
              <div className="relative min-h-[290px] flex-1">
                <div className="absolute inset-0"><ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} barCategoryGap="24%">
                    <CartesianGrid vertical={false} stroke="var(--color-hr-line)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--color-hr-muted)" }} />
                    <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 12, fill: "var(--color-hr-muted)" }} tickFormatter={(v: number) => (v >= 1000 ? `₹${Math.round(v / 100) / 10}k` : `₹${v}`)} />
                    <Tooltip cursor={{ fill: "var(--color-hr-primary)", fillOpacity: 0.06 }} formatter={(v) => inr(Number(v))} labelFormatter={(_, p) => p?.[0]?.payload.full ?? ""} itemStyle={{ color: "var(--color-hr-ink)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--color-hr-line)", fontSize: 13, color: "var(--color-hr-ink)" }} />
                    {SERIES.map((x) => <Bar key={x.key} dataKey={x.key} name={x.name} stackId="a" fill={x.color} stroke="#fff" strokeWidth={1.5} maxBarSize={48} isAnimationActive={false} />)}
                  </BarChart>
                </ResponsiveContainer></div>
              </div>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px] text-hr-ink">
                {SERIES.map((x) => <li key={x.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: x.color }} aria-hidden />{x.name}</li>)}
              </ul>
            </HomeCard>
            <HomeCard className={show("pf")} icon={<FaPiggyBank />} iconClassName={`${T.orange} ${smallIcon}`} title="PF calculation" subtitle={slip.period_label}><PfSteps slip={slip} mine={mine} /></HomeCard>
            <HomeCard className={show("pf")} icon={<FaBriefcase />} iconClassName={`${T.blue} ${smallIcon}`} title="Fixed salary" subtitle={overview.structure ? `A month, from ${fmtDate(overview.structure.effective_from)}` : "Not set"}><FixedSalary data={overview} mine={mine} /></HomeCard>
          </div>

          <HomeCard className={show("pf")} icon={<FaRegClock />} iconClassName={`${T.yellow} ${smallIcon}`} title={mine ? "How your salary is worked out" : "How the salary is worked out"} subtitle="The rules used for every payslip">
            <ul className="grid gap-2.5 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-3">
              {rules.map((x) => (
                <li key={x.title} className="flex gap-3 rounded-xl border border-hr-line bg-white p-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${x.tone}`} aria-hidden>{x.icon}</span>
                  <p className="min-w-0 text-[12px] leading-[19px] text-hr-text"><b className="block text-[13px] font-semibold leading-5 text-hr-ink">{x.title}</b>{x.text}</p>
                </li>
              ))}
            </ul>
          </HomeCard>
        </>
      ) : null}
    </div>
  );
}
