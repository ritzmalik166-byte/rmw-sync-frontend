import { StatusChip, type Tone } from "@/components/portal-dashboard/kit";
import { type AttendanceDay, type DayStatus, isLateDay } from "@/lib/employeePortal";

const DAY_LOOK: Record<DayStatus, { label: string; tone: Tone }> = {
  present: { label: "Present", tone: "green" }, half_day: { label: "Half day", tone: "blue" }, absent: { label: "Absent", tone: "red" }, leave: { label: "On leave", tone: "violet" },
  weekly_off: { label: "Weekly off", tone: "gray" }, holiday: { label: "Holiday", tone: "gray" }, other: { label: "Other", tone: "gray" }, pending: { label: "No punch yet", tone: "amber" },
  no_record: { label: "No record", tone: "gray" }, upcoming: { label: "Upcoming", tone: "gray" },
};

/** The word and colour for one day. A day that has started counts as present; late is shown as its own state. */
export function dayLook(d: AttendanceDay | null | undefined): { label: string; tone: Tone } {
  if (!d) return { label: "–", tone: "gray" };
  const status = d.status === "pending" && d.check_in ? "present" : d.status;
  return status === "present" && isLateDay(d) ? { label: "Late", tone: "amber" } : DAY_LOOK[status] ?? DAY_LOOK.other;
}

export function DayStatusChip({ day }: { day: AttendanceDay | null | undefined }) {
  const look = dayLook(day);
  return <StatusChip tone={look.tone}>{look.label}</StatusChip>;
}
