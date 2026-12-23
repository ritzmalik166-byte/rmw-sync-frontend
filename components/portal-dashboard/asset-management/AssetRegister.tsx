"use client";

import { useState, type ReactNode } from "react";
import { FaBoxesStacked, FaClock, FaFilePdf, FaHandHoldingHand, FaPen, FaPlus, FaRotateLeft, FaUserPlus } from "react-icons/fa6";
import { fmtDate } from "@/lib/employeePortal";
import { isOpenRequest, type HandoverRequest } from "@/lib/employeeAssets";
import { expiryOf, type CompanyAsset, type ItemStatus } from "@/lib/assetManagement";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssetPicture, assetType, Choice, ErrorNote, FIELD, isPdf, LABEL, StatePill, when } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { useSend } from "@/components/portal-dashboard/employee-portal/assets/requestItems";
import { sendAssets } from "@/lib/employeeAssets";
import { SearchBox } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { STATUS } from "./parts";

const PAGE = 24;
const CONDITION = { new: "New", good: "Good", fair: "Fair" };

export default function AssetRegister({ orgId, me, items, requests, onAdd, onAssign, onHandOver, onEdit, onDone }: {
  orgId: string; me: number; items: CompanyAsset[]; requests: HandoverRequest[]; onAdd: () => void; onAssign: (id: number) => void; onHandOver: (id: number) => void; onEdit: (id: number) => void; onDone: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | "hardware" | "software">("all");
  const [status, setStatus] = useState<ItemStatus | "current" | "expiring">("current");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<number | null>(null);
  const leaving = new Map(requests.filter(isOpenRequest).map((r) => [r.asset_id, r]));
  const q = search.trim().toLowerCase();
  const found = items.filter((i) => (kind === "all" || i.asset_kind === kind)
    && (status === "current" ? i.status !== "retired" : status === "expiring" ? i.status !== "retired" && expiryOf(i.expires_on) !== null : i.status === status)
    && (!q || `${i.asset_name} ${i.serial_number ?? ""} ${i.holder_name ?? ""} ${assetType(i.asset_type).label}`.toLowerCase().includes(q)));
  const open = items.find((i) => i.id === openId) ?? null;
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setLimit(PAGE); };

  return (
    <HomeCard icon={<FaBoxesStacked />} iconClassName="bg-[#e4d2fb] text-[17px]! text-[#5a34cb]" title="Company assets" subtitle={`${found.length} shown`}
      action={<button type="button" onClick={onAdd} className={`${BTN.plain} h-9! px-3!`}><FaPlus aria-hidden /> Add to stock</button>}>
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_300px_200px]">
        <SearchBox value={search} onChange={change(setSearch)} placeholder="Search asset, serial number or person" className="sm:col-span-2 xl:col-span-1" />
        <Choice label="Kind" value={kind} onChange={change(setKind)} options={[{ id: "all", label: "All" }, { id: "hardware", label: "Hardware" }, { id: "software", label: "Software" }]} />
        <select aria-label="Status" value={status} onChange={(e) => change(setStatus)(e.target.value as typeof status)} className={FIELD}>
          <option value="current">Any status</option>{(Object.keys(STATUS) as ItemStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}<option value="expiring">Expired or ending soon</option>
        </select>
      </div>
      <div className="mt-3.5">
        {found.length ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {found.slice(0, limit).map((i) => {
              const expiry = expiryOf(i.expires_on), going = i.assignment_id !== null && leaving.has(i.assignment_id);
              return (
                <li key={i.id} className="flex min-w-0 flex-col rounded-2xl border border-[#e9e0ee] bg-white/70 transition hover:border-[#5a34cb]/45 hover:shadow-[0_6px_16px_rgba(88,70,140,0.13)]">
                  <button type="button" onClick={() => setOpenId(i.id)} aria-label={`Details of ${i.asset_name}`} className="flex flex-1 items-start gap-3 rounded-t-2xl p-3 text-left">
                    <AssetPicture type={i.asset_type} url={i.asset_image_url} name="" className="h-16 w-16 shrink-0 rounded-xl" iconClassName="text-[26px]" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-[14.5px] font-bold leading-5">{i.asset_name}</span>
                      <span className="block truncate text-[12.5px] leading-[18px] text-[#4a4d78]">{[assetType(i.asset_type).label, i.serial_number].filter(Boolean).join(" · ")}</span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5"><StatePill pill={STATUS[i.status]} />
                        {expiry ? <StatePill pill={{ label: expiry === "expired" ? "Expired" : "Ends soon", icon: <FaClock />, cls: expiry === "expired" ? "bg-[#fdd9de] text-[#b80f36]" : "bg-[#ffe6c4] text-[#94480a]" }} /> : null}
                      </span>
                    </span>
                  </button>
                  <div className="flex min-h-[52px] items-center justify-between gap-2 border-t border-[#efe7ec] px-3 py-2">
                    {i.holder_name ? <span className="flex min-w-0 items-center gap-2"><UserAvatar name={i.holder_name} image={i.holder_image} className="h-8 w-8 shrink-0 rounded-full text-[13px]" /><span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-[18px]">{i.holder_name}</span><span className="block truncate text-[12px] leading-4 text-[#4a4d78]">{going ? "Handover in progress" : `Since ${fmtDate(i.assigned_at)}`}</span></span></span>
                      : <span className="min-w-0 truncate text-[12.5px] text-[#4a4d78]">{i.last_holder_name ? `Last with ${i.last_holder_name}` : "Not used yet"}</span>}
                    {i.status === "available" ? <button type="button" onClick={() => onAssign(i.id)} className={`${BTN.primary} h-9! shrink-0 px-3!`}><FaUserPlus aria-hidden /> Assign</button>
                      : i.status === "assigned" && !going ? <button type="button" onClick={() => onHandOver(i.id)} className={`${BTN.plain} h-9! shrink-0 px-3!`}><FaHandHoldingHand aria-hidden /> Hand over</button> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <HomeEmpty>{items.length ? "No asset matches." : "No assets yet. Assign one, or add it to stock."}</HomeEmpty>}
        {found.length > limit ? <button type="button" onClick={() => setLimit(limit + PAGE)} className={`${BTN.plain} mx-auto mt-4 flex!`}>Show more ({found.length - limit})</button> : null}
      </div>
      {open ? <ItemSheet key={open.id} orgId={orgId} me={me} item={open} handover={open.assignment_id === null ? undefined : leaving.get(open.assignment_id)} onClose={() => setOpenId(null)}
        onAssign={() => { setOpenId(null); onAssign(open.id); }} onHandOver={() => { setOpenId(null); onHandOver(open.id); }} onEdit={() => { setOpenId(null); onEdit(open.id); }} onDone={(m) => { setOpenId(null); onDone(m); }} /> : null}
    </HomeCard>
  );
}

function ItemSheet({ orgId, me, item: i, handover, onClose, onAssign, onHandOver, onEdit, onDone }: {
  orgId: string; me: number; item: CompanyAsset; handover?: HandoverRequest; onClose: () => void; onAssign: () => void; onHandOver: () => void; onEdit: () => void; onDone: (message: string) => void;
}) {
  const [taking, setTaking] = useState(false);
  const [condition, setCondition] = useState<"good" | "damaged" | "missing">("good");
  const [note, setNote] = useState("");
  const { busy, error, run } = useSend(orgId, onDone);
  const software = i.asset_kind === "software";
  const setStatus = (status: ItemStatus) => void run(() => sendAssets(orgId, "PATCH", `/asset-management/items/${i.id}`, { status }), `${i.asset_name} is now marked “${STATUS[status].label}”.`);
  const takeBack = () => void run(() => sendAssets(orgId, "POST", `/asset-management/items/${i.id}/take-back`, { condition, note }), `${i.asset_name} was taken back from ${i.holder_name}.`);
  const facts = ([
    ["Type", assetType(i.asset_type).label], [software ? "Licence or account" : "Serial number", i.serial_number], ["Condition", i.asset_condition ? CONDITION[i.asset_condition] : null],
    ["Bought on", i.purchased_on ? fmtDate(i.purchased_on) : null], [software ? "Licence ends" : "Warranty ends", i.expires_on ? fmtDate(i.expires_on) : null], ["Last with", i.holder_id ? null : i.last_holder_name],
  ] as [string, ReactNode][]).filter(([, v]) => v);

  return (
    <LeaveSheet icon={assetType(i.asset_type).icon} title={i.asset_name} subtitle={STATUS[i.status].label} onClose={onClose} busy={busy}
      footer={taking ? <><button type="button" disabled={busy} onClick={() => setTaking(false)} className={BTN.plain}>Back</button><button type="button" disabled={busy} onClick={takeBack} className={BTN.primary}>{busy ? "Saving…" : "Confirm"}</button></>
        : <><button type="button" disabled={busy} onClick={onEdit} className={BTN.plain}><FaPen aria-hidden /> Edit</button>
          {i.status === "available" ? <button type="button" disabled={busy} onClick={onAssign} className={BTN.primary}><FaUserPlus aria-hidden /> Assign</button>
            : i.status === "assigned" && !handover ? <button type="button" onClick={onHandOver} className={BTN.primary}><FaHandHoldingHand aria-hidden /> Hand over</button> : null}</>}>
      <div className="space-y-4">
        {taking ? (
          <>
            <p className="text-[14px] leading-[21px]">Record that you have received this from <b>{i.holder_name}</b>. They are told in their bell.</p>
            <div><span className={LABEL}>How is it?</span><Choice label="Condition" value={condition} onChange={setCondition} disabled={busy} options={[{ id: "good", label: "Good" }, { id: "damaged", label: "Damaged" }, { id: "missing", label: "Missing" }]} /></div>
            <label className="block"><span className={LABEL}>Note <span className="font-normal text-[#4a4d78]">(optional)</span></span><input value={note} maxLength={500} disabled={busy} onChange={(e) => setNote(e.target.value)} className={FIELD} /></label>
          </>
        ) : (
          <>
            <AssetPicture type={i.asset_type} url={i.asset_image_url} name={i.asset_name} className="h-[180px] w-full rounded-2xl object-contain!" iconClassName="text-[76px]" />
            {i.holder_name ? (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#d9cdf6] bg-[#f8f5ff] p-3">
                <UserAvatar name={i.holder_name} image={i.holder_image} className="h-11 w-11 shrink-0 rounded-full text-[17px]" />
                <div className="min-w-0 flex-1"><p className="truncate text-[14.5px] font-bold leading-5">{i.holder_name}</p><p className="text-[12.5px] leading-[18px] text-[#4a4d78]">Since {when(i.assigned_at)}</p></div>
                {i.holder_id !== me && !handover?.receiver_id ? <button type="button" onClick={() => setTaking(true)} className={`${BTN.plain} h-9! px-3!`}><FaRotateLeft aria-hidden /> Take back now</button> : null}
              </div>
            ) : null}
            {handover ? <p className="rounded-xl bg-[#ffefdd] px-3 py-2 text-[13px] leading-[19px] text-[#7d3a00]">Handover in progress{handover.receiver_name ? ` to ${handover.receiver_name}` : ""}, due {when(handover.due_at)}.</p> : null}
            <dl className="grid grid-cols-2 gap-2.5">{facts.map(([k, v]) => <div key={k} className="min-w-0 rounded-xl bg-[#f1ecff] px-3 py-2"><dt className="text-[12.5px] text-[#4a4d78]">{k}</dt><dd className="break-words text-[14.5px] font-bold leading-5">{v}</dd></div>)}</dl>
            {i.notes ? <div><h3 className="text-[13px] font-semibold text-[#4a4d78]">Notes</h3><p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-[21px]">{i.notes}</p></div> : null}
            {isPdf(i.asset_image_url) ? <a href={i.asset_image_url!} target="_blank" rel="noreferrer" className={`${BTN.plain} w-full`}><FaFilePdf className="text-[#d3123f]" aria-hidden /> Open the attached document</a> : null}
            {i.status !== "assigned" ? (
              <div><span className={LABEL}>Mark as</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(["available", "repair", "lost", "retired"] as const).filter((s) => s !== i.status).map((s) => <button key={s} type="button" disabled={busy} onClick={() => setStatus(s)} className={`${BTN.plain} px-2!`}><span className="text-[12px]" aria-hidden>{STATUS[s].icon}</span>{STATUS[s].label}</button>)}</div>
              </div>
            ) : null}
          </>
        )}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </LeaveSheet>
  );
}
