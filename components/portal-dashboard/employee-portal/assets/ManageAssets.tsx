"use client";

import { useState } from "react";
import { FaClipboardCheck, FaHandHoldingHand, FaListCheck } from "react-icons/fa6";
import { type AssetsOverview, type ExitHandover, isOpenRequest, isOpenTicket, sendAssets } from "@/lib/employeeAssets";
import { HANDOVER_UPDATE_STATUS_OPTIONS, normalizeHandoverStatus, updateMyAssignedHandoverStatus } from "@/services/handoverAssigned";
import { HomeCard } from "../homeUi";
import { BTN } from "../leaves/leaveUi";
import { AREA, AssetPicture, assetType, ErrorNote, FIELD, HANDOVER_PILL, LABEL, StatePill, Tabs, when } from "./assetUi";
import { HandoverItem, ItemShell, Note, TicketItem, useSend } from "./requestItems";

type Manage = NonNullable<AssetsOverview["manage"]>;
export const isPendingExit = (e: ExitHandover) => normalizeHandoverStatus(e.handover_status) === "pending";
export const countToHandle = (m: Manage) => m.tickets.filter(isOpenTicket).length + m.requests.filter((r) => r.status === "handed_over").length + m.exits.filter(isPendingExit).length;

export function ExitItem({ item: x, orgId, onDone }: { item: ExitHandover; orgId: string; onDone: (m: string) => void }) {
  const [remarks, setRemarks] = useState("");
  const { busy, error, run } = useSend(orgId, onDone);
  const status = normalizeHandoverStatus(x.handover_status);
  const pill = status === "handover_completed" ? HANDOVER_PILL.completed : status === "pending" ? { ...HANDOVER_PILL.pending, label: "Pending" } : { ...HANDOVER_PILL.cancelled, label: status === "damaged" ? "Damaged" : "Missing", cls: "bg-hr-absent-soft text-hr-absent-ink" };
  return (
    <ItemShell type={x.asset_type} url={x.asset_image_url} name={x.asset_name ?? x.custom_task_name ?? `Asset #${x.asset_id}`} pill={<StatePill pill={pill} />}
      line={<><b className="font-semibold text-hr-ink">{x.employee_name}</b> is leaving{x.handover_date ? ` · due ${when(x.handover_date)}` : ""}</>}>
      {x.remarks ? <Note from="Remarks">{x.remarks}</Note> : null}
      {status === "pending" && x.employee_exit_process_id != null ? (
        <div className="mt-auto space-y-2.5">
          <input value={remarks} maxLength={1000} onChange={(e) => setRemarks(e.target.value)} aria-label="Remarks" placeholder="Remarks (optional)" className={FIELD} />
          <div className="grid grid-cols-3 gap-2">
            {HANDOVER_UPDATE_STATUS_OPTIONS.map((o) => (
              <button key={o.value} type="button" disabled={busy} className={`${o.value === "handover_completed" ? BTN.primary : BTN.plain} px-2!`}
                onClick={() => void run(() => updateMyAssignedHandoverStatus(localStorage.getItem("token") ?? "", orgId, x.employee_exit_process_id!, x.employee_id, x.id, { handover_status: o.value, remarks: remarks.trim() || null }), "Handover updated.")}>
                {o.value === "handover_completed" ? "Received" : o.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </ItemShell>
  );
}

/** On-page form for management to ask for an asset back. */
function AskBackForm({ manage, orgId, onDone }: { manage: Manage; orgId: string; onDone: (m: string) => void }) {
  const [person, setPerson] = useState("");
  const [assetId, setAssetId] = useState<number | null>(null);
  const [due, setDue] = useState("");
  const [reason, setReason] = useState("");
  const { busy, error, setError, run } = useSend(orgId, onDone);
  const leaving = new Set(manage.requests.filter(isOpenRequest).map((r) => r.asset_id));
  const free = manage.assets.filter((a) => !leaving.has(a.id));
  const people = [...new Map(free.map((a) => [String(a.employee_id), a.employee_name]))];
  const theirs = free.filter((a) => String(a.employee_id) === person);
  const asset = theirs.find((a) => a.id === assetId) ?? (theirs.length === 1 ? theirs[0] : null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!asset) return setError("Choose a person and an asset.");
    if (!due) return setError("Choose the date and time to hand over by.");
    if (!reason.trim()) return setError("Write the reason.");
    void run(async () => {
      await sendAssets(orgId, "POST", "requests", { asset_id: asset.id, due_at: due, reason: reason.trim() });
      setPerson(""); setAssetId(null); setDue(""); setReason("");
    }, `${asset.employee_name} was asked to hand over ${asset.asset_name}.`);
  }

  return (
    <HomeCard className="flex flex-col" bodyClassName="flex flex-1 flex-col" icon={<FaHandHoldingHand />} iconClassName="bg-hr-leave-soft text-[15px]! text-hr-primary" title="Ask for an asset back" subtitle="The employee is told in their bell">
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
        <div>
          <label htmlFor="back-person" className={LABEL}>From whom?</label>
          <select id="back-person" value={person} onChange={(e) => { setPerson(e.target.value); setAssetId(null); }} disabled={!people.length} className={FIELD}>
            <option value="">{people.length ? "Choose an employee" : "Nobody has an asset yet"}</option>
            {people.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        {theirs.length ? (
          <fieldset>
            <legend className={LABEL}>Which asset?</legend>
            <div className="grid gap-2">
              {theirs.map((a) => (
                <button key={a.id} type="button" aria-pressed={asset?.id === a.id} onClick={() => setAssetId(a.id)} className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${asset?.id === a.id ? "border-hr-primary bg-hr-half-soft ring-1 ring-hr-primary" : "border-hr-field bg-white hover:border-hr-primary/60"}`}>
                  <AssetPicture type={a.asset_type} url={a.asset_image_url} name="" className="h-9 w-9 shrink-0 rounded-lg" iconClassName="text-[15px]" />
                  <span className="min-w-0"><span className="block truncate text-[12.5px] font-semibold leading-5">{a.asset_name}</span><span className="block truncate text-[11.5px] leading-[18px] text-hr-muted">{assetType(a.asset_type).label}{a.serial_number ? ` · ${a.serial_number}` : ""}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div><label htmlFor="back-due" className={LABEL}>Hand over by</label><input id="back-due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={FIELD} /></div>
        <div className="flex flex-1 flex-col"><label htmlFor="back-reason" className={LABEL}>Reason</label><textarea id="back-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. You are getting a new laptop" className={`${AREA} flex-1`} /></div>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <button type="submit" disabled={busy || !people.length} className={`${BTN.primary} h-10! w-full`}>{busy ? "Sending…" : "Send handover request"}</button>
      </form>
    </HomeCard>
  );
}

export default function ManageAssets({ manage, orgId, onDone }: { manage: Manage; orgId: string; onDone: (message: string) => void }) {
  const tickets = manage.tickets.filter(isOpenTicket).length, handed = manage.requests.filter((r) => r.status === "handed_over").length, exits = manage.exits.filter(isPendingExit).length;
  const [tab, setTab] = useState<"tickets" | "handover" | "exit">(tickets ? "tickets" : handed ? "handover" : exits ? "exit" : "tickets");
  const [all, setAll] = useState(false);
  const lists = {
    tickets: manage.tickets.filter((t) => all || isOpenTicket(t)), handover: manage.requests.filter((r) => all || isOpenRequest(r)), exit: manage.exits.filter((x) => all || isPendingExit(x)),
  };
  const empty = { tickets: "No tickets.", handover: "No handover requests.", exit: "No exit handovers." }[tab];
  return (
    <div className={`grid gap-x-[14px] gap-y-4 ${manage.can_request ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
      <HomeCard className="flex min-w-0 flex-col" bodyClassName="flex flex-1 flex-col" icon={<FaListCheck />} iconClassName="bg-hr-late-soft text-[15px]! text-hr-late-ink" title="Requests to handle" subtitle="Tickets and handovers"
        action={<button type="button" aria-pressed={all} onClick={() => setAll(!all)} className={`${BTN.plain} h-9! px-3!`}>{all ? "Open only" : "Show closed"}</button>}>
        <Tabs label="Kind of request" value={tab} onChange={setTab} options={[
          { id: "tickets", label: "Tickets", count: tickets, alert: tickets > 0 }, { id: "handover", label: "Handovers", count: manage.requests.filter(isOpenRequest).length, alert: handed > 0 },
          ...(manage.exits.length ? [{ id: "exit" as const, label: "Exits", count: exits, alert: exits > 0 }] : []),
        ]} />
        {lists[tab].length ? (
          <ul className={`mt-3 grid flex-1 gap-3 ${lists[tab].length > 1 ? "md:grid-cols-2" : ""}`}>
            {tab === "tickets" ? lists.tickets.map((t) => <TicketItem key={t.id} item={t} orgId={orgId} manage onDone={onDone} />)
              : tab === "handover" ? lists.handover.map((r) => <HandoverItem key={r.id} item={r} orgId={orgId} manage onDone={onDone} />)
                : lists.exit.map((x) => <ExitItem key={x.id} item={x} orgId={orgId} onDone={onDone} />)}
          </ul>
        ) : (
          <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-hr-field px-4 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-success-soft text-[20px] text-hr-success-ink" aria-hidden><FaClipboardCheck /></span>
            <p className="text-[13px] text-hr-muted">{empty}</p>
          </div>
        )}
      </HomeCard>
      {manage.can_request ? <AskBackForm manage={manage} orgId={orgId} onDone={onDone} /> : null}
    </div>
  );
}
