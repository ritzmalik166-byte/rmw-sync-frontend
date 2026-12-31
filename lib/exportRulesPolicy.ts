import { type RuleTone, attendanceRuleLabels, policyGuide } from "@/lib/attendancePolicy";
import { type RulesData, fmtDate, fmtShiftTime } from "@/lib/employeePortal";
import { sandwichGuide } from "@/lib/sandwich";

/** Excel and PDF copies of the Rules & policy page. Both are drawn from the same sections, so they always match. */

type Row = { left: string; right: string; tone?: RuleTone };
type Section = { title: string; note?: string; head: [string, string]; rows: Row[] };

const TONE: Record<RuleTone, { bg: string; fg: string }> = {
  good: { bg: "D9F3E0", fg: "0A6B3D" }, late: { bg: "FFE3C4", fg: "8F3F00" }, half: { bg: "FDEFC0", fg: "6E4800" },
  bad: { bg: "FDD9DE", fg: "A50E30" }, info: { bg: "ECE5FF", fg: "4A29B0" },
};

export function rulesSections(data: RulesData): Section[] {
  const p = data.policy;
  const out: Section[] = [];
  const WHEN: [string, string] = ["When", "Counts as"];
  if (p) {
    const g = policyGuide(p);
    const rows = (list: { when: string; result: string; tone: RuleTone }[]): Row[] => list.map((r) => ({ left: r.when, right: r.result, tone: r.tone }));
    out.push(
      { title: "Punch in", head: WHEN, rows: rows(g.punchIn) },
      { title: "Punch out", head: WHEN, rows: rows(g.punchOut) },
      { title: "Punch in and out together", head: WHEN, rows: rows(g.both) },
      { title: "Morning half-day leave", note: "Approved leave for the first half", head: WHEN, rows: rows(g.morning) },
      { title: "Afternoon half-day leave", note: "Approved leave for the second half", head: WHEN, rows: rows(g.afternoon) },
      { title: "Lates and month end", head: ["Step", "What happens"], rows: g.steps.map((s, i) => ({ left: `${i + 1}. ${s.title}`, right: s.text })) },
      { title: "Leave and corrections", head: ["What you have", "Details"], rows: g.help.map((h) => ({ left: `${h.title}: ${h.value}`, right: h.text })) },
    );
  } else {
    out.push({ title: "Attendance rules", head: ["Rule", "Details"], rows: attendanceRuleLabels(null).map((r) => ({ left: r.label, right: r.value })) });
    if (data.leave_types.length) out.push({ title: "Leave policy", head: ["Leave type", "Per year"], rows: data.leave_types.map((l) => ({ left: l.leave_type_name, right: l.yearly_limit != null ? String(Number(l.yearly_limit)) : "-" })) });
  }
  if (data.sandwich) out.push({ title: data.sandwich.policy_name, head: ["Rule", "Details"], rows: sandwichGuide(data.sandwich).map((r) => ({ left: r.title, right: r.text })) });
  const timings: Row[] = data.essl_shifts.map((s) => ({ left: /shift$/i.test(s.shift_name) ? s.shift_name : `${s.shift_name} shift`, right: `${fmtShiftTime(s.begin_time)} – ${fmtShiftTime(s.end_time)}` }));
  if (data.weekly_off_days.length) timings.push({ left: "Weekly off", right: data.weekly_off_days.join(" and ") });
  if (timings.length) out.push({ title: "Shifts and weekly off", head: ["Name", "Timing"], rows: timings });
  if (data.holidays.length) out.push({ title: "Holidays", head: ["Holiday", "Date"], rows: data.holidays.map((h) => ({ left: h.holiday_name, right: `${fmtDate(h.holiday_date)}${h.end_date && h.end_date !== h.holiday_date ? ` – ${fmtDate(h.end_date)}` : ""}` })) });
  return out;
}

