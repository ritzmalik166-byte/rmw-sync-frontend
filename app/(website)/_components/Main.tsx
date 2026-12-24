"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Account pages share a tinted, padded container. Marketing pages are full width. */
const ACCOUNT_PATHS = new Set(["/login", "/register", "/create-organization", "/dashboard", "/portal"]);

export default function Main({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (!ACCOUNT_PATHS.has(pathname)) return <main className="w-full flex-1">{children}</main>;
  return (
    <main className="flex-1 bg-[var(--tint)]">
      <div className="wrap py-8 sm:py-14">{children}</div>
    </main>
  );
}
