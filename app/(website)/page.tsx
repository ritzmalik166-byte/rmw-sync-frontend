import { Check, X } from "lucide-react";
import Link from "next/link";

import screenLeaves from "./_assets/screen-app-leaves.webp";
import AppSection from "./_components/AppSection";
import Customers from "./_components/Customers";
import { EnquireButton } from "./_components/Enquiry";
import Faq from "./_components/Faq";
import FeatureStack from "./_components/FeatureStack";
import PlanCards from "./_components/PlanCards";
import PunchStory from "./_components/PunchStory";
import { DashboardShot, Phone } from "./_components/Screens";
import Statement from "./_components/Statement";

const FACTS = [
  { title: "Uses your existing machines", text: "Works with eSSL and eTimeTrack" },
  { title: "Web, Android and iPhone", text: "For HR, managers and employees" },
  { title: "Free for 10 employees", text: "No credit card needed" },
  { title: "Priced in rupees", text: "Paid plans from ₹399 a month, billed yearly" },
];

const ROLES = [
  { title: "HR teams", text: "Stop rebuilding the same spreadsheet each month. Attendance, leave and employee files are already in one place." },
  { title: "Managers", text: "See who is in today, approve requests and assign work without waiting for HR to send a report." },
  { title: "Employees", text: "Check your own attendance and leave balance, apply for leave and fix a missed punch from your phone." },
  { title: "Business owners", text: "Look across teams or companies, and decide exactly who can open salary and personal details." },
];

const BEFORE_AFTER = [
  ["Punches exported from the machine by hand", "Punches arrive on their own every 5 seconds"],
  ["Late marks counted at month end", "Each day is marked as it happens"],
  ["Leave approved in chat and forgotten", "Requests, decisions and balances in one list"],
  ["Employee papers in folders and inboxes", "Documents kept on each employee's profile"],
  ["Laptops and cards missed when people leave", "A return checklist for every exit"],
];

export default function HomePage() {
  return (
    <>
      <section data-hero className="scene relative overflow-hidden">
        <div className="wrap pb-16 pt-12 sm:pb-24 sm:pt-20">
          <div className="rise grid items-end gap-7 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
            <h1 className="t-display">Attendance that is ready for payroll every day</h1>
            <div>
              <p className="t-lead">RMW-HR connects your biometric machines with leave, employee records and payroll data, on the web and in a mobile app.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <EnquireButton>Book a demo</EnquireButton>
                <Link href="/register?plan=basic" className="btn btn-outline">Create free account</Link>
              </div>
            </div>
          </div>
          <div className="relative mt-12 sm:mt-16">
            <div data-tilt className="overflow-hidden sm:overflow-visible"><DashboardShot priority className="w-[175%] sm:w-full" /></div>
            <div data-depth="60" className="absolute -bottom-6 right-1 w-[42%] sm:-bottom-10 sm:right-6 sm:w-[21%]"><Phone src={screenLeaves} alt="Leave balance and requests in the mobile app" priority /></div>
          </div>
        </div>
      </section>

      <section aria-label="At a glance" className="border-b border-[var(--line)]">
        <dl data-reveal-group className="wrap grid gap-x-8 gap-y-6 py-9 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.title} className="border-l-2 border-[var(--accent-2)] pl-4">
              <dt className="t-h4">{f.title}</dt>
              <dd className="t-sm">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Statement>Every punch, shift, leave request and salary detail belongs to one employee record. RMW-HR keeps that record, so nobody has to rebuild it at month end.</Statement>

      <section className="pb-[clamp(4rem,3rem+4vw,7rem)]">
        <div className="wrap">
          <h2 className="t-h2 max-w-3xl">Six parts of HR that work from the same record</h2>
          <p className="t-lead mt-4 max-w-2xl">Use what you need today and switch on the rest later. Names and numbers in these screens are sample data.</p>
          <FeatureStack />
        </div>
      </section>

      <PunchStory />

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <h2 className="t-h2">Useful to everyone, not only HR</h2>
          <dl data-reveal-group className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {ROLES.map((r) => (
              <div key={r.title} className="border-t border-[var(--accent-2)] pt-5">
                <dt className="t-h3">{r.title}</dt>
                <dd className="t-body mt-2">{r.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <AppSection />

      <section className="band">
        <div className="wrap">
          <h2 className="t-h2 max-w-3xl">What changes when you leave registers and Excel</h2>
          <div className="card mt-10 overflow-hidden">
            <div className="hidden grid-cols-2 border-b border-[var(--line)] sm:grid">
              <p className="t-h4 px-6 py-4">Registers and spreadsheets</p>
              <p className="t-h4 bg-[var(--ink)] px-6 py-4 !text-white">With RMW-HR</p>
            </div>
            <ul data-reveal-group className="divide-y divide-[var(--line)]">
              {BEFORE_AFTER.map(([before, after]) => (
                <li key={before} className="grid sm:grid-cols-2">
                  <p className="flex gap-3 px-5 pt-4 sm:px-6 sm:py-4"><X className="mt-1 h-4 w-4 flex-none text-rose-700" aria-hidden /><span><span className="sr-only">Before: </span>{before}</span></p>
                  <p className="flex gap-3 px-5 pb-4 pt-2 font-medium text-[var(--ink)] sm:bg-[var(--tint)] sm:px-6 sm:py-4"><Check className="mt-1 h-4 w-4 flex-none text-emerald-700" aria-hidden /><span><span className="sr-only">With RMW-HR: </span>{after}</span></p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Customers />

      <section className="band bg-[var(--tint)]">
        <div className="wrap">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="t-h2">Plans that follow your team size</h2>
              <p className="t-lead mt-4">Start free. Move up when you hire, or add a single module.</p>
            </div>
            <Link href="/pricing" className="btn btn-outline self-start lg:self-auto">Estimate your price</Link>
          </div>
          <PlanCards />
        </div>
      </section>

      <Faq />

      <section aria-label="Book a demo" className="wrap pb-16 sm:pb-24">
        <div className="on-dark night relative overflow-hidden rounded-3xl">
          <span aria-hidden data-depth="50" className="glow -right-24 -top-32 bg-[#ff8c6e]" />
          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <div className="p-7 sm:p-12 lg:p-16">
              <h2 className="t-h2">Bring your own rules to the demo</h2>
              <p className="t-body mt-4">Tell us your shift timings, late policy and machine model. We will show you how each one would be set up, and what your payroll sheet would look like.</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <EnquireButton className="btn btn-light">Book a demo</EnquireButton>
                <Link href="/contact" className="btn btn-ghost-dark">Contact us</Link>
              </div>
            </div>
            <div className="hidden self-end overflow-hidden pt-14 md:block"><div data-depth="16"><DashboardShot className="-mb-10 w-[150%]" /></div></div>
          </div>
        </div>
      </section>
    </>
  );
}
