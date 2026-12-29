"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { FaHouse, FaLock } from "react-icons/fa6";
import { employeeFeatureOf, useMyAccess } from "@/lib/featureAccess";
import { primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";

/** Shows a short note instead of a page that HR switched off for this person (an old link or bookmark). */
export default function FeatureGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const orgId = String(useParams()?.org_id ?? "");
  const access = useMyAccess(orgId);
  const feature = employeeFeatureOf(pathname);
  if (!feature || !access?.off.includes(feature)) return children;
  return (
    <section className="hrms-card mx-auto mt-6 flex max-w-lg flex-col items-center px-6 py-10 text-center text-hr-ink">
      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-hr-half-soft text-[22px] text-hr-primary" aria-hidden><FaLock /></span>
      <h2 className="mt-4 text-[17px] font-semibold">This page is switched off for you</h2>
      <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-hr-muted">HR decides who can open which page. If you need this one, please ask them to switch it on.</p>
      <Link href={`/${pathname.split("/")[1]}/${orgId}/home`} className={`${primaryBtn} mt-5`}><FaHouse aria-hidden /> Back to home</Link>
    </section>
  );
}
