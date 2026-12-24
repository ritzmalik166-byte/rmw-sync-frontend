"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { jumpToHash, setLenis } from "../_lib/scroll";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Lenis smooth scrolling plus the shared GSAP ScrollTrigger effects:
 *   data-reveal          rises into view once
 *   data-reveal-group    children rise into view one after another
 *   data-depth="60"      drifts by that many pixels while scrolling past
 *   data-tilt            product screen that lies back, then stands up as it is scrolled to
 *   h2.t-h2              every section heading rises line by line
 * Everything stays fully visible for visitors who prefer reduced motion.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.11, anchors: true });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setLenis(lenis);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;

      gsap.utils.toArray<HTMLElement>("[data-reveal]").filter(belowFold).forEach((el) => {
        gsap.from(el, { y: 36, opacity: 0, duration: 0.9, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
      });
      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").filter(belowFold).forEach((group) => {
        gsap.from(group.children, { y: 44, opacity: 0, duration: 0.8, stagger: 0.09, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: { trigger: group, start: "top 85%", once: true } });
      });
      gsap.utils.toArray<HTMLElement>("main h2.t-h2").filter(belowFold).forEach((el) => {
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit: (split) => gsap.from(split.lines, { yPercent: 105, duration: 1, stagger: 0.1, ease: "power4.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }),
        });
      });
      gsap.utils.toArray<HTMLElement>("[data-tilt]").forEach((el) => {
        gsap.fromTo(el, { rotateX: 20, scale: 0.94, transformPerspective: 1400, transformOrigin: "50% 0%" }, { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "+=420", scrub: 0.5 } });
      });
      gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
        const depth = Number(el.dataset.depth) * (window.innerWidth < 768 ? 0.35 : 1);
        const inHero = el.closest("[data-hero]");
        gsap.fromTo(el, { y: inHero ? 0 : depth }, { y: -depth, ease: "none", scrollTrigger: { trigger: inHero ?? el, start: inHero ? "top top" : "top bottom", end: "bottom top", scrub: 0.6 } });
      });
    });

    // The pinned section adds height once it is set up, so a link to a section is followed again after that.
    const settle = setTimeout(() => {
      ScrollTrigger.refresh();
      jumpToHash();
    }, 150);

    // Opening an FAQ or changing a tab changes the page height, so positions are measured again.
    let timer: ReturnType<typeof setTimeout>;
    let height = document.body.scrollHeight;
    const observer = new ResizeObserver(() => {
      if (Math.abs(document.body.scrollHeight - height) < 2) return;
      height = document.body.scrollHeight;
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    observer.observe(document.body);

    return () => {
      clearTimeout(settle);
      clearTimeout(timer);
      observer.disconnect();
      mm.revert();
    };
  }, [pathname]);

  return null;
}
