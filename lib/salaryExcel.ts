import type { Workbook, Worksheet } from "exceljs";
import { type Payslip, type SalaryMonth, fmtDays, saveBlob, pfLimitText } from "@/services/payroll";

/** Excel copies of salaries: one month's slip, one person's history, or a register of many people. Totals are live formulas. */

const MONEY = '"₹"#,##0.00';
const INK = "FF0B0B4F";
const PURPLE = "FF5A34CB";
const fill = (argb: string) => ({ type: "pattern", pattern: "solid", fgColor: { argb } }) as const;
const DAY_LABEL: Record<string, string> = {
  present: "Present", regularized: "Regularized", half_day: "Half day", short_leave: "Short leave", absent: "Absent", paid_leave: "Paid leave",
  unpaid_leave: "Unpaid leave", weekly_off: "Weekly off", holiday: "Holiday", not_joined: "Before joining",
};

function title(ws: Worksheet, text: string, note: string, columns: number) {
  ws.addRow([text]);
  ws.addRow([note]);
  ws.mergeCells(1, 1, 1, columns);
  ws.mergeCells(2, 1, 2, columns);
  ws.getRow(1).height = 28;
  ws.getCell(1, 1).font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  ws.getCell(1, 1).fill = fill(PURPLE);
  ws.getCell(1, 1).alignment = { vertical: "middle", indent: 1 };
  ws.getCell(2, 1).font = { color: { argb: "FF4A4D78" } };
  ws.addRow([]);
}

function head(ws: Worksheet, cells: string[]) {
  const row = ws.addRow(cells);
  row.eachCell((c, i) => {
    c.font = { bold: true, color: { argb: INK } };
    c.fill = fill("FFECE5FF");
    c.alignment = { horizontal: i === 1 ? "left" : "right", wrapText: true, vertical: "middle" };
  });
  return row.number;
}

function strong(ws: Worksheet, row: number, columns: number) {
  for (let i = 1; i <= columns; i++) {
    ws.getCell(row, i).font = { bold: true, color: { argb: INK } };
    ws.getCell(row, i).fill = fill("FFD9F3E0");
  }
}

async function newBook() {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  const save = async (name: string) => {
    const buffer = await wb.xlsx.writeBuffer();
    saveBlob(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name);
  };
  return { wb, save };
}

function addSlipSheet(wb: Workbook, slip: Payslip, sheetName: string) {
  const e = slip.employee;
  const st = slip.calc?.structure;
  const status = slip.status === "finalized" ? "Final" : "Provisional, not yet finalized by HR";

  const ws = wb.addWorksheet(sheetName, { pageSetup: { paperSize: 9, fitToPage: true, fitToHeight: 1 } });
  ws.columns = [{ width: 34 }, { width: 18 }, { width: 18 }, { width: 18 }];
  title(ws, `Salary slip, ${slip.period_label}`, `${e?.organization.name ?? ""}  |  ${slip.payslip_no}  |  ${status}`, 4);
  const pairs: [string, string | number, string, string | number][] = [
    ["Name", e?.name ?? "-", "Employee code", e?.emp_code ?? "-"],
    ["Position", e?.designation ?? "-", "Department", e?.department ?? "-"],
    ["UAN", e?.uan ?? "Not added", "Bank account", e?.bank_account ?? "Not added"],
    ["Payable days", `${fmtDays(slip.payable_days)} of ${slip.pay_basis_days}`, "Loss of pay days", slip.lop_days],
    ["Present days", slip.present_days, "Half days", slip.half_days],
    ["Paid leave", slip.paid_leave_days, "Absent days", slip.absent_days],
    ["Weekly offs and holidays", slip.weekly_off_days + slip.holiday_days, "Late marks", slip.late_count],
    ...(slip.attendance?.sandwiches ? [["Sandwich days (in loss of pay)", slip.sandwich_days ?? 0, "", ""] as [string, string | number, string, string | number]] : []),
  ];
  for (const p of pairs) {
    const row = ws.addRow(p);
    for (const c of [1, 3]) row.getCell(c).font = { color: { argb: "FF4A4D78" } };
    for (const c of [2, 4]) { row.getCell(c).font = { bold: true, color: { argb: INK } }; row.getCell(c).alignment = { horizontal: "right" }; }
  }
  ws.addRow([]);

  const money = (row: number) => { for (const c of [2, 3]) ws.getCell(row, c).numFmt = MONEY; };
  const sum = (col: string, a: number, b: number, result: number) => ({ formula: `SUM(${col}${a}:${col}${b})`, result });
  const e0 = head(ws, ["Earnings", "Fixed", "Earned"]) + 1;
  const earn: [string, number, number][] = [
    ["Basic", st?.basic ?? 0, slip.earned_basic], ["House rent allowance", st?.hra ?? 0, slip.earned_hra],
    ...(slip.earned_conveyance ? [["Conveyance allowance", st?.conveyance ?? 0, slip.earned_conveyance] as [string, number, number]] : []),
    ...(slip.earned_medical ? [["Medical allowance", st?.medical ?? 0, slip.earned_medical] as [string, number, number]] : []),
    ["Special allowance", st?.special_allowance ?? 0, slip.earned_special],
  ];
  for (const x of earn) money(ws.addRow(x).number);
  const gross = ws.addRow(["Gross salary", sum("B", e0, e0 + earn.length - 1, slip.fixed_gross), sum("C", e0, e0 + earn.length - 1, slip.gross_earned)]).number;
  money(gross); strong(ws, gross, 3);
  ws.addRow([]);
  const d0 = head(ws, ["Deductions", "", "Amount"]) + 1;
  const cuts = ([["Provident fund (employee share)", slip.employee_pf], ["ESI", slip.esi_employee], ["Professional tax", slip.professional_tax], ["Income tax (TDS)", slip.tds]] as const)
    .filter(([, v], i) => i < 2 || v);
  for (const [k, v] of cuts) money(ws.addRow([k, null, v]).number);
  const ded = ws.addRow(["Total deductions", null, sum("C", d0, d0 + cuts.length - 1, slip.total_deductions)]).number;
  money(ded); strong(ws, ded, 3);
  ws.addRow([]);
  const net = ws.addRow(["Take-home salary", null, { formula: `C${gross}-C${ded}`, result: slip.net_pay }]).number;
  money(net); strong(ws, net, 3);
}

