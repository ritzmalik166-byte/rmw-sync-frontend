"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { FaBuilding, FaCalendarDays, FaCheck, FaLocationDot, FaPlus, FaUsers, FaWifi, FaXmark } from "react-icons/fa6";
import { HomeStat } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { isCurrentUserOrgAdmin } from "@/lib/orgAdminAccess";
import { fmtDate } from "@/lib/employeePortal";
import { organizationHasSubFeature, readOrganizationFeatureSnapshot } from "@/lib/orgFeatureAccess";
import { getOrganizationAddresses, type OrganizationAddress } from "@/services/organization";
import { getCompanyIPAddresses, type CompanyIpRow } from "@/services/organizationSettings";
import AddressSection from "./AddressSection";
import { useOrgList } from "./infoUi";
import OfficeIpSection, { assignedCount } from "./OfficeIpSection";
import ProfileSection from "./ProfileSection";

type Section = { id: string; label: string; icon: ReactNode; count?: number; body: ReactNode };

/**
 * Everything about the company on one page. To add more details later, write a section component and add it to `sections`:
 * the links at the top and the layout follow from that list.
 */
export default function OrganizationInfo() {
  const orgParam = String(useParams()?.org_id ?? "");
  const query = useSearchParams();
  const wanted = query.get("section");
  const ctx = useManagementDashboardContext();
  const org = ctx?.organization ?? null;
  const orgId = Number(org?.id ?? orgParam);

  const addresses = useOrgList<OrganizationAddress>(orgId, getOrganizationAddresses);
  const ips = useOrgList<CompanyIpRow>(orgId, getCompanyIPAddresses);
  const [notice, setNotice] = useState<string | null>(null);
  const [addingIp, setAddingIp] = useState(query.get("add") === "ip");

  const isOwner = org?.owner_id != null && String(org.owner_id) === String(ctx?.user?.user_id);
  // Some people may add an IP address without seeing the list.
  const mayAddIp = !ips.blocked || isCurrentUserOrgAdmin(ctx?.user?.user_role_name) ||
    organizationHasSubFeature(readOrganizationFeatureSnapshot(orgParam)?.groups ?? [], "company-ip-addresses-management", "create-new-ip-address");

  const ready = !addresses.busy && !ips.busy;
  const jumped = useRef(false);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => {
    if (!wanted || !ready || jumped.current) return;
    jumped.current = true;
    jump(wanted);
  }, [wanted, ready]);

  const sections: Section[] = [
    { id: "profile", label: "Profile", icon: <FaBuilding />, body: <ProfileSection organization={org} loading={Boolean(ctx?.loading)} /> },
    ...(addresses.blocked ? [] : [{ id: "addresses", label: "Addresses", icon: <FaLocationDot />, count: addresses.rows?.length, body: <AddressSection orgId={orgId} list={addresses} canEdit={isOwner} notify={setNotice} /> }]),
    ...(mayAddIp ? [{ id: "office-ips", label: "Office IPs", icon: <FaWifi />, count: ips.rows?.length, body: <OfficeIpSection orgId={orgId} list={ips} adding={addingIp} setAdding={setAddingIp} notify={setNotice} /> }] : []),
  ];

  const places = addresses.rows?.length ?? "—", networks = ips.rows?.length ?? "—";
  const people = ips.rows ? ips.rows.reduce((sum, r) => sum + assignedCount(r), 0) : "—";
  const since = org?.created_at ? fmtDate(String(org.created_at), { month: "short", year: "numeric" }) : "—";

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero eyebrow={<><FaBuilding className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Organization</>}
        title={org?.org_name?.trim() || "Your organization"}
        text="Company profile, office addresses and allowed networks."
        art={<img src="/portal/employee/art-office.webp" alt="" className="h-auto w-[112px] min-[400px]:w-[136px] sm:w-[250px] lg:w-[320px]" />}
        facts={[{ label: "Addresses", value: places, icon: <FaLocationDot /> }, { label: "Office IPs", value: networks, icon: <FaWifi /> }, { label: "IPs assigned", value: people, icon: <FaUsers /> }]}
        actions={<>
          {mayAddIp ? <HeroButton icon={<FaPlus />} disabled={!orgId} onClick={() => { setNotice(null); setAddingIp(true); }}>Add office IP</HeroButton> : null}
          <HeroRefresh busy={!ready} onClick={() => { void addresses.reload(); void ips.reload(); }} />
        </>} />

      <div className="hidden grid-cols-2 gap-[14px] lg:grid xl:grid-cols-4">
        <HomeStat tone="orange" icon={<FaLocationDot />} art="/portal/employee/art-clipboard.svg" label="Addresses" value={places} hint="Offices and branches" />
        <HomeStat tone="green" icon={<FaWifi />} art="/portal/employee/art-vault.svg" label="Office IPs" value={networks} hint="Allowed networks" />
        <HomeStat tone="blue" icon={<FaUsers />} art="/portal/employee/art-people.svg" label="IPs assigned" value={people} hint="To employees" />
        <HomeStat tone="purple" icon={<FaCalendarDays />} art="/portal/employee/art-calendar-purple.webp" label="Member since" value={since} hint="Joined the portal" />
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-2xl border border-[#bfe6cb] bg-[#e2f6e6] px-4 py-2.5 text-[13px] font-medium text-[#0a5c36]">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1 break-words">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/70"><FaXmark aria-hidden /></button>
        </p>
      ) : null}

      <nav aria-label="On this page" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {sections.map((s) => (
          <button key={s.id} type="button" onClick={() => jump(s.id)} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#ddd3e8] bg-white/80 px-3.5 text-[12.5px] font-semibold text-[#23265a] transition hover:border-[#5a34cb]/50 hover:text-[#5a34cb]">
            <span className="text-[#5a34cb]" aria-hidden>{s.icon}</span>{s.label}{s.count != null ? <span className="rounded-md bg-[#ece5ff] px-1.5 text-[#5a34cb] text-[11.5px] tabular-nums">{s.count}</span> : null}
          </button>
        ))}
      </nav>

      {sections.map((s) => <div key={s.id} id={s.id} className="scroll-mt-20 lg:scroll-mt-4">{s.body}</div>)}
    </div>
  );
}
