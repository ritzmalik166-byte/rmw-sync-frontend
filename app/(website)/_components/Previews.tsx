import { Check, CheckCheck, CircleCheck, Clock, Download, FileText, Fingerprint, Laptop, Smartphone, IdCard, X } from "lucide-react";
import type { ReactNode } from "react";

/** Product previews. Every name and number here is sample data. */

type Tone = "green" | "amber" | "blue" | "red" | "grey";
const TONES: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-800",
  blue: "bg-sky-50 text-sky-800",
  red: "bg-rose-50 text-rose-800",
  grey: "bg-slate-100 text-slate-700",
};

function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 font-medium ${TONES[tone]}`}>{children}</span>;
}

function Person({ name, sub }: { name: string; sub?: string }) {
  const initials = name.split(" ").map((p) => p[0]).join("");
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full night font-medium text-white">{initials}</span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-[var(--ink)]">{name}</span>
        {sub ? <span className="block truncate text-[var(--muted)]">{sub}</span> : null}
      </span>
    </span>
  );
}

function Frame({ label, title, aside, children }: { label: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <figure role="img" aria-label={label} className="preview t-ui m-0">
      <div aria-hidden>
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-2.5 sm:px-5">
          <span className="t-sm font-medium text-[var(--ink)]">{title}</span>
          {aside}
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </figure>
  );
}

export function PunchFeed() {
  const rows = [["Priya Nair", "Accounts", "9:12 AM"], ["Dev Patel", "Operations", "9:15 AM"], ["Rohan Das", "Sales", "9:18 AM"], ["Fatima Khan", "Design", "9:26 AM"]];
  return (
    <Frame label="Sample live list of punches from the machine at the main gate" title="Main gate machine" aside={<Tag tone="green">Connected</Tag>}>
      <div className="-my-2 divide-y divide-[var(--line)]">
        {rows.map(([n, d, t]) => (
          <div key={n} className="flex items-center justify-between gap-3 py-3.5"><Person name={n} sub={d} /><span className="flex items-center gap-2 text-[var(--ink)]"><Fingerprint className="h-4 w-4 text-[var(--accent)]" />{t}</span></div>
        ))}
      </div>
    </Frame>
  );
}

export function TodayPreview() {
  const stats: [string, string, string][] = [["Present", "86", "bg-emerald-600"], ["Late", "7", "bg-amber-500"], ["On leave", "4", "bg-sky-600"], ["Absent", "3", "bg-rose-600"]];
  const rows: [string, string, string, string, Tone][] = [
    ["Priya Nair", "Accounts", "9:12 AM", "Present", "green"],
    ["Arjun Mehta", "Sales", "9:51 AM", "Late", "amber"],
    ["Fatima Khan", "Design", "9:26 AM", "Present", "green"],
    ["Harpreet Gill", "Operations", "On leave", "Casual leave", "blue"],
  ];
  return (
    <Frame label="Sample attendance screen showing 86 present, 7 late, 4 on leave and 3 absent" title="Today's attendance" aside={<Tag tone="green">Synced 3 seconds ago</Tag>}>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {stats.map(([k, v, c]) => <span key={k} className={c} style={{ width: `${v}%` }} />)}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {stats.map(([k, v, c]) => (
          <div key={k}>
            <p className="t-h3">{v}</p>
            <p className="flex items-center gap-1.5"><span className={`hidden h-2 w-2 rounded-full sm:block ${c}`} />{k}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        {rows.map(([n, d, t, s, tone]) => (
          <div key={n} className="grid grid-cols-[1fr_auto] items-center gap-3 py-2.5 sm:grid-cols-[1fr_5rem_6.5rem]">
            <Person name={n} sub={d} />
            <span className="hidden sm:block">{t}</span>
            <span className="text-right"><Tag tone={tone}>{s}</Tag></span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function MonthPreview() {
  // Sample month starting on a Tuesday. p present, l late, h half day, o off, v leave
  const days = "ppplooplpppooppppvoovppppoopppp".split("");
  const cls: Record<string, string> = {
    p: "bg-emerald-50 text-emerald-800",
    l: "bg-amber-100 text-amber-900",
    h: "bg-orange-100 text-orange-900",
    v: "bg-sky-100 text-sky-900",
    o: "bg-slate-50 text-slate-500",
  };
  return (
    <Frame label="Sample monthly attendance calendar for one employee" title="Priya Nair" aside={<span>This month</span>}>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="pb-1 text-[var(--muted)]">{d}</span>)}
        <span />
        {days.map((d, i) => <span key={i} className={`rounded-md py-2 font-medium ${cls[d]}`}>{i + 1}</span>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
        <Tag tone="green">Present</Tag><Tag tone="amber">Late</Tag><Tag tone="blue">Leave</Tag><Tag tone="grey">Weekly off</Tag>
      </div>
    </Frame>
  );
}

export function LeavePreview() {
  return (
    <Frame label="Sample leave request waiting for approval, with leave balances" title="Leave requests" aside={<Tag tone="amber">2 waiting</Tag>}>
      <div className="rounded-xl border border-[var(--line)] p-3.5">
        <div className="flex items-center justify-between gap-3"><Person name="Arjun Mehta" sub="Casual leave, 2 days" /><span className="text-right">8 Jan to 9 Jan</span></div>
        <p className="mt-3">Family function in Jaipur. Rohan will cover client calls.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="flex items-center justify-center gap-1.5 rounded-lg night py-2.5 font-medium text-white"><Check className="h-4 w-4" />Approve</span>
          <span className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] py-2.5 font-medium text-[var(--ink)]"><X className="h-4 w-4" />Reject</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] p-3.5">
        <Person name="Fatima Khan" sub="Comp-off, worked Sunday" /><Tag tone="green">Approved</Tag>
      </div>
      <p className="mb-2 mt-4 font-medium text-[var(--ink)]">Arjun&apos;s balance</p>
      {([["Casual", 6, 10], ["Sick", 9, 10], ["Paid", 12, 15]] as const).map(([n, left, total]) => (
        <div key={n} className="mt-2 grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-3">
          <span>{n}</span>
          <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${(left / total) * 100}%` }} /></span>
          <span className="text-right">{left} of {total} left</span>
        </div>
      ))}
    </Frame>
  );
}

