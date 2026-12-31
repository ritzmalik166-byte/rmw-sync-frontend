import { fmtDate } from "@/lib/employeePortal";

/** Sandwich policy: weekly offs and holidays next to an unapproved absence are unpaid too. Worked out on the server: server/services/policy/sandwichRules.js. */

export type SandwichRules = {
  policy_name: string; enabled: number; applies_when: "after" | "before" | "either" | "both"; count_weekly_offs: number; count_holidays: number;
  leave_rule: "approved_before" | "applied_before" | "approved" | "none"; notice_days: number; half_day_counts: number; min_off_days: number;
  /** 0 = no limit. */ max_days: number; day_value: number; free_per_month: number;
};
export type SandwichItem = {
  month: string; from: string; to: string; absent_on: string[]; side: "after" | "before" | "both"; /** Days of pay lost, on top of the absence itself. */ days: number; waived: boolean; note: string;
  off_days: { date: string; kind: "weekly_off" | "holiday"; name: string | null; lop: number }[];
};
/** One person's month. Null when the organization has no sandwich policy in that month. */
export type SandwichMonth = { days: number; items: SandwichItem[]; rules: (SandwichRules & { effective_from: string }) | null } | null;

const num = (n: number) => String(Math.round(n * 100) / 100);
export const dayCount = (n: number) => `${num(n)} ${n === 1 ? "day" : "days"}`;
export const breakDates = (s: Pick<SandwichItem, "from" | "to">) => {
  const f = (d: string) => fmtDate(d, { weekday: "short", day: "numeric", month: "short" });
  return s.from === s.to ? f(s.from) : `${f(s.from)} – ${f(s.to)}`;
};

const offs = (r: SandwichRules) => (r.count_weekly_offs && r.count_holidays ? "weekly offs and holidays" : r.count_holidays ? "holidays" : "weekly offs");
const ABSENCE: Record<SandwichRules["applies_when"], string> = {
  after: "the working day right after", before: "the working day right before", either: "the working day right before or right after", both: "both the working day before and the one after",
};
const LEAVE: Record<SandwichRules["leave_rule"], (r: SandwichRules) => string> = {
  approved_before: (r) => `Leave that was ${asked(r)} and approved before that day. Asking on the same day, or approval afterwards, is too late.`,
  applied_before: (r) => `Leave that was ${asked(r)}, once it is approved.`,
  approved: () => "Any approved leave, even if it is approved later.",
  none: () => "Nothing. Approved leave next to a break makes a sandwich as well.",
};
const asked = (r: SandwichRules) => (r.notice_days ? `asked for at least ${dayCount(r.notice_days)} ahead` : "asked for in advance or on the day");

/** Days of pay lost for a break with these days off: the absence and the sandwich days together. */
function lost(r: SandwichRules, weeklyOffs: number, holidays: number) {
  let n = (r.count_weekly_offs ? weeklyOffs : 0) + (r.count_holidays ? holidays : 0);
  if (n < r.min_off_days) n = 0;
  if (r.max_days) n = Math.min(n, r.max_days);
  return n * r.day_value + (r.applies_when === "both" ? 2 : 1);
}
/** What the rules do in two well-known weeks, without a leave that protects. */
export function sandwichExamples(r: SandwichRules): { when: string; lost: number }[] {
  const away = r.applies_when === "before" ? "absent on Friday" : r.applies_when === "both" ? "absent on Friday and Monday" : "absent on Monday";
  const long = r.applies_when === "before" ? "Saturday, Sunday off and a holiday on Monday, absent on Friday" : r.applies_when === "both" ? "Holiday on Friday, Saturday and Sunday off, absent on Thursday and Monday" : "Holiday on Friday, Saturday and Sunday off, absent on Monday";
  return [{ when: `Saturday and Sunday off, ${away}`, lost: lost(r, 2, 0) }, { when: long, lost: lost(r, 2, 1) }];
}

/** The rules in plain words, for employees and HR. */
export function sandwichGuide(r: SandwichRules): { title: string; text: string }[] {
  const limits = [
    r.min_off_days > 1 && `Breaks shorter than ${dayCount(r.min_off_days)} are left alone.`, r.max_days > 0 && `At most ${dayCount(r.max_days)} for one break.`,
    r.free_per_month > 0 && `The first ${r.free_per_month === 1 ? "one" : r.free_per_month} in a month ${r.free_per_month === 1 ? "costs" : "cost"} nothing.`,
  ].filter(Boolean).join(" ");
  return [
    { title: "When it applies", text: `You are absent on ${ABSENCE[r.applies_when]} your ${offs(r)}.${r.half_day_counts ? " A half day off counts as an absence too." : ""}` },
    { title: "What it costs", text: `Each of those ${offs(r)} becomes ${dayCount(r.day_value)} of loss of pay, on top of the day you missed.${limits ? ` ${limits}` : ""}` },
    { title: "What keeps them paid", text: LEAVE[r.leave_rule](r) },
    { title: "Example", text: sandwichExamples(r).map((x) => `${x.when}: ${dayCount(x.lost)} of pay lost.`).join(" ") },
  ];
}
