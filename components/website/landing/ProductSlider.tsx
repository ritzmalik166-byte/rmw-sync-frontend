"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { AttendanceMock, BiometricMock, ChatMock, ExitMock, LeaveMock, PayrollMock } from "./Mockups";
import { SectionHeading } from "./Reveal";

const SLIDES: { key: string; label: string; title: string; text: string; points: string[]; screen: ReactNode }[] = [
  {
    key: "attendance",
    label: "Attendance",
    title: "Every employee's month at a glance",
    text: "Heatmap calendars, daily-hours trends and a smart status engine that knows the difference between late, half day and short leave.",
    points: ["Auto status from punches", "Shift-aware late rules", "Per-employee charts"],
    screen: <AttendanceMock />,
  },
  {
    key: "biometric",
    label: "Biometric Sync",
    title: "Your machines, now in the cloud",
    text: "A lightweight agent reads eSSL / eTimeTrack punches every 5 seconds and uploads them securely, with no data loss even if the internet drops.",
    points: ["5-second polling", "Batch uploads, auto-retry", "Works with existing devices"],
    screen: <BiometricMock />,
  },
  {
    key: "leave",
    label: "Leave & Approvals",
    title: "Approvals in one tap, balances always right",
    text: "Leave, comp-off and regularization requests route to the right reviewer, and balances update the moment a decision is made.",
    points: ["Multi-level reviewers", "Monthly regularization tokens", "Comp-off with proof"],
    screen: <LeaveMock />,
  },
  {
    key: "chat",
    label: "Sync Connection",
    title: "Team chat built into your HR portal",
    text: "Real-time 1-to-1 and group conversations with presence, typing indicators, read receipts and media sharing. No extra app needed.",
    points: ["Groups with admins", "Seen receipts", "Online presence"],
    screen: <ChatMock />,
  },
  {
    key: "payroll",
    label: "Payroll Sheet",
    title: "Payroll-ready in one click",
    text: "Export a monthly attendance sheet with lates converted to leave, paid days calculated and payroll exceptions applied automatically.",
    points: ["3 lates = 1 leave rule", "Paid-day calculation", "Excel export"],
    screen: <PayrollMock />,
  },
  {
    key: "exit",
    label: "Exit & Assets",
    title: "Clean, trackable offboarding",
    text: "Assign a handover manager, track every laptop and access card, resolve queries and close exits with a complete audit trail.",
    points: ["Asset return tracking", "Handover queries", "Exit reports"],
    screen: <ExitMock />,
  },
];

const AUTOPLAY_MS = 6000;

export default function ProductSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback((next: number) => {
    setIndex((next + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, go]);

  const slide = SLIDES[index];

  return (
    <section id="tour" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white sm:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="lp-grid absolute inset-0 opacity-25" />
        <div className="absolute left-1/2 top-1/3 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          dark
          eyebrow="Product tour"
          title={
            <>
              See RMWSync <span className="lp-gradient-text">in action</span>
            </>
          }
          text="Swipe through the screens your HR team and employees will use every day."
        />

        {/* tabs */}
        <div className="lp-scrollbar-none mt-10 flex gap-2 overflow-x-auto pb-2 sm:justify-center">
          {SLIDES.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => go(i)}
              className={`relative shrink-0 overflow-hidden rounded-full px-4 py-2 text-sm font-medium transition ${
                i === index ? "bg-white text-ink" : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {s.label}
              {i === index && !paused ? (
                <span key={index} className="lp-progress absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-brand to-brand-2" style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
              ) : null}
            </button>
          ))}
        </div>

        <div
          className="mt-10 grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
            setPaused(true);
          }}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const delta = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(delta) > 50) go(index + (delta < 0 ? 1 : -1));
            touchX.current = null;
            setPaused(false);
          }}
        >
          <div key={`text-${slide.key}`} className="lp-slide-text order-2 lg:order-1">
            <p className="font-display text-sm font-semibold text-fuchsia-300">
              {String(index + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}
            </p>
            <h3 className="mt-3 font-display text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">{slide.title}</h3>
            <p className="mt-4 leading-7 text-slate-300">{slide.text}</p>
            <ul className="mt-6 space-y-3">
              {slide.points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-[11px]">✓</span>
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous screen"
                onClick={() => go(index - 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 transition hover:bg-white/15"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next screen"
                onClick={() => go(index + 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink transition hover:scale-105"
              >
                →
              </button>
              <div className="ml-2 flex gap-1.5">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.key}
                    type="button"
                    aria-label={`Show ${s.label}`}
                    onClick={() => go(i)}
                    className={`h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-fuchsia-300" : "w-1.5 bg-white/30"}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand/40 via-brand-2/20 to-transparent blur-2xl" />
              <div key={`screen-${slide.key}`} className="lp-slide-screen relative">
                {slide.screen}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
