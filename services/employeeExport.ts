import { saveBlob } from "@/services/payroll";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

/** "separate": an Excel file for each person, in a ZIP. "single": one Excel file with a tab for each person. */
export type ExportMode = "separate" | "single";

/** Downloads everything about these employees except attendance. The server makes the file (server/services/org/employeeWorkbook.js). */
export async function downloadEmployeeInformation(token: string, orgId: number, userIds: number[], mode: ExportMode) {
  const res = await fetch(`${API_URL}/api/employees/export-information`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ org_id: orgId, user_ids: userIds, mode }),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json?.message || `Could not export the employee information (${res.status}).`);
  }
  const name = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
  saveBlob(await res.blob(), name || (userIds.length > 1 && mode === "separate" ? "Employee_information.zip" : "Employee_information.xlsx"));
  return { withSalary: res.headers.get("X-Salary-Included") !== "0" };
}
