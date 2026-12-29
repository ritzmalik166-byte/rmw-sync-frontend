import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import attendance from "../_assets/screen-attendance.webp";
import employees from "../_assets/screen-employees.webp";
import tasks from "../_assets/screen-tasks.webp";
import { FEATURE_GROUPS, type GroupKey } from "../_lib/features";
import { AccessPreview, LeavePreview, PayrollPreview } from "./Previews";
import { Browser } from "./Screens";

const group = (key: GroupKey) => FEATURE_GROUPS.find((g) => g.key === key)!;

const ROWS: { key: GroupKey; visual: ReactNode }[] = [
  { key: "attendance", visual: <Browser src={attendance} alt="Attendance page with people on time, late, absent and on leave today, and each person's check-in time" /> },
  { key: "leave", visual: <div className="mx-auto max-w-[30rem]"><LeavePreview /></div> },
  { key: "payroll", visual: <div className="mx-auto max-w-[32rem]"><PayrollPreview /></div> },
];
const CARDS: { key: GroupKey; visual: ReactNode }[] = [
  { key: "people", visual: <Browser src={employees} alt="Employees page with a card for each person" /> },
  { key: "teams", visual: <Browser src={tasks} alt="Tasks page with open, overdue and approved work" /> },
  { key: "admin", visual: <AccessPreview /> },
];

const more = (key: GroupKey, name: string) => (
  <Link href={`/features#group-${key}`} className="link inline-flex min-h-11 items-center gap-1.5">See everything included<span className="sr-only"> in {name}</span><ArrowRight className="h-4 w-4" aria-hidden /></Link>
);

/** The six feature groups: three with a full row, three as cards that are swiped on phones. */
export default function FeatureHighlights() {
  return (
    <>
      <div className="mt-12 space-y-16 sm:mt-16 lg:space-y-24">
        {ROWS.map(({ key, visual }, i) => {
          const g = group(key);
          return (
            <article key={key} className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
              <div className={i % 2 ? "lg:order-2" : ""}>
                <p className="flex items-center gap-3"><span className="tile"><g.icon className="h-5 w-5" aria-hidden /></span><span className="t-h4">{g.name}</span></p>
                <h3 className="t-h2 mt-5">{g.title}</h3>
                <p className="t-body mt-4 max-w-lg">{g.summary}</p>
                <ol className="mt-6 max-w-lg divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {g.how.map((step, n) => <li key={step} className="flex gap-4 py-3"><span className="t-h4 w-4 flex-none tabular-nums">{n + 1}</span>{step}</li>)}
                </ol>
                <div className="mt-5">{more(key, g.name)}</div>
              </div>
              <div data-reveal className={i ? "rounded-3xl bg-white p-4 sm:p-10 lg:border lg:border-[var(--line)]" : ""}>{visual}</div>
            </article>
          );
        })}
      </div>
      <ul className="swipe mt-16 md:grid md:grid-cols-2 md:gap-5 lg:mt-24 xl:grid-cols-3">
        {CARDS.map(({ key, visual }, i) => {
          const g = group(key);
          return (
            <li key={key} className={`card flex flex-col overflow-hidden ${i === 2 ? "md:max-xl:col-span-2" : ""}`}>
              <div className="p-5 sm:p-7">
                <p className="flex items-center gap-3"><span className="tile"><g.icon className="h-5 w-5" aria-hidden /></span><span className="t-h4">{g.name}</span></p>
                <h3 className="t-h3 mt-4">{g.title}</h3>
                <p className="t-body mt-2">{g.summary}</p>
                <div className="mt-2">{more(key, g.name)}</div>
              </div>
              <div className="mt-auto h-64 overflow-hidden bg-[var(--tint)] px-5 pt-5 sm:px-7 sm:pt-7">{visual}</div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
