"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { scrollToY } from "../_lib/scroll";
import { MonthPreview, PayrollPreview, ProfilePreview, PunchFeed } from "./Previews";

const STEPS: { title: string; text: string; screen: ReactNode }[] = [
  { title: "Punch", text: "Someone arrives and uses the biometric machine, or checks in on the office network.", screen: <PunchFeed /> },
  { title: "Match", text: "Within seconds the punch reaches RMW-HR and is matched to that person and their shift.", screen: <ProfilePreview /> },
  { title: "Mark", text: "The day is marked for you, with late marks, half days and approved leave taken into account.", screen: <MonthPreview /> },
  { title: "Export", text: "At month end you download one sheet with paid days ready for payroll.", screen: <PayrollPreview /> },
];

/** On large screens the section holds still while scrolling moves through the four steps. */
export default function PunchStory() {
  const section = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)", () => {
      const tween = gsap.fromTo(line.current, { scaleY: 0 }, {
        scaleY: 1,
        ease: "none",
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: "+=220%",
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => setActive(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length))),
        },
      });
      trigger.current = tween.scrollTrigger ?? null;
      return () => {
        trigger.current = null;
      };
    });
    return () => mm.revert();
  }, []);

  const choose = (i: number) => {
    const t = trigger.current;
    if (t) scrollToY(t.start + ((i + 0.5) / STEPS.length) * (t.end - t.start));
    else setActive(i);
  };

  return (
    <div>{/* React removes this wrapper, so the pin spacer added by GSAP is never in its way */}
    <section ref={section} className="on-dark overflow-hidden night py-16 lg:flex lg:min-h-screen lg:items-center lg:pb-8 lg:pt-24">
      <div className="wrap">
        <h2 className="t-h2 max-w-3xl">From the machine on the wall to the payroll sheet</h2>

        <ol className="mt-10 space-y-12 lg:hidden">
          {STEPS.map((s, i) => (
            <li key={s.title} data-reveal>
              {s.screen}
              <h3 className="t-h3 mt-5 flex items-center gap-3"><span className="t-h4 flex h-9 w-9 flex-none items-center justify-center rounded-full border-2 border-[var(--sun)]">{i + 1}</span>{s.title}</h3>
              <p className="t-body mt-2">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 hidden grid-cols-[1fr_1.25fr] items-center gap-16 lg:grid">
          <ol className="relative">
            <span aria-hidden className="absolute bottom-10 left-[1.4rem] top-6 w-0.5 bg-white/15" />
            <span ref={line} aria-hidden className="absolute bottom-10 left-[1.4rem] top-6 w-0.5 origin-top bg-[var(--sun)]" />
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button type="button" onClick={() => choose(i)} aria-current={active === i ? "step" : undefined} className="flex w-full gap-5 py-3 text-left">
                  <span className={`t-h4 relative flex h-[2.875rem] w-[2.875rem] flex-none items-center justify-center rounded-full border-2 transition-colors duration-300 ${i <= active ? "border-[var(--sun)] bg-[var(--sun)] !text-[var(--ink-deep)]" : "border-[#6a5fb0] night"}`}>{i + 1}</span>
                  <span className={`transition-opacity duration-300 ${active === i ? "" : "opacity-60"}`}>
                    <span className="t-h3 block pt-2">{s.title}</span>
                    <span className="t-body mt-1 block">{s.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="scene relative h-[33rem] overflow-hidden rounded-3xl">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                aria-hidden={active !== i}
                className={`absolute inset-0 flex items-center justify-center p-10 transition-all duration-500 ease-out ${active === i ? "opacity-100" : i < active ? "-translate-y-10 scale-95 opacity-0" : "translate-y-10 scale-95 opacity-0"}`}
              >
                <div className="w-full max-w-[29rem]">{s.screen}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
