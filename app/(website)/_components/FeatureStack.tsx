"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { FEATURE_GROUPS, type GroupKey } from "../_lib/features";
import { GroupPreview } from "./GroupPreview";

/** Card tints follow the stat cards on the portal's dashboard. */
const TONE: Record<GroupKey, string> = {
  attendance: "tone-green", leave: "tone-purple", people: "tone-blue", teams: "tone-orange", payroll: "tone-rose", admin: "tone-lilac",
};

/** Full-width feature cards. On large screens each one slides over the last, which settles back. */
export default function FeatureStack() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)", () => {
      const items = gsap.utils.toArray<HTMLElement>(list.current!.children);
      items.slice(0, -1).forEach((item, i) => {
        gsap.to(item.firstElementChild, {
          scale: 0.93,
          ease: "none",
          transformOrigin: "50% 0%",
          scrollTrigger: { trigger: items[i + 1], start: "top 85%", end: "top 6.5rem", scrub: true },
        });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <ul ref={list} className="mt-12 space-y-5 lg:space-y-10">
      {FEATURE_GROUPS.map(({ key, icon: Icon, name, title, summary, how }) => (
        <li key={key} className="stack-item">
          <article className={`tone ${TONE[key]} grid items-center gap-8 rounded-3xl p-5 sm:p-9 lg:min-h-[33rem] lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:p-14`}>
            <div>
              <p className="flex items-center gap-2.5 text-[var(--ink)]"><Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />{name}</p>
              <h3 className="t-h2 mt-4">{title}</h3>
              <p className="t-body mt-4 max-w-lg">{summary}</p>
              <ol className="mt-6 hidden space-y-2.5 sm:block">
                {how.map((step, i) => <li key={step} className="flex gap-3"><span className="w-4 flex-none text-[var(--accent)]">{i + 1}</span>{step}</li>)}
              </ol>
              <Link href={`/features#group-${key}`} className="link mt-7 inline-flex items-center gap-1.5">See everything included<ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <GroupPreview group={key} />
          </article>
        </li>
      ))}
    </ul>
  );
}
