"use client";

import { useEffect } from "react";

/** Old standalone pages (/about, /pricing, /contact, /checkout) now live as sections on the home page. */
export default function SectionRedirect({ section }: { section: string }) {
  useEffect(() => {
    window.location.replace(`/#${section}`);
  }, [section]);
  return (
    <p className="py-20 text-center text-sm text-slate-500">
      Redirecting… <a className="text-brand underline" href={`/#${section}`}>Continue</a>
    </p>
  );
}
