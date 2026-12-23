import { type MyTask, isOpenTask, isOverdue, taskStage } from "@/lib/myTasks";
import { type PerformanceData, rangeText } from "@/lib/taskDesk";

/** Excel and PDF copies of a task report. Both are drawn from the same rows, so they always match. */

const STATUS = { new: "New", received: "Received", "in-progress": "In progress", delay: "Delayed", review: "In review", approved: "Approved", rejected: "Sent back" };
const day = (v?: string | null) => (v ? new Date(v).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-");
const percent = (v: number | null) => (v === null ? "-" : `${v}%`);
const PEOPLE_HEAD = ["Employee", "Department", "Tasks", "Approved", "In review", "Open", "Overdue", "On time", "Sent back", "Score"];
const TASK_HEAD = ["No.", "Task", "Employee", "Department", "Priority", "Status", "Assigned by", "Start", "Deadline", "Handed in", "Timing"];

const timing = (t: MyTask, now: number) =>
  isOpenTask(t) ? (isOverdue(t, now) ? "Overdue" : "Not due yet") : new Date(t.employee_completed_at ?? 0) <= new Date(t.task_deadline) ? "On time" : "Late";
const peopleRows = (r: PerformanceData) => r.people.map((p) => [p.user_name, p.department_name ?? "-", p.total, p.approved, p.review, p.open, p.overdue, percent(p.on_time_rate), p.sent_back, p.score ?? "-"]);
const taskRows = (r: PerformanceData) => {
  const now = Date.now();
  return r.tasks.map((t) => [t.task_id, t.task_title, t.employee_name, t.department_name ?? "-", t.task_priority[0].toUpperCase() + t.task_priority.slice(1), STATUS[taskStage(t)], t.assigned_by_name ?? "-", day(t.task_start_date), day(t.task_deadline), day(t.employee_completed_at), timing(t, now)]);
};
const NOTE = "Tasks due in this period. Score out of 100: handed in 50, on time 30, not sent back 20. Work that is not due yet does not count.";
const TIMING_COLOR: Record<string, string> = { "On time": "0A6B3D", Late: "8F3F00", Overdue: "A50E30" };

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export type ReportScope = { org: string; scope: string };
const fileName = (r: PerformanceData, { scope }: ReportScope) => `task-report-${scope.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "all"}-${r.from}-to-${r.to}`;

export async function downloadTaskExcel(r: PerformanceData, about: ReportScope) {
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  book.creator = about.org;
  const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: `FF${argb}` } });
  const edge = { style: "thin" as const, color: { argb: "FFE4DCEB" } };
  const add = (name: string, head: string[], rows: (string | number)[][], widths: number[]) => {
    const sheet = book.addWorksheet(name, { views: [{ showGridLines: false, state: "frozen", ySplit: 5 }], pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    sheet.columns = widths.map((width) => ({ width }));
    const banner = (text: string, height: number, font: object) => {
      const row = sheet.addRow([text]);
      sheet.mergeCells(row.number, 1, row.number, head.length);
      row.height = height;
      Object.assign(row.getCell(1), { font: { name: "Calibri", color: { argb: "FFFFFFFF" }, ...font }, fill: fill("1E1652"), alignment: { vertical: "middle", indent: 1 } });
    };
    banner(about.org, 20, { size: 11, bold: true });
    banner(`${name}: ${about.scope}`, 30, { size: 18, bold: true });
    banner(rangeText(r), 20, { size: 11 });
    banner(NOTE, 18, { size: 9, color: { argb: "FFD9D2FA" } });
    const top = sheet.addRow(head);
    top.height = 24;
    top.eachCell((c) => Object.assign(c, { font: { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } }, fill: fill("5A34CB"), alignment: { vertical: "middle" } }));
    rows.forEach((values, i) => {
      const row = sheet.addRow(values);
      row.eachCell((c) => {
        const color = TIMING_COLOR[String(c.value)] ?? "23265A";
        Object.assign(c, { font: { name: "Calibri", size: 11, color: { argb: `FF${color}` } }, border: { top: edge, bottom: edge, left: edge, right: edge }, alignment: { vertical: "middle", horizontal: "left", wrapText: true }, ...(i % 2 ? { fill: fill("F8F5FF") } : {}) });
      });
    });
    sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: head.length } };
  };
  add("Performance", PEOPLE_HEAD, peopleRows(r), [28, 18, 9, 11, 11, 9, 11, 11, 12, 9]);
  add("Tasks", TASK_HEAD, taskRows(r), [8, 44, 24, 16, 11, 13, 22, 14, 14, 14, 13]);
  save(new Blob([await book.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${fileName(r, about)}.xlsx`);
}

export async function downloadTaskPdf(r: PerformanceData, about: ReportScope) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 36;
  doc.setFillColor("#1e1652").rect(0, 0, W, 92, "F");
  doc.setFillColor("#6b42e0").rect(0, 92, W, 4, "F");
  doc.setFont("helvetica", "bold").setFontSize(10).setTextColor("#d9d2fa").text(about.org, M, 30);
  doc.setFontSize(21).setTextColor("#ffffff").text(`Task report: ${about.scope}`, M, 54, { maxWidth: W - M * 2 });
  doc.setFont("helvetica", "normal").setFontSize(9.5).setTextColor("#d9d2fa").text(`${rangeText(r)}  |  Downloaded on ${day(new Date().toISOString())}`, M, 73);
  doc.setFontSize(9).setTextColor("#4a4d78").text(NOTE, M, 116);
  let y = 140;
  const table = (title: string, head: string[], rows: (string | number)[][], wide: Record<number, object>) => {
    if (y + 80 > H - 50) { doc.addPage(); y = 46; }
    doc.setFont("helvetica", "bold").setFontSize(12.5).setTextColor("#0b0b4f").text(title, M, y);
    autoTable(doc, {
      startY: y + 8, margin: { left: M, right: M, top: 40, bottom: 46 }, theme: "grid", rowPageBreak: "avoid", head: [head], body: rows.length ? rows : [["No tasks were due in this period."]],
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 5, textColor: "#23265a", lineColor: "#e4dceb", lineWidth: 0.6, valign: "middle" },
      headStyles: { fillColor: "#5a34cb", textColor: "#ffffff", fontStyle: "bold" }, alternateRowStyles: { fillColor: "#f8f5ff" }, columnStyles: wide,
      didParseCell: (c) => {
        const color = c.section === "body" ? TIMING_COLOR[String(c.cell.raw)] : undefined;
        if (color) Object.assign(c.cell.styles, { textColor: `#${color}`, fontStyle: "bold" });
      },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 30;
  };
  table("Performance", PEOPLE_HEAD, peopleRows(r), { 0: { fontStyle: "bold", cellWidth: 150 } });
  table("Tasks", TASK_HEAD, taskRows(r), { 1: { fontStyle: "bold", cellWidth: 170 } });
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i).setFont("helvetica", "normal").setFontSize(8.5).setTextColor("#6a6d8f");
    doc.text(about.org, M, H - 20);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 20, { align: "right" });
  }
  save(doc.output("blob"), `${fileName(r, about)}.pdf`);
}
