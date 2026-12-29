"use client";

import { buttonCls } from "@/components/portal-dashboard/kit";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { type ReactNode, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { FaArrowRotateLeft, FaBoxOpen, FaCalendarDays, FaCircleInfo, FaCube, FaFilePdf, FaHandHoldingHand, FaHandshake, FaInbox, FaScrewdriverWrench, FaUserTie } from "react-icons/fa6";
import { useEmployeePortal } from "@/lib/employeePortal";
import { type AssetRow, type AssetsOverview, isOpenRequest, isOpenTicket } from "@/lib/employeeAssets";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { HomeCard, HomeEmpty, HomeSkeleton } from "../homeUi";
import { BTN, LeaveSheet } from "../leaves/leaveUi";
import { AssetPicture, assetType, isPdf, Tabs, when } from "./assetUi";
import ManageAssets, { countToHandle } from "./ManageAssets";
import { HandoverItem, TicketItem } from "./requestItems";
import TicketForm from "./TicketForm";

const CONDITION = { new: "New", good: "Good", fair: "Fair" };
const CLOSED: Record<string, string> = { returned: "Returned", damaged: "Returned damaged", lost: "Lost" };

function heldFor(from: string) {
  const days = Math.floor((Date.now() - new Date(from.replace(" ", "T")).getTime()) / 86400000);
  if (days < 1) return "Since today";
  if (days < 31) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.floor(days / 30.44);
  return months < 12 ? `${months} month${months === 1 ? "" : "s"}` : `${Math.floor(months / 12)} yr${months % 12 ? ` ${months % 12} mo` : ""}`;
}

function AssetCard({ a, flag, action, onOpen }: { a: AssetRow; flag: string | null; action: ReactNode; onOpen: () => void }) {
  const chip = a.is_returned ? CLOSED[a.asset_status] ?? "Returned" : flag ?? "In use";
  const tone = a.is_returned ? "bg-white/95 text-hr-muted" : flag ? "bg-hr-late-soft text-hr-late-ink" : "bg-hr-success-soft text-hr-success-ink";
  return (
    <li className="@container flex min-w-0 flex-[1_1_270px]">
      <article className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-hr-line bg-white transition hover:border-hr-primary/40 @min-[600px]:flex-row">
        <button type="button" onClick={onOpen} aria-label={`Details of ${a.asset_name}`} className="relative block h-[128px] shrink-0 sm:h-[164px] @min-[600px]:h-auto @min-[600px]:min-h-[230px] @min-[600px]:w-[42%]">
          <AssetPicture type={a.asset_type} url={a.asset_image_url} name={a.asset_name} className={`absolute inset-0 h-full w-full ${a.is_returned ? "opacity-60 grayscale-[0.6]" : ""}`} iconClassName="text-[54px]" />
          <span className={`absolute left-3 top-3 rounded-lg px-2.5 text-[11.5px] font-semibold leading-6 shadow-sm ${tone}`}>{chip}</span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <p className="text-[11.5px] font-semibold leading-4 text-hr-primary">{assetType(a.asset_type).label}</p>
          <h3 className="mt-0.5 line-clamp-2 break-words text-[14.5px] font-semibold leading-6">{a.asset_name}</h3>
          <dl className="mb-3.5 mt-3 space-y-2.5 text-[12.5px] leading-5">
            <div className="flex items-center gap-2.5">
              <UserAvatar name={a.given_by_name} image={a.given_by_image} className="h-8 w-8 rounded-full text-[12px]" />
              <div className="min-w-0"><dt className="text-[11.5px] leading-4 text-hr-muted">Assigned by</dt><dd className="truncate font-semibold">{a.given_by_name ?? "—"}</dd></div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hr-half-soft text-[12px] text-hr-primary" aria-hidden><FaCalendarDays /></span>
              <div className="min-w-0"><dt className="text-[11.5px] leading-4 text-hr-muted">Assigned on</dt><dd className="font-semibold">{when(a.assigned_at)}</dd></div>
            </div>
          </dl>
          <div className="mt-auto flex flex-wrap gap-2 border-t border-hr-line pt-3 *:flex-auto *:px-3!"><button type="button" onClick={onOpen} className={BTN.plain}><FaCircleInfo aria-hidden /> Details</button>{action}</div>
        </div>
      </article>
    </li>
  );
}

function AssetDetails({ a, onClose, footer }: { a: AssetRow; onClose: () => void; footer: ReactNode }) {
  const facts: [string, ReactNode][] = [
    ["Type", assetType(a.asset_type).label], ["Serial number", a.serial_number ?? "Not recorded"], ["Assigned by", a.given_by_name ?? "—"], ["Assigned on", when(a.assigned_at)],
    ...(a.is_returned ? [["Returned to", a.returned_to_name ?? "—"], ["Returned on", when(a.returned_at)]] as [string, ReactNode][] : [["Condition when given", a.asset_condition ? CONDITION[a.asset_condition] : "Not recorded"], ["With you for", heldFor(a.assigned_at)]] as [string, ReactNode][]),
  ];
  return (
    <LeaveSheet icon={assetType(a.asset_type).icon} title={a.asset_name} subtitle={a.is_returned ? CLOSED[a.asset_status] ?? "Returned" : "Assigned to you"} onClose={onClose} footer={footer}>
      <div className="space-y-4">
        <AssetPicture type={a.asset_type} url={a.asset_image_url} name={a.asset_name} className="h-[210px] w-full rounded-xl object-contain!" iconClassName="text-[70.5px]" />
        <dl className="grid grid-cols-2 gap-2.5">{facts.map(([k, v]) => <div key={k} className="min-w-0 rounded-xl bg-hr-fill px-3 py-2"><dt className="text-[11.5px] text-hr-muted">{k}</dt><dd className="break-words text-[13px] font-semibold leading-5">{v}</dd></div>)}</dl>
        {a.asset_summary ? <div><h3 className="text-[12px] font-semibold text-hr-muted">Notes</h3><p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-[21px]">{a.asset_summary}</p></div> : null}
        {isPdf(a.asset_image_url) ? <a href={a.asset_image_url!} target="_blank" rel="noreferrer" className={`${BTN.plain} w-full`}><FaFilePdf className="text-hr-absent-ink" aria-hidden /> Open the attached document</a> : null}
      </div>
    </LeaveSheet>
  );
}

/** `mineOnly`: just this person's own assets, for people who have the Asset Management page for the rest. */
export default function AssetsWorkspace({ management = false, mineOnly = false }: { management?: boolean; mineOnly?: boolean }) {
  const orgId = String(useParams()?.org_id ?? "");
  const search = useSearchParams();
  const { data, loading, error, reload } = useEmployeePortal<AssetsOverview>(orgId, "/employee-assets/portal/overview");
  const [viewPick, setView] = useState<"mine" | "manage" | null>(null);
  const [shelf, setShelf] = useState<"held" | "returned">("held");
  const [tabPick, setTab] = useState<"handover" | "tickets" | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [formNo, setFormNo] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null), listRef = useRef<HTMLDivElement>(null), noticeRef = useRef<HTMLParagraphElement>(null);

  if (!data) return error ? <p role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-hr-absent-soft px-4 py-3 text-[12.5px] text-hr-absent-ink">{error}<button type="button" onClick={reload} className="shrink-0 font-semibold underline">Try again</button></p> : <HomeSkeleton />;

  const held = data.assets.filter((a) => !a.is_returned), returned = data.assets.filter((a) => a.is_returned);
  const openRequests = data.requests.filter(isOpenRequest), openTickets = data.tickets.filter(isOpenTicket), toHandOver = data.requests.filter((r) => r.status === "pending");
  const flags = new Map<number, string>([...openTickets.flatMap((t): [number, string][] => t.asset_id === null || t.need === "question" ? [] : [[t.asset_id, t.need === "repair" ? "Repair requested" : "Replacement requested"]]), ...openRequests.map((r): [number, string] => [r.asset_id, "Handover requested"])]);
  const leaving = new Set(toHandOver.map((r) => r.asset_id));
  const manage = mineOnly ? null : data.manage;
  const view = manage ? viewPick ?? (management || search.get("view") === "manage" ? "manage" : "mine") : "mine";
  const tab = tabPick ?? (toHandOver.length || !data.tickets.length ? "handover" : "tickets");
  const toHandle = manage ? countToHandle(manage) : 0;
  const shown = shelf === "held" ? held : returned;
  const detail = data.assets.find((a) => a.id === openId) ?? null;

  const shelfTabs = returned.length ? <Tabs label="Show assets" value={shelf} onChange={setShelf} options={[{ id: "held", label: "In use", count: held.length }, { id: "returned", label: "Returned", count: returned.length }]} /> : null;

  const goTo = (ref: typeof formRef) => window.setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  const report = (id: number | null) => { setView("mine"); if (id) { setPicked(id); setFormNo((n) => n + 1); } setOpenId(null); goTo(formRef); };
  const handOver = () => { setView("mine"); setTab("handover"); setOpenId(null); goTo(listRef); };
  const clearForm = () => { setPicked(null); setFormNo((n) => n + 1); };
  function done(message: string) {
    setNotice(message);
    reload();
    window.setTimeout(() => noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }
  const actionFor = (a: AssetRow) => a.is_returned ? null
    : leaving.has(a.id) ? <button type="button" onClick={handOver} className={BTN.primary}><FaHandHoldingHand aria-hidden /> Hand over</button>
      : flags.has(a.id) ? <button type="button" onClick={() => { setTab(openTickets.some((t) => t.asset_id === a.id) ? "tickets" : "handover"); setOpenId(null); goTo(listRef); }} className={BTN.plain}>See request</button>
        : <button type="button" onClick={() => report(a.id)} className={BTN.primary}><FaScrewdriverWrench aria-hidden /> Report</button>;

  return (
    <div className={`space-y-4 text-hr-ink transition-opacity ${loading ? "opacity-80" : ""}`}>
      <PageHero keepFacts title={held.length ? `${held.length} asset${held.length === 1 ? "" : "s"} in your care` : "Your company assets"} text="See what is assigned to you, hand it over when asked, and get help when something breaks."
        facts={[{ label: "In use", value: held.length, icon: <FaCube /> }, { label: "To hand over", value: toHandOver.length, icon: <FaHandHoldingHand /> }, { label: "Open tickets", value: openTickets.length, icon: <FaScrewdriverWrench /> }, { label: "Returned", value: returned.length, icon: <FaArrowRotateLeft /> }]}
        actions={<>
          {toHandOver.length ? <HeroButton icon={<FaHandHoldingHand />} onClick={handOver}>Hand over</HeroButton> : null}
          <button type="button" onClick={() => report(null)} className={buttonCls(toHandOver.length ? "secondary" : "primary", "max-md:flex-1")}><FaScrewdriverWrench aria-hidden /> {held.length ? "Report a problem" : "Ask for something"}</button>
          <HeroRefresh busy={loading} onClick={reload} />
        </>} />

      {notice ? <p ref={noticeRef} role="status" className="flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-4 py-2.5 text-[12.5px] font-medium text-hr-success-ink">{notice}<button type="button" onClick={() => setNotice(null)} className="font-semibold underline">Dismiss</button></p> : null}
      {error ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-4 py-2.5 text-[12.5px] text-hr-absent-ink">{error}</p> : null}

      {manage ? <Tabs label="Choose view" value={view} onChange={setView} options={[{ id: "mine", label: "My assets", count: held.length }, { id: "manage", label: "Team requests", count: toHandle, alert: toHandle > 0 }]} /> : null}

      {view === "manage" && manage ? <ManageAssets manage={manage} orgId={orgId} onDone={done} /> : (
        <>
          {data.receiving.length ? (
            <HomeCard icon={<FaHandshake />} iconClassName="bg-hr-half-soft text-[15px]! text-hr-primary" title="Take over from a colleague" subtitle="Confirm here when you have the item">
              <ul className={`grid gap-3 ${data.receiving.length > 1 ? "md:grid-cols-2 xl:grid-cols-3" : ""}`}>{data.receiving.map((r) => <HandoverItem key={r.id} item={r} orgId={orgId} receiver onDone={done} />)}</ul>
            </HomeCard>
          ) : null}
          <HomeCard icon={<FaBoxOpen />} iconClassName="bg-hr-leave-soft text-[15px]! text-hr-primary" title="Assigned to you" subtitle="Everything the company has given you"
            action={shelfTabs ? <div className="max-sm:hidden">{shelfTabs}</div> : undefined}>
            {shelfTabs ? <div className="mb-3 sm:hidden">{shelfTabs}</div> : null}
            {shown.length ? <ul className="flex flex-wrap gap-3.5">{shown.map((a) => <AssetCard key={a.id} a={a} flag={flags.get(a.id) ?? null} action={actionFor(a)} onOpen={() => setOpenId(a.id)} />)}</ul> : (
              <div className="grid items-center gap-5 rounded-xl border border-dashed border-hr-leave/25 bg-white/40 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:p-6">
                <div className="text-center lg:text-left">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-hr-half-soft text-[20px] text-hr-primary" aria-hidden><FaBoxOpen /></span>
                  <h3 className="mt-3 text-[15px] font-semibold">{shelf === "held" ? "Nothing assigned to you yet" : "Nothing returned yet"}</h3>
                  <p className="mt-1 text-[13px] leading-[21px] text-hr-muted">When HR gives you a laptop, mouse or any other item, it appears here with its photo and details.</p>
                </div>
                <ol className="grid gap-3 sm:grid-cols-3">
                  {([[<FaUserTie key="1" />, "You receive it", "See who assigned it, and the date and time.", "bg-hr-success-soft text-hr-success-ink"], [<FaScrewdriverWrench key="2" />, "Something breaks", "Ask for a repair or a replacement.", "bg-hr-late-soft text-hr-late-ink"], [<FaHandHoldingHand key="3" />, "You hand it over", "When it is asked back, mark it here and get a confirmation.", "bg-hr-half-soft text-hr-primary"]] as const).map(([icon, t, d, c]) => (
                    <li key={t} className="flex gap-3 rounded-xl border border-hr-line bg-white p-3.5 sm:flex-col">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${c}`} aria-hidden>{icon}</span>
                      <div><h4 className="text-[13px] font-semibold leading-5">{t}</h4><p className="mt-0.5 text-[12px] leading-[19px] text-hr-muted">{d}</p></div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </HomeCard>

            <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div ref={formRef} className="min-w-0 scroll-mt-20 lg:scroll-mt-4"><TicketForm key={formNo} orgId={orgId} assets={held} blocked={flags} reviewers={data.reviewers} picked={picked} onPick={setPicked} onClear={clearForm} onSaved={(m) => { clearForm(); setTab("tickets"); done(m); }} /></div>
              <div ref={listRef} className="flex min-w-0 scroll-mt-20 flex-col lg:scroll-mt-4">
                <HomeCard icon={<FaInbox />} iconClassName="bg-hr-half-soft text-[15px]! text-hr-primary" title="My requests" subtitle="Handovers asked from you, and your tickets"
                  className="flex grow flex-col xl:min-h-[420px] xl:basis-0" bodyClassName="flex flex-1 flex-col xl:min-h-0">
                  <Tabs label="Kind of request" value={tab} onChange={setTab} options={[{ id: "handover", label: "Handovers", count: data.requests.length, alert: toHandOver.length > 0 }, { id: "tickets", label: "Tickets", count: data.tickets.length }]} />
                  <div className="mt-3 flex-1 xl:-mr-2 xl:min-h-0 xl:overflow-y-auto xl:pr-2 xl:[scrollbar-color:var(--color-hr-field)_transparent] xl:[scrollbar-width:thin]">
                    {(tab === "handover" ? data.requests : data.tickets).length ? (
                      <ul className={`grid gap-3 ${(tab === "handover" ? data.requests : data.tickets).length > 1 ? "md:grid-cols-2 xl:grid-cols-1" : ""}`}>
                        {tab === "handover" ? data.requests.map((r) => <HandoverItem key={r.id} item={r} orgId={orgId} onDone={done} />) : data.tickets.map((t) => <TicketItem key={t.id} item={t} orgId={orgId} onDone={done} />)}
                      </ul>
                    ) : <HomeEmpty>{tab === "handover" ? "Nobody has asked for an asset back." : "You have not asked for anything yet."}</HomeEmpty>}
                  </div>
                </HomeCard>
              </div>
            </div>
        </>
      )}

      {detail ? <AssetDetails a={detail} onClose={() => setOpenId(null)} footer={<><button type="button" onClick={() => setOpenId(null)} className={BTN.plain}>Close</button>{actionFor(detail)}</>} /> : null}
    </div>
  );
}
