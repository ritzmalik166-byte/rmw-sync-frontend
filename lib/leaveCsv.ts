import type { ManagedLeave } from "@/services/employeeLeaveManagement";

const ROLE: Record<string, string> = { reporting_manager: "Reporting manager", hr: "HR", admin: "Admin" };

/** Quotes a cell, and stops Excel from running text such as "=1+1" typed into a reason as a formula. */
function cell(value: unknown) {
  const text = String(value ?? "");
  return `"${(/^\s*[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}
const localTime = (v: string | null | undefined) => (v ? new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export function leavesTodayCsv(leaves: ManagedLeave[]) {
  const head = ["Employee code", "Employee", "Email", "Phone", "Team", "Leave type", "Duration", "Half", "From", "To", "Days", "Reason", "Status", "Approved by", "Approver role", "Approved on", "Remark", "All approver remarks", "Applied on"];
  const rows = leaves.map((l) => [
    l.emp_code, l.employee_name, l.employee_email, l.employee_phone, l.team_name, l.leave_type_name, l.leave_duration === "half_day" ? "Half day" : "Full day",
    l.session_info ? (l.session_info === "session_1" ? "Morning" : "Afternoon") : "", l.start_date, l.end_date, l.leave_days, l.reason, "Approved",
    l.decision?.by, l.decision ? ROLE[l.decision.role] : "", localTime(l.decision?.at), l.decision?.comment,
    l.reviewers_info.filter((r) => r.review_comment).map((r) => `${r.reviewer_name} (${ROLE[r.approval_role]}, ${r.query_status}): ${r.review_comment}`).join(" | "), localTime(l.created_at),
  ]);
  return "\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n"); // the mark makes Excel read names as UTF-8
}

export function downloadLeavesToday(leaves: ManagedLeave[], today: string) {
  const url = URL.createObjectURL(new Blob([leavesTodayCsv(leaves)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `on-leave-${today}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
