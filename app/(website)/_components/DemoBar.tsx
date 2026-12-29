"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { EnquireButton, MARKETING_PATHS } from "./Enquiry";

/** Phones: "Book a demo" stays at the bottom of the screen once the first screen has been scrolled past. */
export default function DemoBar() {
  const pathname = usePathname();
  const [past, setPast] = useState(false);

  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (!past || !MARKETING_PATHS.has(pathname)) return null;
  return (
    <div className="rise fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:hidden">
      <EnquireButton className="btn btn-primary w-full">Book a demo</EnquireButton>
    </div>
  );
}
