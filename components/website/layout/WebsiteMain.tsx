"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The landing page ("/") is full-bleed; inner pages (login, register…) keep the centred container. */
export default function WebsiteMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") {
    return <main className="w-full flex-1">{children}</main>;
  }
  return <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-28 sm:px-6">{children}</main>;
}
