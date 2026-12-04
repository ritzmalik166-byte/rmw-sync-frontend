"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { FAQS } from "./data";
import Reveal, { SectionHeading } from "./Reveal";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative scroll-mt-20 bg-white py-24 sm:py-32">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow="FAQ"
            title={
              <>
                Questions, <span className="lp-gradient-text">answered</span>
              </>
            }
            text="Everything you need to know before you switch. Can't find what you're looking for? Our team is one message away."
          />
          <Reveal delay={120}>
            <a href="#contact" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand">
              Ask us anything →
            </a>
          </Reveal>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={f.q} delay={i * 50}>
                <div className={`rounded-2xl bg-white ring-1 transition ${isOpen ? "shadow-lg shadow-brand/10 ring-brand/30" : "ring-slate-200"}`}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-semibold text-ink">{f.q}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg transition ${
                        isOpen ? "rotate-45 bg-gradient-to-br from-brand to-brand-2 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      +
                    </span>
                  </button>
                  <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="overflow-hidden">
                      <p className="px-6 pb-6 text-sm leading-7 text-slate-600">{f.a}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO: connect to a backend endpoint / email service.
    setSent(true);
    e.currentTarget.reset();
  };

  const field =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-brand-2 focus:ring-2 focus:ring-brand-2/30";

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white sm:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="lp-grid absolute inset-0 opacity-25" />
        <div className="lp-blob absolute -left-20 top-0 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
        <div className="lp-blob lp-blob-delay absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-brand-2/20 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* CTA banner */}
        <Reveal>
          <div className="lp-border-glow relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-[#9333EA] to-brand-2 p-8 text-center sm:p-14">
            <div aria-hidden className="absolute -left-16 -top-16 h-56 w-56 rounded-full border-[30px] border-white/10" />
            <div aria-hidden className="absolute -bottom-20 -right-10 h-72 w-72 rounded-full border-[40px] border-white/10" />
            <h2 className="relative font-display text-3xl font-semibold leading-tight sm:text-5xl">Put attendance on autopilot this week.</h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-white/85">
              Free for up to 10 employees. Upgrade only when you grow.
            </p>
            <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/register?plan=basic" className="rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:shadow-xl">
                Create free account
              </Link>
              <a href="#pricing" className="rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                Customise your plan
              </a>
            </div>
          </div>
        </Reveal>

        <div className="mt-20 grid gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-fuchsia-300">Contact us</span>
            <h3 className="mt-4 font-display text-3xl font-semibold sm:text-4xl">Book a personalised demo</h3>
            <p className="mt-4 max-w-md leading-7 text-slate-300">
              Tell us about your team and biometric setup. We&apos;ll show you RMWSync with your own workflows and help you migrate.
            </p>
            <div className="mt-10 space-y-4">
              {[
                ["✉", "Email", "support@rmwsync.com"],
                ["☏", "Phone / WhatsApp", "+91 00000 00000"],
                ["⌂", "Office", "New Delhi, India"],
              ].map(([icon, label, value]) => (
                <div key={label} className="flex items-center gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-lg text-fuchsia-300 ring-1 ring-white/10">{icon}</span>
                  <div>
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="font-semibold">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <form onSubmit={onSubmit} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur sm:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <input required name="name" placeholder="Full name" className={field} />
                <input required type="email" name="email" placeholder="Work email" className={field} />
                <input name="company" placeholder="Company" className={field} />
                <select name="size" defaultValue="" className={`${field} [&>option]:text-ink`}>
                  <option value="" disabled>
                    Team size
                  </option>
                  <option>1–10</option>
                  <option>11–50</option>
                  <option>51–200</option>
                  <option>200+</option>
                </select>
              </div>
              <textarea name="message" rows={4} placeholder="What would you like to see?" className={`${field} mt-4`} />
              <button
                type="submit"
                className="lp-shine relative mt-5 w-full overflow-hidden rounded-xl bg-gradient-to-r from-brand to-brand-2 px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Request a demo
              </button>
              {sent ? (
                <p className="lp-fade mt-4 rounded-xl bg-mint/15 px-4 py-3 text-center text-sm font-semibold text-mint">
                  Thanks! Our team will get back to you within one business day.
                </p>
              ) : null}
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