export function ProfilePreview() {
  const docs: [string, string, Tone][] = [["Offer letter", "Added", "green"], ["ID proof", "Verified", "green"], ["Address check", "In progress", "amber"], ["Previous employer", "Verified", "green"]];
  return (
    <Frame label="Sample employee profile with documents and verification status" title="Employee profile" aside={<Tag tone="green">Active</Tag>}>
      <Person name="Fatima Khan" sub="Senior designer, joined March 2024" />
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4">
        {[["Employee code", "DS-014"], ["Shift", "9:30 AM to 6:30 PM"], ["Reports to", "Rohan Das"], ["Role", "Employee"]].map(([k, v]) => (
          <div key={k}><dt className="text-[var(--muted)]">{k}</dt><dd className="font-medium text-[var(--ink)]">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-4 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        {docs.map(([n, s, t]) => (
          <div key={n} className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 font-medium text-[var(--ink)]"><FileText className="h-4 w-4 text-[var(--accent-2)]" />{n}</span><Tag tone={t}>{s}</Tag>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function ChatPreview() {
  return (
    <Frame label="Sample team chat with a shared task" title="Operations team" aside={<span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" />6 online</span>}>
      <div className="space-y-3">
        <div className="max-w-[82%] rounded-xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5"><b className="text-[var(--ink)]">Harpreet</b><br />Stock count for the Okhla store is finished.</div>
        <div className="ml-auto max-w-[82%] rounded-xl rounded-tr-sm night px-3.5 py-2.5 text-white">Great. I have assigned the report to Arjun, due Friday.<span className="mt-1 flex items-center justify-end gap-1">11:42 <CheckCheck className="h-4 w-4 text-[var(--sun)]" /></span></div>
        <div className="max-w-[82%] rounded-xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5"><b className="text-[var(--ink)]">Arjun</b><br />On it.</div>
      </div>
      <div className="mt-4 rounded-xl border border-[var(--line)] p-3.5">
        <div className="flex items-center justify-between gap-3"><span className="font-medium text-[var(--ink)]">Stock count report</span><Tag tone="amber">In progress</Tag></div>
        <p className="mt-1 flex items-center gap-1.5"><Clock className="h-4 w-4" />Assigned to Arjun Mehta, due Friday</p>
      </div>
    </Frame>
  );
}

export function PayrollPreview() {
  const rows = [["Priya Nair", "26", "0", "0", "26"], ["Arjun Mehta", "25", "3", "1", "25"], ["Fatima Khan", "25", "1", "1", "26"], ["Harpreet Gill", "24", "0", "2", "26"]];
  return (
    <Frame label="Sample month-end attendance sheet with paid days for each employee" title="Month-end sheet" aside={<span className="flex items-center gap-1.5 rounded-lg night px-3 py-2 font-medium text-white"><Download className="h-4 w-4" />Excel</span>}>
      <table className="w-full">
        <thead><tr className="border-b border-[var(--line)] text-left text-[var(--muted)]">{["Employee", "Present", "Late", "Leave", "Paid"].map((h, i) => <th key={h} className={`pb-2 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]} className="border-b border-[var(--line)]">{r.map((c, i) => <td key={i} className={`py-3 ${i ? "text-right" : "font-medium text-[var(--ink)]"} ${i === 4 ? "font-medium text-[var(--ink)]" : ""}`}>{c}</td>)}</tr>)}</tbody>
      </table>
      <p className="mt-3.5">Arjun: 3 late marks counted as 1 leave, as per company rule.</p>
    </Frame>
  );
}

export function ExitPreview() {
  const assets = [[Laptop, "Laptop", "Returned"], [IdCard, "Access card", "Returned"], [Smartphone, "Company phone", "Pending"]] as const;
  return (
    <Frame label="Sample exit process with asset return checklist" title="Exit process" aside={<Tag tone="amber">In process</Tag>}>
      <Person name="Rohan Das" sub="Handover manager: Priya Nair" />
      <div className="mt-4 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        {assets.map(([Icon, n, s]) => (
          <div key={n} className="flex items-center justify-between gap-3 py-3"><span className="flex items-center gap-2.5 font-medium text-[var(--ink)]"><Icon className="h-4 w-4 text-[var(--accent-2)]" />{n}</span><Tag tone={s === "Returned" ? "green" : "amber"}>{s}</Tag></div>
        ))}
      </div>
      <p className="mt-3">2 of 3 items returned. The exit can be closed after the last one.</p>
    </Frame>
  );
}

export function AccessPreview() {
  const rows: [string, boolean[]][] = [["Attendance", [true, true, true]], ["Leave approvals", [true, true, false]], ["Salary details", [true, false, false]], ["Roles and access", [true, false, false]], ["Own tasks", [true, true, true]]];
  return (
    <Frame label="Sample permission table comparing HR, manager and employee access" title="Role permissions" aside={<Tag tone="grey">3 roles</Tag>}>
      <table className="w-full">
        <thead><tr className="border-b border-[var(--line)] text-[var(--muted)]"><th className="pb-2 text-left font-medium">Module</th>{["HR", "Manager", "Employee"].map((h) => <th key={h} className="pb-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map(([n, v]) => <tr key={n} className="border-b border-[var(--line)]"><td className="py-3 font-medium text-[var(--ink)]">{n}</td>{v.map((on, i) => <td key={i}>{on ? <CircleCheck className="mx-auto h-5 w-5 text-emerald-700" /> : <X className="mx-auto h-4 w-4 text-slate-400" />}</td>)}</tr>)}</tbody>
      </table>
      <p className="mt-3.5">Exception: Harpreet Gill can also approve leave.</p>
    </Frame>
  );
}
