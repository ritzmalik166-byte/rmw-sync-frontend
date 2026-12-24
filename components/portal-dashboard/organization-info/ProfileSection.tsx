"use client";

import { FaBuilding, FaEnvelope, FaPhone, FaUserTie } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import type { RightMainSideOrganization } from "@/components/portal-dashboard/Layout/RightMainSide";
import { fmtDate } from "@/lib/employeePortal";

/** Company and owner contact details. There is no way to change these yet, so they are only shown. */
export default function ProfileSection({ organization, loading }: { organization: RightMainSideOrganization | null; loading: boolean }) {
  const o = organization;
  const facts = [
    { label: "Company name", value: o?.org_name, icon: <FaBuilding />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
    { label: "Company email", value: o?.org_email, href: "mailto:", icon: <FaEnvelope />, tone: "bg-[#ffe6c4] text-[#c85a00]" },
    { label: "Company phone", value: o?.org_phone, href: "tel:", icon: <FaPhone />, tone: "bg-[#c9ecd0] text-[#0a7040]" },
    { label: "Owner", value: o?.owner_name, icon: <FaUserTie />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
    { label: "Owner email", value: o?.owner_email, href: "mailto:", icon: <FaEnvelope />, tone: "bg-[#ffe6c4] text-[#c85a00]" },
    { label: "Owner phone", value: o?.owner_phone, href: "tel:", icon: <FaPhone />, tone: "bg-[#c9ecd0] text-[#0a7040]" },
  ];
  return (
    <HomeCard icon={<FaBuilding />} iconClassName="bg-[#e4d2fb] text-[17px]! text-[#5a34cb]" title="Company profile" subtitle={o?.created_at ? `On the portal since ${fmtDate(String(o.created_at))}` : "Company and owner contact details"}>
      <dl className={`grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 ${loading && !o ? "animate-pulse" : ""}`}>
        {facts.map((f) => {
          const value = f.value ? String(f.value).trim() : "";
          return (
            <div key={f.label} className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/80 p-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[16px] ${f.tone}`} aria-hidden>{f.icon}</span>
              <div className="min-w-0">
                <dt className="text-[12.5px] leading-[18px] text-[#4a4d78]">{f.label}</dt>
                <dd className="text-[14.5px] font-semibold leading-5 [overflow-wrap:anywhere]">
                  {value && f.href ? <a href={`${f.href}${value}`} className="hover:text-[#5a34cb] hover:underline">{value}</a> : value || (loading ? "…" : "Not added")}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </HomeCard>
  );
}
