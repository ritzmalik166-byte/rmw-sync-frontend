"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBell, FaBriefcase, FaBuilding, FaCalculator, FaCalendarCheck, FaCheck, FaCircleHalfStroke,
  FaFileExcel, FaFilePdf, FaFingerprint, FaCalendarDays, FaGift, FaHourglassHalf, FaMoon, FaMugHot, FaPalette, FaPenToSquare, FaPersonWalkingArrowRight, FaPlane, FaRegClock,
  FaRotateRight, FaScaleBalanced, FaSun, FaTags, FaTriangleExclamation, FaUmbrellaBeach, FaWallet, FaXmark,
} from "react-icons/fa6";
import { type RuleLabel, type RuleOutcome, type RuleTone, attendanceRuleLabels, policyGuide } from "@/lib/attendancePolicy";
import { type RulesData, fmtDate, fmtDuration, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { downloadRulesExcel, downloadRulesPdf } from "@/lib/exportRulesPolicy";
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
  good: { tile: DAY_STYLE.present.cell, badge: "bg-[#d3f0da] text-[#0a6b3d]", solid: GREEN, icon: <FaCheck /> },
  late: { tile: DAY_STYLE.late.cell, badge: "bg-[#ffdcb5] text-[#8f3f00]", solid: ORANGE, icon: <FaRegClock /> },
  half: { tile: DAY_STYLE.half_day.cell, badge: "bg-[#fdebb3] text-[#6e4800]", solid: AMBER, icon: <FaCircleHalfStroke /> },
  bad: { tile: DAY_STYLE.absent.cell, badge: "bg-[#fdd9de] text-[#a50e30]", solid: RED, icon: <FaXmark /> },
  info: { tile: DAY_STYLE.today.cell, badge: "bg-[#ece5ff] text-[#4a29b0]", solid: PURPLE, icon: <FaScaleBalanced /> },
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
const ICON = "max-sm:h-8 max-sm:w-8 max-sm:text-[15px]";
const FILL = "flex flex-1 flex-col pt-1!"; // rows share the full height of the card
const cardCls = "min-w-0 lg:max-[1399px]:px-3.5!";

function RuleRow({ rule }: { rule: Rule }) {
  const look = LOOK[rule.label] ?? FALLBACK;
  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] sm:h-9 sm:w-9 sm:rounded-xl sm:text-[15px] ${look.tone}`} aria-hidden>{look.icon}</span>
      <div className="min-w-0">
        <dt className="text-[14px] font-semibold leading-5">{look.name ?? rule.label}</dt>
        <dd className="text-[13.5px] leading-5 text-[#3b3f6b]">{rule.value}</dd>
      </div>
    </div>
  );
}

function RuleGroup({ title, icon, rules }: { title: string; icon: ReactNode; rules: Rule[] }) {
  return (
    <section className="min-w-0 rounded-xl border border-[#e4d8dc] bg-white/55 px-3.5 py-3 md:px-4">
      <h3 className="flex items-center gap-2 text-[15.5px] font-bold leading-6 tracking-[-0.02em]"><span className="text-[14px] text-[#5a34cb]" aria-hidden>{icon}</span>{title}</h3>
      <dl className="mt-2 space-y-2">{rules.map((r) => <RuleRow key={r.label} rule={r} />)}</dl>
    </section>
  );
}

/** The day from left to right (top to bottom on phones): each time range and what it counts as. */
function DayBand({ title, icon, items }: { title: string; icon: ReactNode; items: RuleOutcome[] }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 flex items-center gap-2 text-[15px] font-bold leading-6 tracking-[-0.02em]"><span className="text-[14px] text-[#5a34cb]" aria-hidden>{icon}</span>{title}</h3>
      <ol className="grid gap-1.5 sm:grid-cols-4 sm:gap-2">
        {items.map((x) => (
          <li key={x.when} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 sm:flex-col sm:items-start sm:gap-2 sm:py-3 ${TONE[x.tone].tile}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] ${TONE[x.tone].solid}`} aria-hidden>{TONE[x.tone].icon}</span>
            <p className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:block">
              <b className="block text-[14.5px] font-bold leading-5 tracking-[-0.01em]">{x.result}</b>
              <span className="block text-right text-[13px] leading-[18px] text-[#3b3f6b] tabular-nums sm:mt-0.5 sm:text-left">{x.when}</span>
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
    <ul className="flex flex-1 flex-col divide-y divide-[#efe7ec]">
      {items.map((x) => (
        <li key={x.when} className="flex flex-1 items-center justify-between gap-3 py-2.5">
          <span className="min-w-0 text-[14px] leading-5 text-[#2f3263]">{x.when}</span>
          <span className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold leading-6 ${TONE[x.tone].badge}`}>{x.result}</span>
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
    <li className="rounded-xl border border-[#e9e0e6] bg-white/60 p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-[#deecfd] px-1.5 text-[13px] font-bold text-[#0b57b0]">{l.short_name ?? <FaPlane aria-hidden />}</span>
        <h3 className="min-w-0 flex-1 text-[14.5px] font-semibold leading-5">{l.leave_type_name}</h3>
        <dl className="flex shrink-0 gap-4 text-right">
          {[policy ? [`Per ${policy.cycle_months} months`, policy.leaves_per_cycle] : ["Per year", num(l.yearly_limit)], ["Carry fwd", policy ? 0 : num(l.carry_forward_limit)]].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse"><dt className="text-[11.5px] leading-4 text-[#4a4d78]">{k}</dt><dd className="text-[17px] font-bold leading-5 tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </div>
      <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[#efe7ec] pt-2 text-[12.5px] leading-[18px]">
        {facts.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-2"><dt className="text-[#4a4d78]">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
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
  const btnCls = "inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-3.5 text-[14px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] disabled:pointer-events-none disabled:opacity-50 max-md:h-11 md:flex-none";
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art="/portal/employee/art-hourglass.webp" title="Rules & policy"
          subtitle={policy ? `${management ? "For everyone" : "How your day is counted"}, from ${fmtDate(policy.effective_from, { day: "numeric", month: "short", year: "numeric" })}` : management ? "How attendance is counted" : "How your day is counted"} actions={
          <>
            {management ? (
              <Link href={`/dashboard/${orgId}/attendance-management/manage-attendance`} aria-label="Back to attendance" title="Attendance" className={`${btnCls} max-sm:flex-none`}>
                <FaCalendarDays className="text-[#5a34cb]" aria-hidden /> <span className="max-sm:hidden xl:max-[1499px]:hidden">Attendance</span>
              </Link>
            ) : null}
            <button type="button" onClick={() => void exportAs("excel")} disabled={!data || exporting !== null} className={btnCls}>
              <FaFileExcel className="text-[#0b8a4c]" aria-hidden /> {exporting === "excel" ? "Preparing…" : "Excel"}
            </button>
            <button type="button" onClick={() => void exportAs("pdf")} disabled={!data || exporting !== null} className={btnCls}>
              <FaFilePdf className="text-[#d3123f]" aria-hidden /> {exporting === "pdf" ? "Preparing…" : "PDF"}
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
          icon={<FaRegClock />} iconClassName={`${ICON} bg-[#eee1fd] text-[#6b2fd0]`} title={management ? "Key facts" : "Your shift"}
          subtitle={management ? "The numbers people ask about most" : myShift ? `${myShift.name} · ${myShift.source}` : "Not assigned"}>
          {data ? (
            <>
              {management ? (
                <div className="flex min-h-[104px]">
                  <HistoryTiles items={policy ? [
                    { k: "On time by", v: fmtShiftTime(policy.on_time_until), icon: <FaCheck />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
                    { k: "Late until", v: fmtShiftTime(policy.late_until), icon: <FaRegClock />, bg: "bg-[#ffe6c4]", fg: "text-[#d95f00]" },
                    { k: "Full day", v: fmtShiftTime(policy.full_day_out), icon: <FaArrowRightFromBracket />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
                  ] : [
                    { k: "Shifts", v: data.essl_shifts.length, icon: <FaRegClock />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
                    { k: "Leaves", v: data.leave_types.length, icon: <FaUmbrellaBeach />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
                    { k: "Holidays", v: data.holidays.length, icon: <FaGift />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
                  ]} />
                </div>
              ) : myShift ? (
                <div className="flex min-h-[104px]">
                  <HistoryTiles items={[
                    { k: "Starts", v: fmtShiftTime(myShift.from), icon: <FaArrowRightToBracket />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
                    { k: "Ends", v: fmtShiftTime(myShift.to), icon: <FaArrowRightFromBracket />, bg: "bg-[#fde2e6]", fg: "text-[#d3123f]" },
                    policy ? { k: "Full day", v: fmtShiftTime(policy.full_day_out), icon: <FaCheck />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" }
                      : { k: "Leaves", v: data.leave_types.length, icon: <FaUmbrellaBeach />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
                  ]} />
                </div>
              ) : <HomeEmpty>No shift assigned yet. Contact HR.</HomeEmpty>}
              <dl className="flex flex-1 flex-col justify-evenly divide-y divide-[#efe7ec] text-[14px] leading-5">
                {[
                  { k: "Weekly off", v: data.weekly_off_days?.join(" & "), icon: <FaMugHot />, tone: "bg-[#e9e5f1] text-[#5c5f82]" },
                  ...(guide?.help.map((h, i) => ({ k: h.title, v: h.value, note: h.text, icon: i ? <FaPenToSquare /> : <FaUmbrellaBeach />, tone: i ? "bg-[#ece5ff] text-[#5a34cb]" : "bg-[#dcf1de] text-[#0a7f45]" })) ?? []),
                  { k: "Next holiday", v: nextHoliday ? `${nextHoliday.holiday_name}, ${fmtDate(nextHoliday.holiday_date, { day: "numeric", month: "short" })}` : null, icon: <FaGift />, tone: "bg-[#eee1fd] text-[#6b2fd0]" },
                ].filter((x) => x.v).map((x) => (
                  <div key={x.k} className="flex items-center gap-3 py-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] ${x.tone}`} aria-hidden>{x.icon}</span>
                    <dt className="min-w-0 flex-1 font-semibold">{x.k}{"note" in x ? <span className="block text-[12.5px] font-normal leading-[18px] text-[#4a4d78]">{x.note}</span> : null}</dt>
                    <dd className="shrink-0 text-right font-bold">{x.v}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : <div className="h-[140px]" />}
        </HomeCard>
      </div>

      {exportError ? <p role="alert" className="rounded-xl bg-[#fdd9de] px-4 py-2.5 text-[13.5px] font-medium text-[#9c0d2e]">{exportError}</p> : null}
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? (
        <div className="grid gap-[14px] lg:grid-cols-2" aria-busy="true" aria-label="Loading rules">
          {[0, 1].map((i) => <div key={i} className="h-[420px] animate-pulse rounded-[18px] bg-white/70" />)}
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
              <HomeCard className={`${cardCls} ${show("rules")}`} icon={<FaTriangleExclamation />} iconClassName={`${ICON} bg-[#ffdcb5] text-[#d95f00]`}
                title="Lates and month end" subtitle={management ? "The steps as each employee sees them" : "What happens when you come late three times or more"}>
                <ol className="grid gap-x-5 max-sm:gap-y-0 sm:grid-cols-2 sm:gap-y-5 xl:grid-cols-4">
                  {guide.steps.map((x, i) => (
                    <li key={x.title} className="relative flex gap-3 max-sm:pb-5 max-sm:last:pb-0">
                      {i < guide.steps.length - 1 ? <span className="absolute bottom-0 left-[19px] top-10 w-0.5 bg-[#e2d8f3] sm:hidden" aria-hidden /> : null}
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6b42e0] to-[#5a34cb] text-[16px] text-white shadow-[0_3px_8px_rgba(90,52,203,0.25)]" aria-hidden>{STEP_ICONS[i]}</span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold leading-5 tracking-[-0.01em]"><span className="mb-0.5 block text-[12px] font-semibold leading-4 tracking-normal text-[#5a34cb]">Step {i + 1}</span>{x.title}</h3>
                        <p className="mt-1 text-[14px] leading-[21px] text-[#3b3f6b]">{x.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </HomeCard>

              <div className={`grid gap-x-[14px] gap-y-4 md:grid-cols-2 xl:grid-cols-3 ${show("rules")}`}>
                <HomeCard className={`${cardCls} flex flex-col`} bodyClassName={FILL} icon={<FaSun />} iconClassName={`${ICON} bg-[#ffe6c4] text-[#d97a00]`} title="Morning half-day leave" subtitle="Approved leave for the first half">
                  <OutcomeList items={guide.morning} />
                </HomeCard>
                <HomeCard className={`${cardCls} flex flex-col`} bodyClassName={FILL} icon={<FaMoon />} iconClassName={`${ICON} bg-[#deecfd] text-[#0b57b0]`} title="Afternoon half-day leave" subtitle="Approved leave for the second half">
                  <OutcomeList items={guide.afternoon} />
                </HomeCard>
                <HomeCard className={`${cardCls} flex flex-col md:max-xl:col-span-2`} bodyClassName={FILL} icon={<FaCircleHalfStroke />} iconClassName={`${ICON} bg-[#ffc9cd]`} title="Coming late and leaving early" subtitle="When both happen on the same day">
                  <OutcomeList items={guide.both} />
                  <p className="mt-3 rounded-xl bg-[#f1ecff] px-3.5 py-2.5 text-[13.5px] leading-5 text-[#3b2a86]">
                    {management
                      ? <>Employee pages, HR lists, exports and payroll all use these rules.{data.checkout_after ? <> Punches after <b className="font-semibold">{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}</>
                      : <>Wrong or missing punch? Regularize the day from <b className="font-semibold">Daily records</b>.</>}
                  </p>
                </HomeCard>
              </div>
            </>
          ) : (
              <HomeCard className={`${cardCls} ${show("rules")}`} icon={<FaHourglassHalf />} iconClassName={`${ICON} bg-[#ffc9cd]`} title="Hours and credit" subtitle="How worked hours turn into payable days">
                <dl className="grid gap-x-4 gap-y-3 xl:grid-cols-2">{rulesIn(rules, "other").map((r) => <RuleRow key={r.label} rule={r} />)}</dl>
                <p className="mt-3.5 rounded-xl bg-[#ffefdd] px-3.5 py-2.5 text-[13px] leading-[19px] text-[#7d3a00]">
                  Lates are counted from your first punch of the day, and every 3 in a month count as 1 leave.
                  {data.checkout_after ? <> Punches after <b>{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}
                </p>
              </HomeCard>
          )}

          {/* Company details: every row fills its width and its cards share one height */}
          <div className={`grid gap-x-[14px] gap-y-4 transition-opacity md:grid-cols-2 xl:grid-cols-6 ${view === "rules" ? "max-lg:hidden" : ""} ${loading ? "opacity-60" : ""}`}>
            <HomeCard className={`${cardCls} xl:col-span-2 ${show("leave")}`} icon={<FaUmbrellaBeach />} iconClassName={`${ICON} bg-[#dcf1de] text-[#0a9f55]`} title="Leave policy"
              subtitle={data.leave_year ? `Leave year ${fmtDate(data.leave_year.year_from)} – ${fmtDate(data.leave_year.year_to)}` : "From the biometric leave setup"}>
              {data.leave_types.length ? <ul className="space-y-2">{data.leave_types.map((l) => <LeaveType key={l.id} l={l} policy={policy} />)}</ul> : <HomeEmpty>No leave types configured.</HomeEmpty>}
            </HomeCard>

            <HomeCard bodyClassName={FILL} className={`${cardCls} flex flex-col xl:col-span-2 ${show("company")}`} icon={<FaRegClock />} iconClassName={`${ICON} bg-[#deecfd] text-[#0b70e0]`} title="Company shifts" subtitle="All shifts set in the biometric system">
              {data.essl_shifts.length ? (
                <ul className="flex flex-1 flex-col divide-y divide-[#efe7ec] text-[13.5px]">
                  {data.essl_shifts.map((s) => (
                    <li key={s.short_name} className="flex flex-1 items-center justify-between gap-3 py-2">
                      <span className="min-w-0 font-semibold leading-5">{s.shift_name} <span className="font-normal text-[#4a4d78]">({s.short_name})</span></span>
                      <span className="shrink-0 text-right leading-5 tabular-nums">{fmtShiftTime(s.begin_time)} – {fmtShiftTime(s.end_time)}{s.duration_min ? <span className="block text-[12px] leading-4 text-[#4a4d78]">{fmtDuration(s.duration_min)}</span> : null}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No company shifts configured.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} md:max-lg:col-span-1 xl:col-span-2 ${show("company")}`} icon={<FaFingerprint />} iconClassName={`${ICON} bg-[#ffc9cd]`} title="Biometric machines" subtitle={management ? "Where employees punch" : "Where you can punch"}>
              {data.devices.length ? (
                <ul className="divide-y divide-[#efe7ec] text-[13.5px]">
                  {data.devices.map((d) => (
                    <li key={d.device_name} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#dcf1de] text-[13px] text-[#0a9f55] sm:h-9 sm:w-9 sm:rounded-xl sm:text-[16px]" aria-hidden><FaFingerprint /></span>
                      <span className="min-w-0 flex-1 font-semibold capitalize leading-5">{d.device_name}</span>
                      <span className="text-right text-[12.5px] text-[#4a4d78]">{d.direction === "altinout" ? "Alternate in/out" : d.direction ?? "—"}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No machines registered.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} xl:col-span-3 ${show("leave")}`} icon={<FaGift />} iconClassName={`${ICON} bg-[#eee1fd] text-[#6b2fd0]`} title="Holidays" subtitle={data.holidays.length ? `${data.holidays.length} published` : "This year"}>
              {data.holidays.length ? (
                <ul className="divide-y divide-[#efe7ec] text-[13.5px]">
                  {data.holidays.map((h) => (
                    <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <span className="min-w-0 flex-1 font-semibold leading-5">{h.holiday_name}
                        {h === nextHoliday ? <span className="ml-2 whitespace-nowrap rounded-md bg-[#ece5ff] px-1.5 py-0.5 text-[11.5px] text-[#5a34cb]">Next</span> : null}</span>
                      <span className="text-right leading-5 text-[#4a4d78]">{fmtDate(h.holiday_date)}{h.end_date && h.end_date !== h.holiday_date ? ` – ${fmtDate(h.end_date)}` : ""}</span>
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No holidays published for this year.</HomeEmpty>}
            </HomeCard>

            <HomeCard className={`${cardCls} max-lg:col-span-full lg:max-xl:col-span-2 xl:col-span-3 ${show("company")}`} icon={<FaTags />} iconClassName={`${ICON} bg-[#eee1fd] text-[#6b2fd0]`} title="Status codes" subtitle="Used by the biometric system on daily records">
              {data.status_codes.length ? (
                <ul className="flex flex-wrap gap-2">
                  {data.status_codes.map((s) => (
                    <li key={`${s.code}${s.label}`} className="inline-flex items-center gap-2 rounded-xl border border-[#e9e0e6] bg-white/60 py-1.5 pl-1.5 pr-3 text-[13px]">
                      <b className={`flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[11.5px] ${CODE_TONE[s.code] ?? BLUE}`}>{s.code}</b>{s.label}
                    </li>
                  ))}
                </ul>
              ) : <HomeEmpty>No status codes yet.</HomeEmpty>}
            </HomeCard>

            {management ? (
              <HomeCard className={`${cardCls} col-span-full ${show("company")}`} icon={<FaPalette />} iconClassName={`${ICON} bg-[#ffe6c4] text-[#d97a00]`} title="Status colours" subtitle="Used on every attendance page">
                <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
                  {STATUS_MEANING.map((s) => (
                    <li key={s.kind} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${DAY_STYLE[s.kind].cell}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[13px] ${DAY_STYLE[s.kind].solid}`} aria-hidden>{DAY_STYLE[s.kind].icon}</span>
                      <span className="min-w-0"><b className="block text-[14px] font-semibold leading-5">{DAY_STYLE[s.kind].label}</b><span className="block text-[13px] leading-[18px] text-[#3b3f6b]">{policy ? s.policy : s.basic}</span></span>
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