/** `mine` is false when HR downloads somebody else's slip. */
export async function downloadPayslipExcel(slip: Payslip, mine = true) {
  const { wb, save } = await newBook();
  const e = slip.employee;
  const st = slip.calc?.structure;
  const r = slip.calc?.rates ?? {};
  const own = mine ? "Your" : "Employee";
  addSlipSheet(wb, slip, "Payslip");

  const pf = wb.addWorksheet("PF calculation");
  pf.columns = [{ width: 38 }, { width: 18 }, { width: 58 }];
  title(pf, `Provident fund, ${slip.period_label}`, `How ${mine ? "your" : "the"} PF for this month was worked out`, 3);
  head(pf, ["Step", "Amount", "How"]);
  const capped = st?.pf_wage_mode !== "actual";
  const steps: [string, number, string][] = [
    ["Basic + special allowance", slip.earned_basic + slip.earned_medical + slip.earned_special, "Earned for the payable days, without HRA"],
    ["PF wages", slip.pf_wages, slip.pf_wages ? (capped ? `Counted ${pfLimitText(slip)}. At least half of the total pay counts` : "No limit") : "PF does not apply this month"],
    [`${own} share`, slip.employee_pf, `${r.pf_employee_rate ?? 12}% of PF wages, taken from ${mine ? "your" : "the"} salary`],
    ["Employer: PF account", slip.employer_epf, `${r.pf_employer_rate ?? 12}% of PF wages, less the pension part`],
    ["Employer: pension (EPS)", slip.employer_eps, `${r.eps_rate ?? 8.33}% of PF wages up to the limit`],
  ];
  const p0 = pf.rowCount + 1;
  for (const s of steps) pf.addRow(s).getCell(2).numFmt = MONEY;
  const total = pf.addRow([`Added to ${mine ? "your" : "the"} PF account`, { formula: `B${p0 + 2}+B${p0 + 3}`, result: slip.employee_pf + slip.employer_epf }, `${own} share + employer PF account`]);
  total.getCell(2).numFmt = MONEY;
  strong(pf, total.number, 3);

  const days = slip.attendance?.days ?? [];
  if (days.length) {
    const at = wb.addWorksheet("Attendance");
    at.columns = [{ width: 14 }, { width: 18 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 16 }, { width: 46 }];
    title(at, `Attendance, ${slip.period_label}`, "The days this slip was calculated from", 7);
    head(at, ["Date", "Counted as", "In", "Out", "Late (min)", "Loss of pay (days)", "Note"]);
    for (const d of days) at.addRow([d.date, DAY_LABEL[d.kind] ?? d.kind, d.check_in?.slice(11, 16) ?? "", d.check_out?.slice(11, 16) ?? "", d.late ? d.late_by_min : "", d.lop, d.note ?? ""]);
  }
  await save(`Payslip_${e?.emp_code ?? slip.user_id}_${slip.period_year}-${String(slip.period_month).padStart(2, "0")}.xlsx`);
}

