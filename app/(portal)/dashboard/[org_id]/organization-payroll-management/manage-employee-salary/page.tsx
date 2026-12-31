"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { type ReactNode, useDeferredValue, useState } from "react";
import {
  FaArrowRotateRight, FaArrowTrendUp, FaCalculator, FaChevronRight, FaCircleCheck, FaCircleNotch, FaFileExcel, FaFilePdf, FaHourglassHalf, FaIndianRupeeSign,
  FaLayerGroup, FaPiggyBank, FaScissors, FaShieldHeart, FaUser, FaUserTie, FaUserXmark, FaUsers, FaWallet,
} from "react-icons/fa6";
import ActiveTabs, { isWho, type Who } from "@/components/portal-dashboard/ActiveTabs";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HistoryHero, HistoryTiles } from "@/components/portal-dashboard/employee-portal/historyUi";
import { HomeCard, HomeEmpty, HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox } from "@/components/portal-dashboard/employees/manage/employeesUi";
import SalaryForm from "@/components/portal-dashboard/manage-salary/SalaryForm";
import { MoneyGroup, SlipButtons, StatusTag, T, quietBtn, smallIcon } from "@/components/portal-dashboard/my-salary/salaryUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtDate } from "@/lib/employeePortal";
import { downloadPayslipExcel, downloadRegisterExcel } from "@/lib/salaryExcel";
import { STATIC_EXPORT_PLACEHOLDER_ID } from "@/lib/static-export";
import { PAYSLIP_DOWNLOADS, type Payslip, type SalaryStructure, downloadPayslipPdf, downloadPayslipsZip, fmtDays, inr, payrollApi, usePayrollData } from "@/services/payroll";

type Kind = "pdf" | "xlsx";
type Filter = "all" | "lop" | "waiting" | "unset";
type Sort = "name" | "high" | "low" | "lop";
type Person = {
  id: number; working: boolean; name: string; code: string; department: string; image: string | null; fixed: number | null;
  /** The chosen month's payslip, once calculated. */
  slip: Payslip | null; search: string;
};

const SORTS: Record<Sort, { label: string; compare: (a: Person, b: Person) => number }> = {
  name: { label: "Name", compare: (a, b) => a.name.localeCompare(b.name) },
  high: { label: "Highest salary", compare: (a, b) => (b.fixed ?? -1) - (a.fixed ?? -1) },
  low: { label: "Lowest salary", compare: (a, b) => (a.fixed ?? Infinity) - (b.fixed ?? Infinity) },
  lop: { label: "Most loss of pay", compare: (a, b) => (b.slip?.lop_days ?? -1) - (a.slip?.lop_days ?? -1) },
};
const passes: Record<Filter, (p: Person) => boolean> = {
  all: () => true, lop: (p) => Boolean(p.slip?.lop_days), waiting: (p) => p.fixed != null && !p.slip, unset: (p) => p.fixed == null,
};
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const box = "h-[18px] w-[18px] shrink-0 cursor-pointer accent-hr-primary disabled:cursor-default disabled:opacity-40";

export default function ManageEmployeeSalaryPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const list = usePayrollData(() => payrollApi.employees(orgId), [orgId]);
  const [chosenMonth, setMonth] = useState<string | null>(null);
  const months = list.data?.months ?? [];
  const period = months.find((m) => `${m.year}-${m.month}` === chosenMonth) ?? months[0] ?? null;
  const monthKey = period ? `${period.year}-${period.month}` : "";
  const run = usePayrollData(period ? () => payrollApi.run(orgId, period.year, period.month) : null, [orgId, monthKey]);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [who, setWho] = useState<Who>("active");
  const [department, setDepartment] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<{ person: Person; history: SalaryStructure[] } | null>(null);
  const q = useDeferredValue(query).trim().toLowerCase();

  if (!list.data) {
    if (list.loading) return <HomeSkeleton />;
    return <div className="space-y-3 text-hr-ink"><ErrorNote>{list.error ?? "Could not load salaries."}</ErrorNote><button type="button" className={BTN.plain} onClick={list.reload}>Try again</button></div>;
  }

  const { employees, totals, can_edit: canEdit, current_month: current } = list.data;
  const month = run.data && `${run.data.year}-${run.data.month}` === monthKey ? run.data : null; // not the month shown before
  const slips = new Map((month?.payslips ?? []).map((s) => [s.user_id, s]));
  const everyone: Person[] = employees.map((e) => {
    const p = { id: e.user_id, working: e.working !== false, name: e.user_name, code: e.emp_code ?? "", department: e.department_name ?? "", image: e.user_image, fixed: e.structure?.monthly_gross ?? null, slip: slips.get(e.user_id) ?? null };
    return { ...p, search: `${p.name} ${p.code} ${p.department} ${e.user_email}`.toLowerCase() };
  });
  // people who have left still belong to the month they were paid for
  const known = new Set(everyone.map((p) => p.id));
  for (const s of month?.payslips ?? []) {
    if (known.has(s.user_id)) continue;
    const name = s.employee?.name ?? `Employee ${s.user_id}`, code = s.employee?.emp_code ?? "", dept = s.employee?.department ?? "";
    everyone.push({ id: s.user_id, working: false, name, code, department: dept, image: null, fixed: s.fixed_gross, slip: s, search: `${name} ${code} ${dept}`.toLowerCase() });
  }

  const inTab = everyone.filter((p) => isWho(who, p.working)), activeCount = everyone.filter((p) => p.working).length;
  const paid = month?.payslips ?? [];
  const sum = (get: (s: Payslip) => number) => paid.reduce((n, s) => n + get(s), 0);
  const count = (f: Filter) => inTab.filter(passes[f]).length;
  const waiting = month ? Math.max(0, month.eligible_employees - employees.filter((e) => slips.has(e.user_id)).length) : 0;
  const closed = month?.run?.status === "finalized";
  const departments = [...new Set(inTab.map((p) => p.department).filter(Boolean))].sort();
  const found = inTab.filter((p) => passes[filter](p) && (!department || p.department === department) && (!q || p.search.includes(q))).sort(SORTS[sort].compare);
  const filtered = Boolean(filter !== "all" || department || q);

  const downloadable = (p: Person) => Boolean(period && (p.slip || (p.fixed != null && !closed)));
  const listed = found.filter(downloadable);
  const picked = listed.filter((p) => ticked.has(p.id));
  const target = picked.length ? picked : listed;
  const allTicked = listed.length > 0 && picked.length === listed.length;

  const work = async (id: string, fallback: string, task: () => Promise<void>) => {
    setBusy(id);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : fallback);
    }
    setBusy(null);
  };
  const one = (p: Person, kind: Kind) => work(`${p.id}-${kind}`, "Could not download the payslip.", async () => {
    if (!period) return;
    if (kind === "pdf") await downloadPayslipPdf(orgId, period.year, period.month, p.id);
    else await downloadPayslipExcel(await payrollApi.employeePayslip(orgId, p.id, period.year, period.month), false);
    run.reload(); // an open month is recalculated when its payslip is made
  });
  const many = (kind: Kind) => work(`all-${kind}`, "Could not download the payslips.", async () => {
    if (!period) return;
    const ids = target.map((p) => p.id);
    if (kind === "pdf") await downloadPayslipsZip(orgId, ids, [period]);
    else await downloadRegisterExcel(await payrollApi.payslips(orgId, ids, [{ year: period.year, month: period.month }]), period.label);
    run.reload();
  });
  const calculate = () => work("run", "Could not calculate this month.", async () => {
    if (!period) return;
    const { generated } = await payrollApi.runPayroll(orgId, period.year, period.month);
    setNotice(`${period.label} calculated for ${people(generated)}.`);
    run.reload();
  });
  const edit = (p: Person) => work(`edit-${p.id}`, "Could not open this salary.", async () => setForm({ person: p, history: (await payrollApi.employeeSalary(orgId, p.id)).history }));
  const tick = (ids: number[], on: boolean) => setTicked((old) => {
    const next = new Set(old);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    return next;
  });

  const href = (p: Person) => `/dashboard/${orgId}/organization-payroll-management/manage-employee-salary/${STATIC_EXPORT_PLACEHOLDER_ID}?employee_id=${p.id}`;
  const busyFor = (p: Person): Kind | null => (busy === `${p.id}-pdf` ? "pdf" : busy === `${p.id}-xlsx` ? "xlsx" : null);
  const loadingMonth = Boolean(period && !month && run.loading);
  const chips: { id: Filter; label: string; icon: ReactNode }[] = [
    { id: "all", label: "All", icon: <FaLayerGroup /> }, { id: "lop", label: "Loss of pay", icon: <FaScissors /> },
    ...(count("waiting") && month ? [{ id: "waiting" as const, label: "Not calculated", icon: <FaHourglassHalf /> }] : []), { id: "unset", label: "No salary set", icon: <FaUserXmark /> },
  ];
  const editButton = (p: Person) => (canEdit && known.has(p.id) ? (
    <button type="button" onClick={() => edit(p)} disabled={Boolean(busy)} aria-label={`${p.fixed == null ? "Set" : "Change"} salary of ${p.name}`} title={p.fixed == null ? "Set salary" : "Change salary"}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft text-[13.5px] text-hr-primary transition hover:bg-hr-primary hover:text-white disabled:opacity-50">{busy === `edit-${p.id}` ? <FaCircleNotch className="animate-spin" aria-hidden /> : <FaArrowTrendUp aria-hidden />}</button>
  ) : null);
  // people are ticked only to download their payslips
  const tickBox = (p: Person) => PAYSLIP_DOWNLOADS && <input type="checkbox" className={box} checked={ticked.has(p.id) && downloadable(p)} disabled={!downloadable(p)} onChange={(e) => tick([p.id], e.target.checked)} aria-label={`Select ${p.name}`} />;
  const slipButtons = (p: Person) => (PAYSLIP_DOWNLOADS && downloadable(p) ? <SlipButtons compact label={`${p.name} ${period?.label ?? ""}`} busy={busyFor(p)} onPick={(k) => one(p, k)} /> : null);
  const pay = (p: Person) => (p.slip ? inr(p.slip.net_pay) : loadingMonth ? "…" : "—");
  const downloadLabel = picked.length ? `${picked.length} selected` : `all ${listed.length} listed`;

  return (
    <div className="space-y-4 text-hr-ink [font-family:var(--font-inter),system-ui,sans-serif]">
      <div className="grid gap-[14px] min-[1400px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title="Payroll" subtitle={`${totals.with_structure} of ${totals.employees} active people have a salary`}
          actions={(
            <>
              {months.length ? (
                <select value={monthKey} onChange={(e) => { setMonth(e.target.value); setTicked(new Set()); setNotice(null); setError(null); }} aria-label="Salary month" className={`${quietBtn} min-w-0 cursor-pointer max-md:flex-1`}>
                  {months.map((m) => <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>{m.label}</option>)}
                </select>
              ) : null}
              <button type="button" onClick={() => { list.reload(); run.reload(); }} disabled={list.loading || run.loading} aria-label="Refresh" className={`${quietBtn} w-10 px-0!`}><FaArrowRotateRight className={list.loading || run.loading ? "animate-spin" : ""} aria-hidden /></button>
              {canEdit && period && month && !closed ? <button type="button" onClick={calculate} disabled={Boolean(busy)} title="Work out every payslip again from the latest attendance" className={quietBtn}>{busy === "run" ? <FaCircleNotch className="animate-spin" aria-hidden /> : <FaCalculator className="text-hr-primary" aria-hidden />} {busy === "run" ? "Calculating…" : "Recalculate"}</button> : null}
            </>
          )}>
          <div className="relative grid gap-2.5 md:grid-cols-2">
            <MoneyGroup title={period?.label ?? "No month yet"} note={loadingMonth ? "Loading…" : month ? `${paid.length} payslips${closed ? ", final" : ""}` : `First payslips on ${fmtDate(current.payslip_available_from)}`} items={[
              { label: "Earned", value: sum((s) => s.gross_earned), icon: <FaIndianRupeeSign />, solid: "bg-hr-primary" },
              { label: "Deducted", value: sum((s) => s.total_deductions), icon: <FaScissors />, solid: "bg-hr-late" },
              { label: "Take-home", value: sum((s) => s.net_pay), icon: <FaWallet />, solid: "bg-hr-success" },
            ]} />
            <MoneyGroup title="Salaries now" note="Active people, a month" items={[
              { label: "Fixed", value: totals.monthly_gross, icon: <FaIndianRupeeSign />, solid: "bg-hr-primary" },
              { label: "Take-home", value: totals.net_take_home, icon: <FaWallet />, solid: "bg-hr-success" },
              { label: "CTC", value: totals.monthly_ctc, icon: <FaUserTie />, solid: "bg-hr-primary" },
            ]} />
          </div>
        </HistoryHero>

        <HomeCard icon={<FaPiggyBank />} iconClassName={`${T.orange} ${smallIcon}`} title="Provident fund" subtitle={period?.label ?? "No months yet"} className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col pt-3.5">
          <HistoryTiles light items={[
            { k: "Employees", v: inr(sum((s) => s.employee_pf)), icon: <FaUser />, bg: "bg-hr-late-soft", fg: "text-hr-late-ink" },
            { k: "Employer", v: inr(sum((s) => s.employer_epf)), icon: <FaUserTie />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
            { k: "Pension", v: inr(sum((s) => s.employer_eps)), icon: <FaShieldHeart />, bg: "bg-hr-leave-soft", fg: "text-hr-primary" },
          ]} />
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-3.5 py-2.5">
            <p className="text-[12.5px] font-semibold leading-5">To deposit<span className="block text-[11.5px] font-normal leading-[18px] text-hr-text">Both shares + pension</span></p>
            <p className="text-[15px] font-medium tabular-nums">{inr(sum((s) => s.employee_pf + s.employer_epf + s.employer_eps))}</p>
          </div>
        </HomeCard>
      </div>

      {notice ? <p role="status" className="success-banner-enter flex items-center gap-2.5 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-2.5 text-[13px] font-medium text-hr-success-ink"><FaCircleCheck className="shrink-0" aria-hidden /><span className="flex-1">{notice}</span><button type="button" onClick={() => setNotice(null)} className="h-8 rounded-lg px-2 font-semibold hover:bg-white">OK</button></p> : null}
      {error ?? run.error ?? list.error ? <ErrorNote>{error ?? run.error ?? list.error}</ErrorNote> : null}
      {waiting && !closed ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hr-late/25 bg-hr-late-soft px-4 py-2.5 text-[13px] font-medium text-hr-late-ink">
          <span className="min-w-0 flex-1 basis-[240px]">{period?.label}: {waiting === 1 ? "1 payslip is" : `${waiting} payslips are`} not calculated yet, so the totals are not complete.</span>
          {canEdit ? <button type="button" className={BTN.plain} disabled={Boolean(busy)} onClick={calculate}>{busy === "run" ? "Calculating…" : "Calculate now"}</button> : null}
        </div>
      ) : null}

      <HomeCard icon={<FaUsers />} iconClassName={`${T.purple} ${smallIcon}`} title={who === "active" ? "Active employees" : "Inactive employees"} subtitle={`${people(found.length)}${period ? ` · ${period.label}` : ""}`}
        action={filtered ? <button type="button" className={`${BTN.plain} h-9! px-3!`} onClick={() => { setFilter("all"); setDepartment(""); setQuery(""); }}>Clear filters</button> : null}>
        <div className="mb-2.5"><ActiveTabs value={who} active={activeCount} inactive={everyone.length - activeCount} onChange={(w) => { setWho(w); setFilter("all"); setDepartment(""); setTicked(new Set()); }} /></div>
        <div className="grid gap-2.5 max-lg:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <SearchBox value={query} onChange={setQuery} placeholder="Search by name, code or email" className="max-lg:col-span-2" />
          <select aria-label="Department" className={FIELD} value={department} onChange={(e) => setDepartment(e.target.value)}><option value="">All departments</option>{departments.map((d) => <option key={d}>{d}</option>)}</select>
          <select aria-label="Sort by" className={FIELD} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{(Object.keys(SORTS) as Sort[]).map((s) => <option key={s} value={s}>{SORTS[s].label}</option>)}</select>
        </div>
        <div className="my-3 flex flex-wrap items-center justify-between gap-2.5">
          <div role="group" aria-label="Filter employees" className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => setFilter(c.id)} className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[12px] font-semibold transition ${filter === c.id ? "bg-hr-primary text-white" : "bg-hr-fill text-hr-muted hover:bg-hr-leave-soft hover:text-hr-primary"}`}>
                <span className="text-[11px]" aria-hidden>{c.icon}</span>{c.label} <span className="tabular-nums">{count(c.id)}</span>
              </button>
            ))}
          </div>
          {PAYSLIP_DOWNLOADS && listed.length ? (
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-hr-ink max-sm:w-full"><input type="checkbox" className={box} checked={allTicked} onChange={(e) => tick(listed.map((p) => p.id), e.target.checked)} /> Select all</label>
              <span className="text-[12px] text-hr-muted max-sm:hidden">Download {downloadLabel}:</span>
              <button type="button" disabled={Boolean(busy)} onClick={() => many("pdf")} aria-label={`Download PDF payslips, ${downloadLabel}`} title="One PDF for each person, in a ZIP file" className={`${BTN.primary} max-sm:flex-1`}>{busy === "all-pdf" ? <FaCircleNotch className="animate-spin" aria-hidden /> : <FaFilePdf aria-hidden />} {busy === "all-pdf" ? "Preparing…" : `PDFs (${target.length})`}</button>
              <button type="button" disabled={Boolean(busy)} onClick={() => many("xlsx")} aria-label={`Download Excel, ${downloadLabel}`} title="A salary register, with every payslip on its own sheet" className={`${BTN.plain} text-hr-success-ink max-sm:flex-1`}>{busy === "all-xlsx" ? <FaCircleNotch className="animate-spin" aria-hidden /> : <FaFileExcel aria-hidden />} {busy === "all-xlsx" ? "Preparing…" : `Excel (${target.length})`}</button>
            </div>
          ) : null}
        </div>

        {found.length ? (
          <>
            <div className="hidden max-h-[640px] overflow-y-auto rounded-xl border border-hr-line bg-white [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin] lg:block">
              <table className="w-full table-fixed text-left text-[12.5px]">
                <colgroup>{PAYSLIP_DOWNLOADS ? <col className="w-[48px]" /> : null}<col /><col className="w-[112px]" /><col className="w-[104px]" /><col className="w-[104px] max-xl:hidden" /><col className="w-[116px]" /><col className="w-[108px] max-[1399px]:hidden" /><col className={PAYSLIP_DOWNLOADS ? "w-[164px]" : "w-[72px]"} /></colgroup>
                <thead className="sticky top-0 z-[1] bg-hr-fill text-[11.5px] text-hr-muted">
                  <tr className="border-b border-hr-line *:px-2.5 *:py-3 *:font-semibold *:first:pl-4 *:last:pr-4">
                    {PAYSLIP_DOWNLOADS ? <th><span className="sr-only">Select</span></th> : null}<th>Employee</th><th className="text-right">Fixed now</th><th className="text-right">Days paid</th><th className="text-right max-xl:hidden">Deducted</th><th className="text-right">Take-home</th><th className="max-[1399px]:hidden">Payslip</th><th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-line">
                  {found.map((p) => (
                    <tr key={p.id} className="transition hover:bg-hr-fill *:px-2.5 *:py-2.5 *:first:pl-4 *:last:pr-4">
                      {PAYSLIP_DOWNLOADS ? <td><span className="flex">{tickBox(p)}</span></td> : null}
                      <td>
                        <Link href={href(p)} className="group flex min-w-0 items-center gap-3">
                          <UserAvatar name={p.name} image={p.image} className="h-9 w-9 rounded-xl text-[14px]" />
                          <span className="min-w-0"><span title={p.name} className="block truncate text-[13px] font-semibold leading-5 group-hover:text-hr-primary">{p.name}</span><span className="block truncate text-[11.5px] leading-[18px] text-hr-muted">{[p.code, p.department].filter(Boolean).join(" · ")}</span></span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-right tabular-nums">{p.fixed == null ? <span className="text-[11.5px] font-semibold text-hr-late-ink">Not set</span> : inr(p.fixed)}</td>
                      <td className="whitespace-nowrap text-right tabular-nums">{p.slip ? <>{fmtDays(p.slip.payable_days)} of {p.slip.pay_basis_days}{p.slip.lop_days ? <span className="block text-[11.5px] leading-4 text-hr-absent-ink">{fmtDays(p.slip.lop_days)} lost{p.slip.sandwich_days ? <span className="block">{fmtDays(p.slip.sandwich_days)} sandwich</span> : null}</span> : null}</> : "—"}</td>
                      <td className="whitespace-nowrap text-right tabular-nums max-xl:hidden">{p.slip ? inr(p.slip.total_deductions) : "—"}</td>
                      <td className="whitespace-nowrap text-right text-[13px] font-semibold tabular-nums">{pay(p)}</td>
                      <td className="max-[1399px]:hidden">{p.slip ? <StatusTag status={p.slip.status} /> : null}</td>
                      <td><span className="flex justify-end gap-1.5">{slipButtons(p)}{editButton(p)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:hidden">
              {found.map((p) => (
                <li key={p.id} className="min-w-0 rounded-xl border border-hr-line bg-white p-3">
                  <div className="flex items-center gap-3">
                    {tickBox(p)}
                    <Link href={href(p)} className="flex min-w-0 flex-1 items-center gap-3">
                      <UserAvatar name={p.name} image={p.image} className="h-[37px] w-[37px] rounded-[14px] text-[15px]" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold leading-5">{p.name}</span><span className="block truncate text-[11.5px] leading-[18px] text-hr-muted">{[p.code, p.department].filter(Boolean).join(" · ")}</span></span>
                      <FaChevronRight className="shrink-0 text-[11px] text-hr-primary" aria-hidden />
                    </Link>
                  </div>
                  <div className="mt-2.5 flex items-end justify-between gap-2 border-t border-hr-line pt-2.5">
                    <p className="min-w-0 text-[11.5px] leading-[18px] text-hr-muted"><b className="block text-[14px] font-semibold leading-6 tabular-nums text-hr-ink">{pay(p)}</b>{p.fixed == null ? "No salary set" : `of ${inr(p.slip?.fixed_gross ?? p.fixed)}`}{p.slip?.lop_days ? <span className="block text-hr-absent-ink">{fmtDays(p.slip.lop_days)} days lost{p.slip.sandwich_days ? <span className="block">{fmtDays(p.slip.sandwich_days)} sandwich</span> : null}</span> : null}</p>
                    <span className="flex shrink-0 gap-1.5">{slipButtons(p)}{editButton(p)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : <HomeEmpty>{filtered ? "No one matches these filters" : "No employees yet"}</HomeEmpty>}
      </HomeCard>

      {form ? (
        <SalaryForm orgId={orgId} userId={form.person.id} name={form.person.name} history={form.history} onClose={() => setForm(null)}
          onSaved={(message) => { setForm(null); setNotice(message); setError(null); list.reload(); run.reload(); }} />
      ) : null}
    </div>
  );
}
