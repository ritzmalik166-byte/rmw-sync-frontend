"use client";

import { useRef, useState, type ReactNode } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { FaBoxOpen, FaBoxesStacked, FaClipboardCheck, FaHandHoldingHand, FaHeadset, FaPlus, FaTicket, FaUser, FaUserCheck } from "react-icons/fa6";
import { useEmployeePortal } from "@/lib/employeePortal";
import { isOpenRequest, isOpenTicket, type TicketNeed } from "@/lib/employeeAssets";
import type { ManagementOverview } from "@/lib/assetManagement";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { HomeCard, HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssetsScene, FIELD, Tabs } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import AssetsWorkspace from "@/components/portal-dashboard/employee-portal/assets/AssetsWorkspace";
import { ExitItem, isPendingExit } from "@/components/portal-dashboard/employee-portal/assets/ManageAssets";
import { HandoverItem, TicketItem } from "@/components/portal-dashboard/employee-portal/assets/requestItems";
import AssetRegister from "./AssetRegister";
import HandoverForm from "./HandoverForm";
import { AddItemForm, AssignForm, EditItemForm } from "./ItemForm";

type Form = { kind: "assign" | "handover" | "add" | "edit"; itemId: number | null; no: number };

/** Asset Management for the people given that feature. Everyone else sees their own assets and their team's requests. */
export default function AssetManagement() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter(), pathname = usePathname(), mine = useSearchParams().get("view") === "mine";
  const access = useEmployeePortal<{ allowed: boolean }>(orgId, "/asset-management/access");
  if (!access.data) return access.error ? <Problem onRetry={access.reload}>{access.error}</Problem> : <HomeSkeleton />;
  if (!access.data.allowed) return <AssetsWorkspace management />;
  const show = (own: boolean) => router.replace(own ? `${pathname}?view=mine` : pathname, { scroll: false });
  return mine ? (
    <div className="space-y-4">
      <button type="button" onClick={() => show(false)} className={BTN.plain}><FaBoxesStacked aria-hidden /> Back to Asset Management</button>
      <AssetsWorkspace mineOnly />
    </div>
  ) : <Console orgId={orgId} onMine={() => show(true)} />;
}

const Problem = ({ children, onRetry }: { children: ReactNode; onRetry: () => void }) => (
  <p role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-[#fdd9de] px-4 py-3 text-[13.5px] text-[#9c0d2e]">{children}<button type="button" onClick={onRetry} className="shrink-0 font-semibold underline">Try again</button></p>
);

const Nothing = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#ddd3e2] px-4 py-12 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#dcf1de] text-[24px] text-[#0a9f55]" aria-hidden><FaClipboardCheck /></span>
    <p className="text-[14px] text-[#4a4d78]">{children}</p>
  </div>
);