const ALL_COLS: [string, (s: SalaryMonth) => number][] = [
  ["Payable days", (s) => s.payable_days], ["Loss of pay days", (s) => s.lop_days], ["Sandwich days", (s) => s.sandwich_days ?? 0], ["Fixed salary", (s) => s.fixed_gross], ["Loss of pay", (s) => s.lop_amount],
  ["Earned salary", (s) => s.gross_earned], ["PF (employee share)", (s) => s.employee_pf], ["ESI", (s) => s.esi_employee], ["Professional tax", (s) => s.professional_tax],
  ["Income tax (TDS)", (s) => s.tds], ["Total deductions", (s) => s.total_deductions], ["Take-home", (s) => s.net_pay], ["Employer PF account", (s) => s.employer_epf], ["Employer pension (EPS)", (s) => s.employer_eps],
];
/** Taxes and sandwich days get a column only when somebody has them. */
const colsOf = (rows: SalaryMonth[]) => ALL_COLS.filter(([k, get]) => !["Professional tax", "Income tax (TDS)", "Sandwich days"].includes(k) || rows.some(get));
const statusName = (s: SalaryMonth) => (s.status === "finalized" ? "Final" : "Provisional");

/** The rows of `colsOf` with a total under them, after the given leading text columns. */
function table(ws: Worksheet, rows: SalaryMonth[], lead: { name: string; get: (s: SalaryMonth) => string }[]) {
  const COLS = colsOf(rows);
  const width = lead.length + COLS.length + 1;
  const first = head(ws, [...lead.map((l) => l.name), ...COLS.map(([k]) => k), "Status"]) + 1;
  for (let i = 1; i <= lead.length; i++) ws.getCell(first - 1, i).alignment = { horizontal: "left", vertical: "middle" };
  const format = (row: number) => COLS.forEach((_, i) => { if (i > 1) ws.getCell(row, lead.length + 1 + i).numFmt = MONEY; });
  for (const s of rows) format(ws.addRow([...lead.map((l) => l.get(s)), ...COLS.map(([, get]) => get(s)), statusName(s)]).number);
  const last = first + rows.length - 1;
  const total = ws.addRow(["Total", ...lead.slice(1).map(() => ""), ...COLS.map(([, get], i) => {
    const c = ws.getColumn(lead.length + 1 + i).letter;
    return { formula: `SUM(${c}${first}:${c}${last})`, result: rows.reduce((a, s) => a + get(s), 0) };
  }), ""]).number;
  format(total); strong(ws, total, width);
}

/** HR: a register with one row per payslip, then every slip on its own sheet. */
export async function downloadRegisterExcel(slips: Payslip[], period: string) {
  const { wb, save } = await newBook();
  const rows = [...slips].sort((a, b) => (a.employee?.name ?? "").localeCompare(b.employee?.name ?? ""));
  const COLS = colsOf(rows);
  const ws = wb.addWorksheet("Salary register", { views: [{ state: "frozen", ySplit: 4, xSplit: 2 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToHeight: 0 } });
  const lead = [
    { name: "Employee", get: (s: SalaryMonth) => s.employee?.name ?? "" }, { name: "Code", get: (s: SalaryMonth) => s.employee?.emp_code ?? "" },
    { name: "Department", get: (s: SalaryMonth) => s.employee?.department ?? "" },
  ];
  ws.columns = [{ width: 28 }, { width: 13 }, { width: 22 }, ...COLS.map(() => ({ width: 15 })), { width: 14 }];
  title(ws, `Salary register, ${period}`, `${rows[0]?.employee?.organization.name ?? ""}  |  ${rows.length} ${rows.length === 1 ? "employee" : "employees"}`, lead.length + COLS.length + 1);
  table(ws, rows, lead);
  const used = new Set(["salary register"]); // Excel sheet names: up to 31 characters, unique, without []:*?/\
  for (const s of rows) {
    const base = `${s.employee?.emp_code ?? s.user_id} ${s.employee?.name ?? ""}`.replace(/[[\]:*?/\\']/g, " ").replace(/\s+/g, " ").trim();
    let name = base.slice(0, 31).trim();
    if (used.has(name.toLowerCase())) name = `${base.slice(0, 24).trim()} ${s.user_id}`;
    used.add(name.toLowerCase());
    addSlipSheet(wb, s, name);
  }
  await save(`Salary_register_${rows[0].period_year}-${String(rows[0].period_month).padStart(2, "0")}.xlsx`);
}

/** One row per month for the chosen period, oldest first, with totals. */
export async function downloadHistoryExcel(months: SalaryMonth[], period: string) {
  const { wb, save } = await newBook();
  const rows = [...months].reverse();
  const COLS = colsOf(rows);
  const ws = wb.addWorksheet("Salary history", { views: [{ state: "frozen", ySplit: 4, xSplit: 1 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToHeight: 0 } });
  ws.columns = [{ width: 18 }, ...COLS.map(() => ({ width: 15 })), { width: 14 }];
  title(ws, "Salary history", `${rows[0]?.employee?.name ?? ""}  |  ${period}`, COLS.length + 2);
  table(ws, rows, [{ name: "Month", get: (m) => m.period_label }]);
  await save(`Salary_history_${rows[0]?.employee?.emp_code ?? ""}.xlsx`);
}
