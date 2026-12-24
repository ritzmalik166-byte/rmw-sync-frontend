import type { Metadata } from "next";
import Link from "next/link";

import ContactDetails from "../_components/ContactDetails";
import { EnquiryForm } from "../_components/Enquiry";

export const metadata: Metadata = {
  title: "Contact",
  description: "Book an RMW-HR demo, ask about pricing or check whether your biometric machine will work.",
};

const PREPARE = ["Your shift timings and late policy", "The model of your biometric machine", "How many employees and offices you have"];

export default function ContactPage() {
  return (
    <section className="scene">
      <div className="wrap grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <h1 className="t-h1">Talk to us about your team</h1>
          <p className="t-lead mt-5">Book a demo, ask about pricing or check whether your attendance machine will work with RMW-HR.</p>
          <div className="mt-9"><ContactDetails /></div>
          <div className="mt-9 border-t border-[var(--line)] pt-7">
            <h2 className="t-h4">Helpful to have ready</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-[var(--accent-2)]">{PREPARE.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
          <p className="mt-7">Already a customer? <Link href="/login" className="link">Log in to your portal</Link></p>
        </div>
        <div className="self-start">
          <div className="card p-5 sm:p-9">
          <h2 className="t-h3 mb-6">Send an enquiry</h2>
          <EnquiryForm idPrefix="contact" />
          </div>
        </div>
      </div>
    </section>
  );
}
