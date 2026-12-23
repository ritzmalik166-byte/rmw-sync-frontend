import { ATTENDANCE_RULE_LABELS } from "@/lib/attendanceRules";

/** An organization's own attendance policy (server: org_attendance_policy). Times are "HH:MM". */
export type AttendancePolicy = {
  effective_from: string;
  on_time_until: string; late_until: string; noon: string;
  second_half_in_by: string; second_half_grace: string;
  early_out_from: string; half_day_out_from: string; full_day_out: string;
  leaves_per_cycle: number; tickets_per_cycle: number; cycle_months: number; decision_days: number;
  lates_per_absent: number; late_absent_days: number;
};

export type RuleGroupId = "in" | "out" | "half_leave" | "month";
export type RuleLabel = { label: string; value: string; group?: RuleGroupId };

/** "9:45 AM"; the space does not break, so a time never splits over two lines. */
function clock(hhmm: string, shift = 0) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + shift;
  const hour = Math.floor(t / 60);
  return `${((hour + 11) % 12) + 1}:${String(t % 60).padStart(2, "0")}\u00a0${hour < 12 ? "AM" : "PM"}`;
}
const days = (n: number, w = "day") => `${n} ${w}${n === 1 ? "" : "s"}`;
const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** The rules in plain words. Organizations without their own policy keep the older built-in wording. */
export function attendanceRuleLabels(p: AttendancePolicy | null | undefined): readonly RuleLabel[] {
  if (!p) return ATTENDANCE_RULE_LABELS;
  const n = p.lates_per_absent, d = p.late_absent_days, cycle = days(p.cycle_months, "month");
  return [
    { group: "in", label: "On time", value: `${clock(p.on_time_until)} or earlier` },
    { group: "in", label: "Late", value: `${clock(p.on_time_until, 1)} to ${clock(p.late_until)}` },
    { group: "in", label: "Half day", value: `After ${clock(p.late_until)}` },
    { group: "in", label: "Leave", value: `After ${clock(p.noon)} and leaving before ${clock(p.full_day_out)}` },
    { group: "out", label: "Full day", value: `${clock(p.full_day_out)} or later` },
    { group: "out", label: "Half day", value: `${clock(p.half_day_out_from)} to ${clock(p.full_day_out, -1)}` },
    { group: "out", label: "Half day + late", value: `${clock(p.early_out_from)} to ${clock(p.half_day_out_from, -1)}` },
    { group: "out", label: "Leave", value: `Before ${clock(p.early_out_from)}` },
    { group: "half_leave", label: "Late in and early out", value: `Punch in ${clock(p.on_time_until, 1)} to ${clock(p.late_until)} and out before ${clock(p.full_day_out)}: half day + late` },
    { group: "half_leave", label: "Morning half-day leave", value: `Punch in by ${clock(p.second_half_in_by)}. After ${clock(p.second_half_grace)} it is a half day + late. Leaving before ${clock(p.full_day_out)} makes it a leave.` },
    { group: "half_leave", label: "Afternoon half-day leave", value: `Come on time and punch out at ${clock(p.half_day_out_from)} or later. Before ${clock(p.early_out_from)} it is a leave.` },
    { group: "half_leave", label: "Wrong or missing punch", value: `Regularize the day. You have ${days(p.tickets_per_cycle, "ticket")} for every ${cycle}.` },
    { group: "month", label: "Lates in a month", value: `${n} lates = ${days(d)} of unpaid leave, ${n * 2} lates = ${days(d * 2)}` },
    { group: "month", label: "Casual leave", value: `${days(p.leaves_per_cycle)} for every ${cycle}` },
    { group: "month", label: "Month end", value: "You get an alert and an email if your lates became leave. Use casual leave, or have the day deducted from salary." },
    { group: "month", label: "If you do not choose", value: `After the ${ordinal(p.decision_days)} of the next month, casual leave is used automatically. Without casual leave, it is deducted from salary.` },
  ];
}

/** What a day turns into. Drives the colour on the page and in the exports. */
export type RuleTone = "good" | "late" | "half" | "bad" | "info";
export type RuleOutcome = { when: string; result: string; tone: RuleTone };
export type PolicyGuide = {
  punchIn: RuleOutcome[]; punchOut: RuleOutcome[]; both: RuleOutcome[];
  morning: RuleOutcome[]; afternoon: RuleOutcome[];
  steps: { title: string; text: string }[];
  help: { title: string; value: string; text: string }[];
};

/** The policy as short "when → counts as" lines, for the rules page and its Excel / PDF copies. */
export function policyGuide(p: AttendancePolicy): PolicyGuide {
  const cycle = days(p.cycle_months, "month"), n = p.lates_per_absent, d = p.late_absent_days;
  const full = clock(p.full_day_out), out = clock(p.half_day_out_from), early = clock(p.early_out_from), grace = clock(p.second_half_grace);
  const FULL = "Full day", HALF = "Half day", HALF_LATE = "Half day + late", LEAVE = "Leave";
  return {
    punchIn: [
      { when: `By ${clock(p.on_time_until)}`, result: "On time", tone: "good" },
      { when: `${clock(p.on_time_until, 1)} – ${clock(p.late_until)}`, result: "Late", tone: "late" },
      { when: `${clock(p.late_until, 1)} – ${grace}`, result: HALF, tone: "half" },
      { when: `After ${grace}`, result: HALF_LATE, tone: "late" },
    ],
    punchOut: [
      { when: `Before ${early}`, result: LEAVE, tone: "bad" },
      { when: `${early} – ${clock(p.half_day_out_from, -1)}`, result: HALF_LATE, tone: "late" },
      { when: `${out} – ${clock(p.full_day_out, -1)}`, result: HALF, tone: "half" },
      { when: `${full} or later`, result: FULL, tone: "good" },
    ],
    both: [
      { when: `Late in, and out ${out} – ${clock(p.full_day_out, -1)}`, result: HALF_LATE, tone: "late" },
      { when: `In after ${clock(p.noon)}, and out before ${full}`, result: LEAVE, tone: "bad" },
    ],
    morning: [
      { when: `Punch in by ${clock(p.second_half_in_by)} (${grace} at the latest)`, result: HALF, tone: "half" },
      { when: `Punch in after ${grace}`, result: HALF_LATE, tone: "late" },
      { when: `Punch out before ${full}`, result: LEAVE, tone: "bad" },
    ],
    afternoon: [
      { when: `Come on time and punch out at ${out} or later`, result: HALF, tone: "half" },
      { when: `Punch in after ${clock(p.on_time_until)}, or out ${early} – ${clock(p.half_day_out_from, -1)}`, result: HALF_LATE, tone: "late" },
      { when: `Punch out before ${early}`, result: LEAVE, tone: "bad" },
    ],
    steps: [
      { title: `${n} lates = ${days(d)} of leave`, text: `Lates are added up every month. ${n * 2} lates count as ${days(d * 2)}. It is unpaid unless casual leave covers it.` },
      { title: "You get an alert", text: "On the last day of the month you are told in the bell, on the attendance page and by email." },
      { title: `Choose by the ${ordinal(p.decision_days)}`, text: "Use your casual leave to save your pay, or have the day deducted from your salary." },
      { title: "No choice made?", text: "Casual leave is used automatically. If none is left, the day is deducted from your salary." },
    ],
    help: [
      { title: "Casual leave", value: days(p.leaves_per_cycle), text: `For every ${cycle}. Unused days are not carried forward.` },
      { title: "Correction tickets", value: String(p.tickets_per_cycle), text: `For every ${cycle}. Use one to regularize a wrong or missing punch.` },
    ],
  };
}
