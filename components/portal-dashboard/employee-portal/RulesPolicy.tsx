"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBell, FaBriefcase, FaBuilding, FaCalculator, FaCalendarCheck, FaCheck, FaCircleHalfStroke,
  FaFileExcel, FaFilePdf, FaFingerprint, FaCalendarDays, FaGift, FaHourglassHalf, FaLayerGroup, FaMoon, FaMugHot, FaPalette, FaPenToSquare, FaPersonWalkingArrowRight, FaPlane, FaRegClock,
  FaRotateRight, FaScaleBalanced, FaSun, FaTags, FaTriangleExclamation, FaUmbrellaBeach, FaWallet, FaXmark,
} from "react-icons/fa6";
import { type RuleLabel, type RuleOutcome, type RuleTone, attendanceRuleLabels, policyGuide } from "@/lib/attendancePolicy";
import { type RulesData, fmtDate, fmtDuration, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { downloadRulesExcel, downloadRulesPdf } from "@/lib/exportRulesPolicy";
import { sandwichGuide } from "@/lib/sandwich";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { DAY_STYLE, HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";

type View = "rules" | "leave" | "company";
type Rule = RuleLabel;
type Look = { group: "in" | "out" | "other"; name?: string; icon: ReactNode; tone: string };

const GREEN = DAY_STYLE.present.solid, ORANGE = DAY_STYLE.late.solid, AMBER = DAY_STYLE.half_day.solid;
const BLUE = DAY_STYLE.leave.solid, RED = DAY_STYLE.absent.solid, PURPLE = DAY_STYLE.holiday.solid;
/** Icon and place for each rule; the wording stays in lib/attendanceRules. A rule not listed here still shows, under "other". */
const LOOK: Record<string, Look> = {
  "On time until": { group: "in", name: "On time", icon: <FaCheck />, tone: GREEN },
  "Late mark": { group: "in", icon: <FaRegClock />, tone: ORANGE },
  "Half day (check-in after)": { group: "in", name: "Half day, check-in after", icon: <FaCircleHalfStroke />, tone: AMBER },
  "Half day (check-out before)": { group: "out", name: "Half day, check-out before", icon: <FaCircleHalfStroke />, tone: AMBER },
  "Short leave window": { group: "out", icon: <FaPersonWalkingArrowRight />, tone: BLUE },
  "Full day (check-out after)": { group: "out", name: "Full day, check-out after", icon: <FaCheck />, tone: GREEN },
  "Full day (hours)": { group: "other", icon: <FaBriefcase />, tone: GREEN },
  "Half day (hours)": { group: "other", icon: <FaCircleHalfStroke />, tone: AMBER },
  "Absent (hours)": { group: "other", icon: <FaXmark />, tone: RED },
  "Working day credit": { group: "other", icon: <FaCalculator />, tone: PURPLE },
  "Payable days": { group: "other", icon: <FaWallet />, tone: BLUE },
  "Late-to-leave rule": { group: "other", icon: <FaTriangleExclamation />, tone: ORANGE },
};
const TONE: Record<RuleTone, { tile: string; badge: string; solid: string; icon: ReactNode }> = {
  good: { tile: DAY_STYLE.present.cell, badge: "bg-hr-success-soft text-hr-success-ink", solid: GREEN, icon: <FaCheck /> },
  late: { tile: DAY_STYLE.late.cell, badge: "bg-hr-late-soft text-hr-late-ink", solid: ORANGE, icon: <FaRegClock /> },
  half: { tile: DAY_STYLE.half_day.cell, badge: "bg-hr-late-soft text-hr-late-ink", solid: AMBER, icon: <FaCircleHalfStroke /> },
  bad: { tile: DAY_STYLE.absent.cell, badge: "bg-hr-absent-soft text-hr-absent-ink", solid: RED, icon: <FaXmark /> },
  info: { tile: DAY_STYLE.today.cell, badge: "bg-hr-half-soft text-hr-primary", solid: PURPLE, icon: <FaScaleBalanced /> },
};
/** What each status on the attendance pages means; the second text is for organizations without their own policy. */
const STATUS_MEANING: { kind: "present" | "late" | "half_day" | "leave" | "absent"; policy: string; basic: string }[] = [
  { kind: "present", policy: "Full working day", basic: "Full working day" },
  { kind: "late", policy: "Came late. Lates add up to leave every month", basic: "Checked in on or after 9:45 AM" },
  { kind: "half_day", policy: "Came late or left early; can also carry a late mark", basic: "Short hours, late arrival or early exit" },
  { kind: "leave", policy: "Approved leave", basic: "Approved leave" },
  { kind: "absent", policy: "No punch, or left too early", basic: "No attendance, or under 4 hours" },
];
const STEP_ICONS = [<FaTriangleExclamation key="l" />, <FaBell key="a" />, <FaCalendarCheck key="c" />, <FaWallet key="n" />];
const FALLBACK: Look = { group: "other", icon: <FaScaleBalanced />, tone: PURPLE };
const rulesIn = (rules: readonly Rule[], group: Look["group"]) => rules.filter((r) => (LOOK[r.label] ?? FALLBACK).group === group);

const CODE_TONE: Record<string, string> = { P: GREEN, WOP: GREEN, "½P": AMBER, A: RED, WO: DAY_STYLE.weekly_off.solid, H: PURPLE };
const ICON = "max-sm:h-8 max-sm:w-8 max-sm:text-[13.5px]";
const FILL = "flex flex-1 flex-col pt-1!"; // rows share the full height of the card
const cardCls = "min-w-0 lg:max-[1399px]:px-3.5!";

function RuleRow({ rule }: { rule: Rule }) {
  const look = LOOK[rule.label] ?? FALLBACK;
  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] sm:h-8 sm:w-8 sm:rounded-xl sm:text-[13.5px] ${look.tone}`} aria-hidden>{look.icon}</span>
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold leading-5">{look.name ?? rule.label}</dt>
        <dd className="text-[12.5px] leading-5 text-hr-text">{rule.value}</dd>
      </div>
    </div>
  );
}

function RuleGroup({ title, icon, rules }: { title: string; icon: ReactNode; rules: Rule[] }) {
  return (
    <section className="min-w-0 rounded-xl border border-hr-line bg-white px-3.5 py-3 md:px-4">
      <h3 className="flex items-center gap-2 text-[14px] font-semibold leading-6"><span className="text-[13px] text-hr-primary" aria-hidden>{icon}</span>{title}</h3>
      <dl className="mt-2 space-y-2">{rules.map((r) => <RuleRow key={r.label} rule={r} />)}</dl>
    </section>
  );
}

/** The day from left to right (top to bottom on phones): each time range and what it counts as. */
function DayBand({ title, icon, items }: { title: string; icon: ReactNode; items: RuleOutcome[] }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 flex items-center gap-2 text-[13.5px] font-semibold leading-6"><span className="text-[13px] text-hr-primary" aria-hidden>{icon}</span>{title}</h3>
      <ol className="grid gap-1.5 sm:grid-cols-4 sm:gap-2">
        {items.map((x) => (
          <li key={x.when} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 sm:flex-col sm:items-start sm:gap-2 sm:py-3 ${TONE[x.tone].tile}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] ${TONE[x.tone].solid}`} aria-hidden>{TONE[x.tone].icon}</span>
            <p className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:block">
              <b className="block text-[13px] font-semibold leading-5">{x.result}</b>
              <span className="block text-right text-[12px] leading-[18px] text-hr-text tabular-nums sm:mt-0.5 sm:text-left">{x.when}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** "When … → counts as …" lines. */
function OutcomeList({ items }: { items: RuleOutcome[] }) {
  return (
    <ul className="flex flex-1 flex-col divide-y divide-hr-line">
      {items.map((x) => (
        <li key={x.when} className="flex flex-1 items-center justify-between gap-3 py-2.5">
          <span className="min-w-0 text-[13px] leading-5 text-hr-ink">{x.when}</span>
          <span className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11.5px] font-semibold leading-6 ${TONE[x.tone].badge}`}>{x.result}</span>
        </li>
      ))}
    </ul>
  );
}

function LeaveType({ l, policy }: { l: RulesData["leave_types"][number]; policy: RulesData["policy"] }) {
  const num = (v: string | null) => (v != null ? Number(v) : "—");
  const facts: [string, ReactNode][] = [
    ["Applies to", l.gender ?? "All"],
    ["Counts weekly off", l.consider_weekly_off ? "Yes" : "No"],
    ["Counts holiday", l.consider_holiday ? "Yes" : "No"],
    ["Negative balance", l.allow_negative_balance && !policy ? "Yes" : "No"],
  ];
  return (
    <li className="rounded-xl border border-hr-line bg-white p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft px-1.5 text-[12px] font-semibold text-hr-primary">{l.short_name ?? <FaPlane aria-hidden />}</span>
        <h3 className="min-w-0 flex-1 text-[13px] font-semibold leading-5">{l.leave_type_name}</h3>
        <dl className="flex shrink-0 gap-4 text-right">
          {[policy ? [`Per ${policy.cycle_months} months`, policy.leaves_per_cycle] : ["Per year", num(l.yearly_limit)], ["Carry fwd", policy ? 0 : num(l.carry_forward_limit)]].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse"><dt className="text-[11px] leading-4 text-hr-muted">{k}</dt><dd className="text-[15px] font-semibold leading-5 tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </div>
      <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-hr-line pt-2 text-[11.5px] leading-[18px]">
        {facts.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-2"><dt className="text-hr-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
    </li>
  );
}

/** Rules & policy, for the employee dashboard and (with `management`) the admin / HR dashboard. */
export default function RulesPolicy({ management = false }: { management?: boolean }) {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const [view, setView] = useState<View>("rules"); // phone and tablet show one at a time
  const { data, loading, error, reload } = useEmployeePortal<RulesData>(orgId, "rules");
  const { orgName } = useEmployeeProfile();
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  async function exportAs(kind: "excel" | "pdf") {
    if (!data || exporting) return;
    setExporting(kind);
    setExportError(null);
    try {
      await (kind === "excel" ? downloadRulesExcel : downloadRulesPdf)(data, orgName ?? "HRMS Portal");
    } catch {
      setExportError(`The ${kind === "excel" ? "Excel" : "PDF"} file could not be created. Please try again.`);
    } finally {
      setExporting(null);
    }
  }

  const policy = data?.policy ?? null;
  const guide = policy ? policyGuide(policy) : null;
  const rules: readonly Rule[] = data && !policy ? attendanceRuleLabels(null) : [];

  const myShift = data?.shift.portal
    ? { name: data.shift.portal.shift_name, from: data.shift.portal.start_time, to: data.shift.portal.end_time, source: "Portal shift" }
    : data?.shift.essl
      ? { name: data.shift.essl.shift_name, from: data.shift.essl.begin_time, to: data.shift.essl.end_time, source: "Biometric (eSSL) shift" }
      : null;
  const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd
  const nextHoliday = data?.holidays.find((h) => (h.end_date ?? h.holiday_date) >= today);
  const btnCls = "inline-flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-hr-line bg-hr-subtle px-3.5 text-[13px] font-semibold transition hover:border-hr-primary hover:text-hr-primary disabled:pointer-events-none disabled:opacity-50 max-md:h-10 md:flex-none";
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");

  return (
    <div className="space-y-4 text-hr-ink">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title="Rules & policy"
          subtitle={policy ? `${management ? "For everyone" : "How your day is counted"}, from ${fmtDate(policy.effective_from, { day: "numeric", month: "short", year: "numeric" })}` : management ? "How attendance is counted" : "How your day is counted"} actions={
          <>
            {management ? (
              <Link href={`/dashboard/${orgId}/attendance-management/manage-attendance`} aria-label="Back to attendance" title="Attendance" className={`${btnCls} max-sm:flex-none`}>
                <FaCalendarDays className="text-hr-primary" aria-hidden /> <span className="max-sm:hidden xl:max-[1499px]:hidden">Attendance</span>
              </Link>
            ) : null}
            <button type="button" onClick={() => void exportAs("excel")} disabled={!data || exporting !== null} className={btnCls}>
              <FaFileExcel className="text-hr-success-ink" aria-hidden /> {exporting === "excel" ? "Preparing…" : "Excel"}
            </button>
            <button type="button" onClick={() => void exportAs("pdf")} disabled={!data || exporting !== null} className={btnCls}>
              <FaFilePdf className="text-hr-absent-ink" aria-hidden /> {exporting === "pdf" ? "Preparing…" : "PDF"}
            </button>
            <button type="button" onClick={reload} aria-label="Refresh rules" title="Refresh" className={`${btnCls} max-md:flex-none`}>
              <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden />
            </button>
          </>
        }>
          {guide ? (
            <div className={`relative ${management ? "flex flex-1 flex-col justify-evenly gap-4" : "space-y-4"}`}>
              <DayBand title={management ? "Punch in" : "When you punch in"} icon={<FaArrowRightToBracket />} items={guide.punchIn} />
              <DayBand title={management ? "Punch out" : "When you punch out"} icon={<FaArrowRightFromBracket />} items={guide.punchOut} />
            </div>
          ) : data ? (
            <div className="relative grid gap-3 sm:grid-cols-2">
              <RuleGroup title="Check-in" icon={<FaArrowRightToBracket />} rules={rulesIn(rules, "in")} />
              <RuleGroup title="Check-out" icon={<FaArrowRightFromBracket />} rules={rulesIn(rules, "out")} />
            </div>
          ) : <div className="h-[250px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3"
          icon={<FaRegClock />} iconClassName={`${ICON} bg-hr-leave-soft text-hr-leave-ink`} title={management ? "Key facts" : "Your shift"}
          subtitle={management ? "The numbers people ask about most" : myShift ? `${myShift.name} · ${myShift.source}` : "Not assigned"}>
          {data ? (
            <>
              {management ? (
                <div className="flex min-h-[104px]">
                  <HistoryTiles items={policy ? [
                    { k: "On time by", v: fmtShiftTime(policy.on_time_until), icon: <FaCheck />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
                    { k: "Late until", v: fmtShiftTime(policy.late_until), icon: <FaRegClock />, bg: "bg-hr-late-soft", fg: "text-hr-late-ink" },
                    { k: "Full day", v: fmtShiftTime(policy.full_day_out), icon: <FaArrowRightFromBracket />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
                  ] : [
                    { k: "Shifts", v: data.essl_shifts.length, icon: <FaRegClock />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
                    { k: "Leaves", v: data.leave_types.length, icon: <FaUmbrellaBeach />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
                    { k: "Holidays", v: data.holidays.length, icon: <FaGift />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
                  ]} />
                </div>
              ) : myShift ? (
                <div className="flex min-h-[104px]">
                  <HistoryTiles items={[
                    { k: "Starts", v: fmtShiftTime(myShift.from), icon: <FaArrowRightToBracket />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
                    { k: "Ends", v: fmtShiftTime(myShift.to), icon: <FaArrowRightFromBracket />, bg: "bg-hr-absent-soft", fg: "text-hr-absent-ink" },
                    policy ? { k: "Full day", v: fmtShiftTime(policy.full_day_out), icon: <FaCheck />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" }
                      : { k: "Leaves", v: data.leave_types.length, icon: <FaUmbrellaBeach />, bg: "bg-hr-half-soft", fg: "text-hr-primary" },
                  ]} />
                </div>
              ) : <HomeEmpty>No shift assigned yet. Contact HR.</HomeEmpty>}
              <dl className="flex flex-1 flex-col justify-evenly divide-y divide-hr-line text-[13px] leading-5">
                {[
                  { k: "Weekly off", v: data.weekly_off_days?.join(" & "), icon: <FaMugHot />, tone: "bg-hr-fill text-hr-muted" },
                  ...(guide?.help.map((h, i) => ({ k: h.title, v: h.value, note: h.text, icon: i ? <FaPenToSquare /> : <FaUmbrellaBeach />, tone: i ? "bg-hr-half-soft text-hr-primary" : "bg-hr-success-soft text-hr-success-ink" })) ?? []),
                  { k: "Next holiday", v: nextHoliday ? `${nextHoliday.holiday_name}, ${fmtDate(nextHoliday.holiday_date, { day: "numeric", month: "short" })}` : null, icon: <FaGift />, tone: "bg-hr-leave-soft text-hr-leave-ink" },
                ].filter((x) => x.v).map((x) => (
                  <div key={x.k} className="flex items-center gap-3 py-2.5">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${x.tone}`} aria-hidden>{x.icon}</span>
                    <dt className="min-w-0 flex-1 font-semibold">{x.k}{"note" in x ? <span className="block text-[11.5px] font-normal leading-[18px] text-hr-muted">{x.note}</span> : null}</dt>
                    <dd className="max-w-[55%] text-right font-semibold [overflow-wrap:anywhere]">{x.v}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      {exportError ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-4 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{exportError}</p> : null}
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true" aria-label="Loading rules">
          {[0, 1].map((i) => <div key={i} className="h-[420px] animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : null}

      {data ? (
        <>
          <HistoryViewSwitch value={view} onChange={setView} options={[
            { id: "rules", label: "Rules", icon: <FaScaleBalanced /> },
            { id: "leave", label: "Leave", icon: <FaUmbrellaBeach /> },
            { id: "company", label: "Company", icon: <FaBuilding /> },
          ]} />

          {guide ? (
            <>
              <HomeCard className={`${cardCls} ${show("rules")}`} icon={<FaTriangleExclamation />} iconClassName={`${ICON} bg-hr-late-soft text-hr-late-ink`}
                title="Lates and month end" subtitle={management ? "The steps as each employee sees them" : "What happens when you come late three times or more"}>
                <ol className="grid gap-x-5 max-sm:gap-y-0 sm:grid-cols-2 sm:gap-y-5 xl:grid-cols-4">
                  {guide.steps.map((x, i) => (
                    <li key={x.title} className="relative flex gap-3 max-sm:pb-5 max-sm:last:pb-0">
                      {i < guide.steps.length - 1 ? <span className="absolute bottom-0 left-[19px] top-10 w-0.5 bg-hr-leave-soft sm:hidden" aria-hidden /> : null}
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-primary text-[14px] text-white" aria-hidden>{STEP_ICONS[i]}</span>
                      <div className="min-w-0">
                        <h3 className="text-[13.5px] font-semibold leading-5"><span className="mb-0.5 block text-[11.5px] font-semibold leading-4 tracking-normal text-hr-primary">Step {i + 1}</span>{x.title}</h3>
                        <p className="mt-1 text-[13px] leading-[21px] text-hr-text">{x.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </HomeCard>

              <div className={`grid gap-x-[14px] gap-y-4 md:grid-cols-2 xl:grid-cols-3 ${show("rules")}`}>
                <HomeCard className={`${cardCls} flex flex-col`} bodyClassName={FILL} icon={<FaSun />} iconClassName={`${ICON} bg-hr-late-soft text-hr-late-ink`} title="Morning half-day leave" subtitle="Approved leave for the first half">
                  <OutcomeList items={guide.morning} />
                </HomeCard>
                <HomeCard className={`${cardCls} flex flex-col`} bodyClassName={FILL} icon={<FaMoon />} iconClassName={`${ICON} bg-hr-half-soft text-hr-primary`} title="Afternoon half-day leave" subtitle="Approved leave for the second half">
                  <OutcomeList items={guide.afternoon} />
                </HomeCard>
                <HomeCard className={`${cardCls} flex flex-col md:max-xl:col-span-2`} bodyClassName={FILL} icon={<FaCircleHalfStroke />} iconClassName={`${ICON} bg-hr-absent-soft`} title="Coming late and leaving early" subtitle="When both happen on the same day">
                  <OutcomeList items={guide.both} />
                  <p className="mt-3 rounded-xl bg-hr-fill px-3.5 py-2.5 text-[12.5px] leading-5 text-hr-primary">
                    {management
                      ? <>Employee pages, HR lists, exports and payroll all use these rules.{data.checkout_after ? <> Punches after <b className="font-semibold">{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}</>
                      : <>Wrong or missing punch? Regularize the day from <b className="font-semibold">Daily records</b>.</>}
                  </p>
                </HomeCard>
              </div>
            </>
          ) : (
              <HomeCard className={`${cardCls} ${show("rules")}`} icon={<FaHourglassHalf />} iconClassName={`${ICON} bg-hr-absent-soft`} title="Hours and credit" subtitle="How worked hours turn into payable days">
                <dl className="grid gap-x-4 gap-y-3 xl:grid-cols-2">{rulesIn(rules, "other").map((r) => <RuleRow key={r.label} rule={r} />)}</dl>
                <p className="mt-3.5 rounded-xl bg-hr-late-soft px-3.5 py-2.5 text-[12px] leading-[19px] text-hr-late-ink">
                  Lates are counted from your first punch of the day, and every 3 in a month count as 1 leave.
                  {data.checkout_after ? <> Punches after <b>{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}
                </p>
              </HomeCard>
          )}

          {data.sandwich ? (
            <HomeCard className={`${cardCls} ${show("rules")}`} icon={<FaLayerGroup />} iconClassName={`${ICON} bg-hr-absent-soft`} title={data.sandwich.policy_name} subtitle="Weekly offs and holidays next to an absence">
              <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">{sandwichGuide(data.sandwich).map((x) => <div key={x.title}><dt className="text-[13.5px] font-semibold leading-5">{x.title}</dt><dd className="mt-1 text-[13px] leading-[21px] text-hr-text">{x.text}</dd></div>)}</dl>
            </HomeCard>
          ) : null}

          {/* Company details: every row fills its width and its cards share one height */}
          <div className={`grid gap-x-[14px] gap-y-4 transition-opacity md:grid-cols-2 xl:grid-cols-6 ${view === "rules" ? "max-lg:hidden" : ""} ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`${cardCls} xl:col-span-2 ${show("leave")}`} icon={<FaUmbrellaBeach />} iconClassName={`${ICON} bg-hr-success-soft text-hr-success-ink`} title="Leave policy"
              subtitle={data.leave_year ? `Leave year ${fmtDate(data.leave_year.year_from)} – ${fmtDate(data.leave_year.year_to)}` : "From the biometric leave setup"}>
              {data.leave_types.length ? <ul className="space-y-2">{data.leave_types.map((l) => <LeaveType key={l.id} l={l} policy={policy} />)}</ul> : <HomeEmpty>No leave types configured.</HomeEmpty>}
            </HomeCard>

            <HomeCard bodyClassName={FILL} className={`${cardCls} flex flex-col xl:col-span-2 ${show("company")}`} icon={<FaRegClock />} iconClassName={`${ICON} bg-hr-half-soft text-hr-primary`} title="Company shifts" subtitle="All shifts set in the biometric system">
              {data.essl_shifts.length ? (
                <ul className="flex flex-1 flex-col divide-y divide-hr-line text-[12.5px]">
                  {data.essl_shifts.map((s) => (
                    <li key={s.short_name} className="flex flex-1 items-center justify-between gap-3 py-2">
                      <span className="min-w-0 font-semibold leading-5">{s.shift_name} <span className="font-normal text-hr-muted">({s.short_name})</span></span>
                      <span className="shrink-0 text-right leading-5 tabular-nums">{fmtShiftTime(s.begin_time)} – {fmtShiftTime(s.end_time)}{s.duration_min ? <span className="block text-[11.5px] leading-4 text-hr-muted">{fmtDuration(s.duration_min)}</span> : null}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No company shifts configured.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} md:max-lg:col-span-1 xl:col-span-2 ${show("company")}`} icon={<FaFingerprint />} iconClassName={`${ICON} bg-hr-absent-soft`} title="Biometric machines" subtitle={management ? "Where employees punch" : "Where you can punch"}>
              {data.devices.length ? (
                <ul className="divide-y divide-hr-line text-[12.5px]">
                  {data.devices.map((d) => (
                    <li key={d.device_name} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-hr-success-soft text-[12px] text-hr-success-ink sm:h-8 sm:w-8 sm:rounded-xl sm:text-[14px]" aria-hidden><FaFingerprint /></span>
                      <span className="min-w-0 flex-1 font-semibold capitalize leading-5">{d.device_name}</span>
                      <span className="text-right text-[11.5px] text-hr-muted">{d.direction === "altinout" ? "Alternate in/out" : d.direction ?? "—"}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No machines registered.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} xl:col-span-3 ${show("leave")}`} icon={<FaGift />} iconClassName={`${ICON} bg-hr-leave-soft text-hr-leave-ink`} title="Holidays" subtitle={data.holidays.length ? `${data.holidays.length} published` : "This year"}>
              {data.holidays.length ? (
                <ul className="divide-y divide-hr-line text-[12.5px]">
                  {data.holidays.map((h) => (
                    <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <span className="min-w-0 flex-1 font-semibold leading-5">{h.holiday_name}
                        {h === nextHoliday ? <span className="ml-2 whitespace-nowrap rounded-md bg-hr-half-soft px-1.5 py-0.5 text-[11px] text-hr-primary">Next</span> : null}</span>
                      <span className="text-right leading-5 text-hr-muted">{fmtDate(h.holiday_date)}{h.end_date && h.end_date !== h.holiday_date ? ` – ${fmtDate(h.end_date)}` : ""}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No holidays published for this year.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} max-lg:col-span-full lg:max-xl:col-span-2 xl:col-span-3 ${show("company")}`} icon={<FaTags />} iconClassName={`${ICON} bg-hr-leave-soft text-hr-leave-ink`} title="Status codes" subtitle="Used by the biometric system on daily records">
              {data.status_codes.length ? (
                <ul className="flex flex-wrap gap-2">
                  {data.status_codes.map((s) => (
                    <li key={`${s.code}${s.label}`} className="inline-flex items-center gap-2 rounded-xl border border-hr-line bg-white py-1.5 pl-1.5 pr-3 text-[12px]">
                      <b className={`flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[11px] ${CODE_TONE[s.code] ?? BLUE}`}>{s.code}</b>{s.label}
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No status codes yet.</HomeEmpty>}
            </HomeCard>

            {management ? (
              <HomeCard className={`${cardCls} col-span-full ${show("company")}`} icon={<FaPalette />} iconClassName={`${ICON} bg-hr-late-soft text-hr-late-ink`} title="Status colours" subtitle="Used on every attendance page">
                <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
                  {STATUS_MEANING.map((s) => (
                    <li key={s.kind} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${DAY_STYLE[s.kind].cell}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] ${DAY_STYLE[s.kind].solid}`} aria-hidden>{DAY_STYLE[s.kind].icon}</span>
                      <span className="min-w-0"><b className="block text-[13px] font-semibold leading-5">{DAY_STYLE[s.kind].label}</b><span className="block text-[12px] leading-[18px] text-hr-text">{policy ? s.policy : s.basic}</span></span>
                    </li>
                  ))}
                </ul>
              </HomeCard>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
