import type { Metadata } from "next";
import Link from "next/link";

import CtaBand from "../_components/CtaBand";
import Customers from "../_components/Customers";
import { PunchFeed } from "../_components/Previews";
import { DashboardShot } from "../_components/Screens";

export const metadata: Metadata = {
  title: "About",
  description: "RMW-HR is attendance and HR software for companies in India that want one accurate record for every employee, from joining to exit.",
};

const PRINCIPLES = [
  { title: "Start from the punch", text: "Most HR mistakes begin with a wrong attendance record. We take the punch directly from the machine or an approved office network, so nobody has to retype it." },
  { title: "Let the policy do the counting", text: "Late marks, leave credits and correction limits follow rules you set once. HR steps in for exceptions, not for arithmetic." },
  { title: "Show people their own record", text: "Employees can see the same attendance and leave balance HR sees. That settles most month-end questions before they are asked." },
  { title: "Keep private things private", text: "Salary, documents and personal details open only for the people you choose." },
];

const JOURNEY = [
  { title: "Joining", text: "Profile, documents, checks and references" },
  { title: "Every day", text: "Punches, shifts and daily status" },
  { title: "Time away", text: "Leave, comp-off and corrections" },
  { title: "Working together", text: "Teams, tasks and chat" },
  { title: "Payday", text: "Paid days, salary and bank details" },
  { title: "Leaving", text: "Exit steps and returned assets" },
];

export default function AboutPage() {
  return (
    <>
      <section className="wrap grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h1 className="t-h1">HR software that begins with an honest attendance record</h1>
          <p className="t-lead mt-5">
            RMW-HR is attendance and HR software for companies in India. It replaces registers, Excel trackers and separate approval
            chats with one record for each employee.
          </p>
          <Link href="/features" className="btn btn-primary mt-7">Explore the features</Link>
        </div>
        <div className="scene overflow-hidden rounded-3xl pl-6 pt-10 sm:pl-12 sm:pt-14"><div data-depth="14"><DashboardShot priority className="w-[135%]" /></div></div>
      </section>

      <section className="band bg-[var(--tint)]">
        <div className="wrap">
          <h2 className="t-h2 max-w-2xl">How we think HR software should work</h2>
          <dl data-reveal-group className="mt-10 grid gap-x-16 gap-y-9 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="border-t-2 border-[var(--accent-2)] pt-5"><dt className="t-h3">{p.title}</dt><dd className="t-body mt-2">{p.text}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2 className="t-h2 max-w-2xl">One record from the first day to the last</h2>
          <ol data-reveal-group className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-6">
            {JOURNEY.map((j, i) => (
              <li key={j.title}>
                <span className="mb-4 flex items-center gap-3"><span className="t-h4 flex h-10 w-10 flex-none items-center justify-center rounded-full border-2 border-[var(--accent-2)]">{i + 1}</span><span aria-hidden className={`h-px flex-1 bg-[var(--accent-2)] ${i === 5 ? "lg:hidden" : ""}`} /></span>
                <h3 className="t-h4">{j.title}</h3>
                <p className="t-sm mt-1">{j.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <div data-reveal className="card grid items-center overflow-hidden md:grid-cols-2">
          <div className="scene flex h-full items-center p-5 sm:p-12"><div className="w-full"><PunchFeed /></div></div>
          <div className="p-6 sm:p-12">
            <h2 className="t-h2">Built around equipment you already own</h2>
            <p className="t-body mt-4">If you use eSSL or eTimeTrack, your machines stay where they are. A small program on an office computer sends each new punch to RMW-HR. If the connection drops, it waits and continues from the last punch.</p>
          </div>
        </div>
      </section>
      <Customers />
      <CtaBand />
    </>
  );
}