const TITLE = "Attendance rules & policy";
const FILE = "attendance-rules-and-policy";
const subtitle = (data: RulesData) =>
  [data.policy ? `In force from ${fmtDate(data.policy.effective_from)}` : "", `Downloaded on ${fmtDate(new Date().toLocaleDateString("en-CA"))}`].filter(Boolean).join("  |  ");

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadRulesExcel(data: RulesData, orgName: string) {
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  book.creator = orgName;
  const sheet = book.addWorksheet("Rules & policy", {
    views: [{ showGridLines: false, state: "frozen", ySplit: 3 }],
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true },
  });
  sheet.columns = [{ width: 52 }, { width: 62 }];
  const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: `FF${argb}` } });
  const edge = { style: "thin" as const, color: { argb: "FFE4DCEB" } };
  const border = { top: edge, bottom: edge, left: edge, right: edge };
  const font = (o: object = {}) => ({ name: "Calibri", size: 11, color: { argb: "FF23265A" }, ...o });
  const banner = (text: string, height: number, bg: string, f: object) => {
    const row = sheet.addRow([text]);
    sheet.mergeCells(row.number, 1, row.number, 2);
    row.height = height;
    row.getCell(1).font = font(f);
    row.getCell(1).fill = fill(bg);
    row.getCell(1).alignment = { vertical: "middle", indent: 1 };
  };
  const white = { argb: "FFFFFFFF" };
  banner(orgName, 22, "1E1652", { bold: true, color: white });
  banner(TITLE, 34, "1E1652", { bold: true, size: 20, color: white });
  banner(subtitle(data), 20, "1E1652", { size: 10, color: { argb: "FFD9D2FA" } });

  for (const s of rulesSections(data)) {
    sheet.addRow([]).height = 10;
    banner(s.note ? `${s.title}  (${s.note.toLowerCase()})` : s.title, 25, "5A34CB", { bold: true, size: 13, color: white });
    const head = sheet.addRow(s.head);
    head.eachCell((c) => Object.assign(c, { font: font({ bold: true, size: 10, color: { argb: "FF4A4D78" } }), fill: fill("ECE5FF"), border, alignment: { vertical: "middle", indent: 1 } }));
    for (const r of s.rows) {
      const row = sheet.addRow([r.left, r.right]);
      // Excel does not grow wrapped rows by itself in every viewer
      row.height = 6 + 15 * Math.max(1, Math.ceil(r.left.length / 48), Math.ceil(r.right.length / 58));
      row.eachCell((c) => Object.assign(c, { font: font(), border, alignment: { vertical: "middle", wrapText: true, indent: 1 } }));
      if (r.tone) Object.assign(row.getCell(2), { font: font({ bold: true, color: { argb: `FF${TONE[r.tone].fg}` } }), fill: fill(TONE[r.tone].bg) });
      else row.getCell(1).font = font({ bold: true });
    }
  }
  save(new Blob([await book.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${FILE}.xlsx`);
}

export async function downloadRulesPdf(data: RulesData, orgName: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40;
  doc.setProperties({ title: TITLE, author: orgName });
  doc.setFillColor("#1e1652").rect(0, 0, W, 92, "F");
  doc.setFillColor("#6b42e0").rect(0, 92, W, 4, "F");
  doc.setFont("helvetica", "bold").setFontSize(10).setTextColor("#d9d2fa").text(orgName, M, 30);
  doc.setFontSize(21).setTextColor("#ffffff").text(TITLE, M, 54);
  doc.setFont("helvetica", "normal").setFontSize(9.5).setTextColor("#d9d2fa").text(subtitle(data), M, 73);

  let y = 118;
  for (const s of rulesSections(data)) {
    // keep a heading together with its first rows
    if (y + 82 > H - 50) { doc.addPage(); y = 46; }
    doc.setFont("helvetica", "bold").setFontSize(12.5).setTextColor("#0b0b4f").text(s.title, M, y);
    if (s.note) {
      const x = M + doc.getTextWidth(s.title) + 8;
      doc.setFont("helvetica", "normal").setFontSize(9).setTextColor("#4a4d78").text(s.note, x, y);
    }
    autoTable(doc, {
      startY: y + 7, margin: { left: M, right: M, top: 46, bottom: 50 }, theme: "grid", rowPageBreak: "avoid",
      head: [s.head], body: s.rows.map((r) => [r.left, r.right]),
      styles: { font: "helvetica", fontSize: 9.5, cellPadding: { top: 5, bottom: 5, left: 8, right: 8 }, textColor: "#23265a", lineColor: "#e4dceb", lineWidth: 0.6, valign: "middle" },
      headStyles: { fillColor: "#ece5ff", textColor: "#4a4d78", fontStyle: "bold", fontSize: 8.5 },
      columnStyles: { 0: { cellWidth: s.rows.some((r) => r.tone) ? 330 : 190 } },
      didParseCell: (c) => {
        const tone = c.section === "body" ? s.rows[c.row.index].tone : undefined;
        if (c.section === "body" && !tone && c.column.index === 0) c.cell.styles.fontStyle = "bold";
        if (tone && c.column.index === 1) Object.assign(c.cell.styles, { fillColor: `#${TONE[tone].bg}`, textColor: `#${TONE[tone].fg}`, fontStyle: "bold" });
      },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26;
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i).setFont("helvetica", "normal").setFontSize(8.5).setTextColor("#6a6d8f");
    doc.text(orgName, M, H - 24);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 24, { align: "right" });
  }
  save(doc.output("blob"), `${FILE}.pdf`);
}
