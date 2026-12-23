import { fmtDate } from "@/lib/employeePortal";

export type TaskPerson = { user_id: number; user_name: string; user_image: string | null };

/** A task assigned to the signed-in employee (/api/task-management/get-my-tasks). */
export type MyTask = {
  task_id: number; employee_id: number; task_title: string; task_description?: string | null;
  task_priority: string; task_status: string; complete_status: string;
  task_start_date: string; task_deadline: string; employee_completed_at?: string | null; manager_remarks?: string | null;
  assigned_by_id: number; assigned_by_name?: string; assigned_by_profile_image?: string | null;
  reporting_manager_id: number; reporting_manager_name?: string; reporting_manager_profile_image?: string | null;
  created_at?: string; updated_at?: string;
};

/** Where a task stands, combining the employee's status with the manager's review. */
export type TaskStage = "new" | "received" | "in-progress" | "delay" | "review" | "approved" | "rejected";

export function taskStage(t: Pick<MyTask, "task_status" | "complete_status">): TaskStage {
  if (t.task_status === "completed") return t.complete_status === "approved" ? "approved" : "review";
  if (t.task_status === "in-progress" || t.task_status === "delay") return t.task_status;
  // a rejected task goes back to "pending" until the employee works on it again
  if (t.complete_status === "rejected") return "rejected";
  return t.task_status === "received" ? "received" : "new";
}

export const isOpenTask = (t: MyTask) => t.task_status !== "completed";
export const isOverdue = (t: MyTask, now: number) => isOpenTask(t) && new Date(t.task_deadline).getTime() < now;

/** Whole calendar days from today to a date; negative when it is in the past. */
export function daysUntil(value: string, now: number) {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((midnight(new Date(value)) - midnight(new Date(now))) / 86400000);
}

export function dueLabel(t: MyTask, now: number): { text: string; tone: "late" | "soon" | "calm" | "done" } {
  if (!isOpenTask(t)) return { text: t.employee_completed_at ? `Submitted ${localDate(t.employee_completed_at)}` : "Submitted", tone: "done" };
  const days = daysUntil(t.task_deadline, now);
  if (Number.isNaN(days)) return { text: "No deadline", tone: "calm" };
  if (isOverdue(t, now)) return { text: days === 0 ? "Overdue today" : `Overdue by ${-days} day${days === -1 ? "" : "s"}`, tone: "late" };
  if (days === 0) return { text: "Due today", tone: "soon" };
  if (days === 1) return { text: "Due tomorrow", tone: "soon" };
  return { text: `${days} days left`, tone: days <= 3 ? "soon" : "calm" };
}

/** API dates are full timestamps, so show them in the employee's own time zone. */
export function localDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString("en-IN", opts) : fmtDate(null);
}