function Console({ orgId, onMine }: { orgId: string; onMine: () => void }) {
  const { data, loading, error, reload } = useEmployeePortal<ManagementOverview>(orgId, "/asset-management/overview");
  const [tab, setTab] = useState<"assets" | "handovers" | "tickets">("assets");
  const [form, setForm] = useState<Form | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [need, setNeed] = useState<TicketNeed | "">("");
  const noticeRef = useRef<HTMLParagraphElement>(null);

  if (!data) return error ? <Problem onRetry={reload}>{error}</Problem> : <HomeSkeleton />;

  const owned = data.items.filter((i) => i.status !== "retired");
  const stock = data.items.filter((i) => i.status === "available"), used = data.items.filter((i) => i.status === "assigned").length;
  const openTickets = data.tickets.filter(isOpenTicket), openRequests = data.requests.filter(isOpenRequest), exits = data.exits.filter(isPendingExit);
  const start = (kind: Form["kind"], itemId: number | null = null) => { setNotice(null); setForm((f) => ({ kind, itemId, no: (f?.no ?? 0) + 1 })); };
  const close = () => setForm(null);
  function done(message: string) {
    setForm(null);
    setNotice(message);
    reload();
    window.setTimeout(() => noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }
  const shared = { orgId, onClose: close, onDone: done };
  const edited = form?.kind === "edit" ? data.items.find((i) => i.id === form.itemId) : undefined;
  const requests = data.requests.filter((r) => closed || isOpenRequest(r)), shownExits = data.exits.filter((x) => closed || isPendingExit(x));
  const tickets = data.tickets.filter((t) => (closed || isOpenTicket(t)) && (!need || t.need === need));
  const toggle = <button type="button" aria-pressed={closed} onClick={() => setClosed(!closed)} className={`${BTN.plain} h-9! px-3!`}>{closed ? "Open only" : "Show closed"}</button>;
  const cards = "grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3";

  return (
    <div className={`space-y-4 text-[#0b0b4f] transition-opacity ${loading ? "opacity-80" : ""}`}>
      <PageHero keepFacts eyebrow={<><FaBoxOpen className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Asset management</>}
        title={owned.length ? `${owned.length} company asset${owned.length === 1 ? "" : "s"}` : "Company assets"} text="Assign hardware and software, move it between people, and answer their tickets."
        art={<AssetsScene className="h-auto w-[116px] min-[400px]:w-[138px] sm:w-[240px] lg:w-[320px]" />}
        facts={[{ label: "In use", value: used, icon: <FaUserCheck /> }, { label: "In stock", value: stock.length, icon: <FaBoxesStacked /> }, { label: "Handovers", value: openRequests.length + exits.length, icon: <FaHandHoldingHand /> }, { label: "Tickets", value: openTickets.length, icon: <FaTicket /> }]}
        actions={<>
          <HeroButton icon={<FaPlus />} onClick={() => start("assign")}><span className="whitespace-nowrap">Assign asset</span></HeroButton>
          <button type="button" onClick={onMine} aria-label="My own assets" title="My own assets" className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2.5 rounded-xl bg-white/15 text-[14px] font-semibold ring-1 ring-white/25 transition hover:bg-white/25 md:px-4"><FaUser aria-hidden /><span className="max-md:hidden">My assets</span></button>
          <HeroRefresh busy={loading} onClick={reload} />
        </>} />

      {notice ? <p ref={noticeRef} role="status" className="success-banner-enter flex items-center justify-between gap-3 rounded-xl bg-[#c9ecd0] px-4 py-2.5 text-[13.5px] font-medium text-[#0a7040]">{notice}<button type="button" onClick={() => setNotice(null)} className="font-semibold underline">Dismiss</button></p> : null}
      {error ? <Problem onRetry={reload}>{error}</Problem> : null}

      {form?.kind === "assign" ? <AssignForm key={form.no} {...shared} items={data.items} people={data.people} itemId={form.itemId} />
        : form?.kind === "handover" ? <HandoverForm key={form.no} {...shared} items={data.items} requests={data.requests} people={data.people} itemId={form.itemId} />
          : form?.kind === "add" ? <AddItemForm key={form.no} {...shared} /> : edited ? <EditItemForm key={form!.no} {...shared} item={edited} /> : null}

      <Tabs label="Section" value={tab} onChange={setTab} options={[
        { id: "assets", label: "Assets", count: owned.length },
        { id: "handovers", label: "Handovers", count: openRequests.length + exits.length, alert: exits.length > 0 || data.requests.some((r) => r.status === "handed_over") },
        { id: "tickets", label: "Tickets", count: openTickets.length, alert: openTickets.length > 0 },
      ]} />

      {tab === "assets" ? (
        <AssetRegister orgId={orgId} me={data.me} items={data.items} requests={data.requests} onAdd={() => start("add")} onAssign={(id) => start("assign", id)} onHandOver={(id) => start("handover", id)} onEdit={(id) => start("edit", id)} onDone={done} />
      ) : tab === "handovers" ? (
        <HomeCard icon={<FaHandHoldingHand />} iconClassName="bg-[#ffdcb5] text-[17px]! text-[#d95f00]" title="Handovers" subtitle="To a colleague or back to stock" action={toggle}>
          <button type="button" onClick={() => start("handover")} className={`${BTN.primary} mb-3.5 max-sm:h-11 max-sm:w-full`}><FaPlus aria-hidden /> Start a handover</button>
          {requests.length || shownExits.length ? (
            <ul className={cards}>
              {shownExits.map((x) => <ExitItem key={`x${x.id}`} item={x} orgId={orgId} onDone={done} />)}
              {requests.map((r) => <HandoverItem key={`${r.id}-${r.receiver_id}-${r.status}`} item={r} orgId={orgId} manage people={data.people} onDone={done} />)}
            </ul>
          ) : <Nothing>{closed ? "No handovers yet." : "No open handovers."}</Nothing>}
        </HomeCard>
      ) : (
        <HomeCard icon={<FaHeadset />} iconClassName="bg-[#deecfd] text-[17px]! text-[#0b62c8]" title="Tickets" subtitle="What employees asked for" action={toggle}>
          <select aria-label="Kind of ticket" value={need} onChange={(e) => setNeed(e.target.value as typeof need)} className={`${FIELD} mb-3.5 sm:max-w-[240px]`}>
            <option value="">All tickets</option><option value="repair">Repairs</option><option value="replacement">Replacements</option><option value="new_asset">New items</option><option value="question">Questions</option>
          </select>
          {tickets.length ? <ul className={cards}>{tickets.map((t) => <TicketItem key={`${t.id}-${t.status}`} item={t} orgId={orgId} manage stock={stock} onDone={done} />)}</ul>
            : <Nothing>{closed || need ? "No tickets here." : "No open tickets."}</Nothing>}
        </HomeCard>
      )}
    </div>
  );
}
