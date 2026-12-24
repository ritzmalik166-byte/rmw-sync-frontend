"use client";

import { useEffect, useRef, useState } from "react";

import { FEATURE_GROUPS } from "../_lib/features";

/** Sticky in-page menu that follows the section being read. */
export default function FeatureNav() {
  const [active, setActive] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-30% 0px -65% 0px" },
    );
    FEATURE_GROUPS.forEach((g) => {
      const el = document.getElementById(`group-${g.key}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (list && link) list.scrollTo({ left: link.offsetLeft - list.clientWidth / 2 + link.clientWidth / 2 });
  }, [active]);

  return (
    <nav aria-label="Feature areas" className="sticky top-[4.5rem] z-30 border-y border-[var(--line)] bg-white">
      <ul ref={listRef} className="wrap no-bar relative flex gap-1 overflow-x-auto">
        {FEATURE_GROUPS.map((g) => {
          const on = active === `group-${g.key}`;
          return (
            <li key={g.key} className="flex-none">
              <a href={`#group-${g.key}`} aria-current={on ? "true" : undefined} className={`t-sm flex min-h-12 items-center border-b-2 px-3 font-medium ${on ? "border-[var(--accent-2)] text-[var(--ink)]" : "border-transparent hover:text-[var(--ink)]"}`}>
                {g.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
