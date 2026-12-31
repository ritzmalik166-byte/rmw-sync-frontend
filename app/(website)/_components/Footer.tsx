import Link from "next/link";

import { FEATURE_GROUPS } from "../_lib/features";
import ContactDetails from "./ContactDetails";
import { EnquireButton } from "./Enquiry";
import Logo from "./Logo";

const COMPANY = [
  { label: "About", href: "/about" },
  { label: "Mobile app", href: "/#app" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
  { label: "Log in", href: "/login" },
  { label: "Create free account", href: "/register?plan=basic" },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--tint)] max-sm:pb-20">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="t-sm mt-4 max-w-xs">Attendance, leave, employee records and payroll data for growing companies in India.</p>
          <EnquireButton className="btn btn-outline btn-compact mt-5">Send an enquiry</EnquireButton>
        </div>
        <div>
          <h2 className="t-h4">Features</h2>
          <ul className="t-sm mt-2">
            {FEATURE_GROUPS.map((g) => (
              <li key={g.key}><Link className="inline-block py-1.5 hover:text-[var(--accent)] hover:underline" href={`/features#group-${g.key}`}>{g.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="t-h4">Company</h2>
          <ul className="t-sm mt-2">
            {COMPANY.map((l) => (
              <li key={l.href}><Link className="inline-block py-1.5 hover:text-[var(--accent)] hover:underline" href={l.href}>{l.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="t-h4 mb-3">Contact</h2>
          <ContactDetails compact />
        </div>
      </div>
      <div className="border-t border-[var(--line)]">
        <div className="wrap t-sm flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-5">
          <p>© {new Date().getFullYear()} RMW-HR. All rights reserved.</p>
          <Link className="inline-block py-1.5 hover:text-[var(--accent)] hover:underline" href="/privacy-policy">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
}
