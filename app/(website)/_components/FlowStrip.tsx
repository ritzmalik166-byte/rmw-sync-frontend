import { CalendarCheck, CalendarDays, FileSpreadsheet, Fingerprint, type LucideIcon } from "lucide-react";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Fingerprint, title: "Punch", text: "Someone arrives and uses the biometric machine, or checks in on the office network." },
  { icon: CalendarCheck, title: "Attendance", text: "The day is marked Present, Late, Half day, Short leave or Absent." },
  { icon: CalendarDays, title: "Leave", text: "Requests are approved, and the balance and attendance record reflect the decision." },
  { icon: FileSpreadsheet, title: "Payroll sheet", text: "At month end you download one sheet with paid days ready for payroll." },
];

/** How one punch becomes the month-end sheet. */
export default function FlowStrip() {
  return (
    <section aria-label="From punch to payroll sheet" className="border-b border-[var(--line)] bg-white">
      <ol data-reveal-group className="wrap grid gap-y-0 py-12 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-10 sm:py-16 lg:grid-cols-4 lg:gap-x-8">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4 sm:block">
            <div className="flex flex-col items-center gap-0 sm:flex-row sm:gap-4">
              <span className="tile"><Icon className="h-5 w-5" aria-hidden /></span>
              {i < STEPS.length - 1 ? <span aria-hidden className="w-px flex-1 bg-[var(--field)] sm:hidden lg:block lg:h-px lg:w-auto" /> : null}
            </div>
            <div className="pb-8 sm:pb-0">
              <h2 className="t-h3 sm:mt-5">{title}</h2>
              <p className="t-body mt-1.5">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
