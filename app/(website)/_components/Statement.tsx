"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef } from "react";

/** One sentence that fills in word by word as it is scrolled through. */
export default function Statement({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const split = SplitText.create(ref.current, { type: "words", aria: "none" });
      gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 78%", end: "bottom 45%", scrub: 0.5 } });
      return () => split.revert();
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="band"><div className="wrap"><p ref={ref} className="t-h1 max-w-5xl">{children}</p></div></section>
  );
}
