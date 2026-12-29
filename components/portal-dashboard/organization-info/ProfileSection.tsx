"use client";

import { FaBuilding, FaEnvelope, FaPhone, FaUserTie } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import type { RightMainSideOrganization } from "@/components/portal-dashboard/Layout/RightMainSide";
import { fmtDate } from "@/lib/employeePortal";

/** Company and owner contact details. There is no way to change these yet, so they are only shown. */
export default function ProfileSection({ organization, loading }: { organization: RightMainSideOrganization | null; loading: boolean }) {
  const o = organization;
  const facts = [
    { label: "Company name", value: o?.org_name, icon: <FaBuilding />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Company email", value: o?.org_email, href: "mailto:", icon: <FaEnvelope />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: "Company phone", value: o?.org_phone, href: "tel:", icon: <FaPhone />, tone: "bg-hr-success-soft text-hr-success-ink" },
    { label: "Owner", value: o?.owner_name, icon: <FaUserTie />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Owner email", value: o?.owner_email, href: "mailto:", icon: <FaEnvelope />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: "Owner phone", value: o?.owner_phone, href: "tel:", icon: <FaPhone />, tone: "bg-hr-success-soft text-hr-success-ink" },
  ];
  return (
    <HomeCard icon={<FaBuilding />} iconClassName="bg-hr-leave-soft text-[15px]! text-hr-primary" title="Company profile" subtitle={o?.created_at ? `On the portal since ${fmtDate(String(o.created_at))}` : "Company and owner contact details"}>
      <dl className={`grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 ${loading && !o ? "animate-pulse" : ""}`}>
        {facts.map((f) => {
          const value = f.value ? String(f.value).trim() : "";
          return (
            <div key={f.label} className="flex min-w-0 items-center gap-3 rounded-xl border border-hr-line bg-white p-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${f.tone}`} aria-hidden>{f.icon}</span>
              <div className="min-w-0">
                <dt className="text-[11.5px] leading-[18px] text-hr-muted">{f.label}</dt>
                <dd className="text-[13px] font-semibold leading-5 [overflow-wrap:anywhere]">
                  {value && f.href ? <a href={`${f.href}${value}`} className="hover:text-hr-primary hover:underline">{value}</a> : value || (loading ? "…" : "Not added")}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </HomeCard>
  );
}
