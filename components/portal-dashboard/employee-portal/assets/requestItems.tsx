"use client";

import { type ReactNode, useState } from "react";
import { FaArrowRight, FaHandHoldingHand, FaImage, FaPaperPlane, FaTriangleExclamation, FaUserPen } from "react-icons/fa6";
import { type AssetTicket, type HandoverRequest, isOpenRequest, isOpenTicket, problemLabel, sendAssets } from "@/lib/employeeAssets";
import { BTN } from "../leaves/leaveUi";
import { AREA, AssetPicture, assetType, Choice, ErrorNote, FIELD, HANDOVER_PILL, isLate, LABEL, StatePill, Steps, TICKET_PILL, when } from "./assetUi";

/** What Asset Management adds to a card: who can take an asset over, and what is in stock. */
export type StockItem = { id: number; asset_name: string; asset_type: string; serial_number: string | null };
type Props<T> = { item: T; orgId: string; manage?: boolean; onDone: (message: string) => void };

export function ItemShell({ type, url, name, line, pill, children }: { type: string | null; url: string | null; name: string; line: ReactNode; pill: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border border-hr-line bg-white p-3 sm:p-3.5">
      <div className="flex items-start gap-3">
        <AssetPicture type={type} url={url} name="" className="h-10 w-10 shrink-0 rounded-xl" iconClassName="text-[17px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1"><h3 className="min-w-0 break-words text-[13px] font-semibold leading-5">{name}</h3>{pill}</div>
          <p className="mt-0.5 text-[12px] leading-[18px] text-hr-muted">{line}</p>
        </div>
      </div>
      {children}
    </li>
  );
}

export const Note = ({ from, children }: { from: string; children: ReactNode }) => <p className="break-words rounded-xl bg-hr-fill px-3 py-2 text-[12px] leading-[19px]"><b className="font-semibold">{from}:</b> {children}</p>;

/** Runs one change, keeping the button busy and showing the server's message when it is refused. */
export function useSend(orgId: string, onDone: (message: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError(null);
    try {
      await work();
      onDone(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run, patch: (path: string, body: object, message: string) => run(() => sendAssets(orgId, "PATCH", path, body), message) };
}

const ROW = "flex flex-wrap justify-end gap-2 *:flex-auto sm:*:flex-none";

/** `manage`: the asset team; `receiver`: the colleague taking the item over; neither: the person who hands it over. */
export function HandoverItem({ item: r, orgId, manage = false, receiver = false, people, onDone }: Props<HandoverRequest> & { receiver?: boolean; people?: { id: number; name: string }[] }) {
  const [mode, setMode] = useState<"" | "receive" | "cancel" | "assign">("");
  const [to, setTo] = useState(String(r.receiver_id ?? ""));
  const [purpose, setPurpose] = useState(r.purpose);
  const [note, setNote] = useState("");
  const [condition, setCondition] = useState("good");
  const { busy, error, patch } = useSend(orgId, onDone);
  const late = r.status === "pending" && isLate(r.due_at);
  const path = `requests/${r.id}`;
  const confirms = manage || receiver, transfer = r.purpose === "transfer";
  return (
    <ItemShell type={r.asset_type} url={r.asset_image_url} name={r.asset_name} pill={<StatePill pill={HANDOVER_PILL[r.status]} />}
      line={confirms ? <>With <b className="font-semibold text-hr-ink">{r.employee_name}</b> · asked by {r.requested_by_name}</> : <>Asked by <b className="font-semibold text-hr-ink">{r.requested_by_name}</b> on {when(r.created_at)}</>}>
      <p className="break-words text-[12.5px] leading-5">{r.reason}</p>
      {r.receiver_name ? <p className="flex items-center gap-x-2 rounded-xl bg-hr-half-soft px-3 py-2 text-[12px] leading-[18px] text-hr-primary"><FaArrowRight className="shrink-0" aria-hidden /><span>{receiver ? <b className="font-semibold">You</b> : <b className="font-semibold">{r.receiver_name}</b>} {receiver ? (transfer ? "take it over and keep it" : "collect it for the company") : transfer ? "takes it over and keeps it" : "collects it for the company"}</span></p> : null}
      {isOpenRequest(r) ? <p className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold leading-[18px] ${late ? "bg-hr-absent-soft text-hr-absent-ink" : "bg-hr-late-soft text-hr-late-ink"}`}>{late ? <FaTriangleExclamation className="shrink-0" aria-hidden /> : <FaHandHoldingHand className="shrink-0" aria-hidden />}{late ? "Was due" : "Hand over by"} {when(r.due_at)}</p> : null}
      {r.status !== "cancelled" ? <Steps labels={["Asked", "Handed over", transfer ? "Taken over" : "Received"]} done={{ pending: 1, handed_over: 2, completed: 3 }[r.status]} /> : null}
      {r.employee_note ? <Note from={confirms ? r.employee_name : "You"}>{r.employee_note}</Note> : null}
      {r.closing_note ? <Note from="Closing note">{r.closing_note}</Note> : null}
      {r.status === "completed" && r.closed_at ? <p className="text-[11.5px] text-hr-muted">{r.received_condition ? `Received ${r.received_condition === "good" ? "in good condition" : r.received_condition}` : "Closed"} on {when(r.closed_at)}</p> : null}
      {!confirms && r.status === "handed_over" ? <p className="text-[12px] leading-[18px] text-hr-muted">Waiting for {r.receiver_name ?? r.requested_by_name} to confirm.</p> : null}
      {!confirms && r.status === "pending" ? (
        <div className="mt-auto space-y-2.5">
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} aria-label="Handover note" placeholder="Note, e.g. given with charger (optional)" className={FIELD} />
          <button type="button" disabled={busy} onClick={() => void patch(path, { action: "hand_over", note }, `You marked ${r.asset_name} as handed over.`)} className={`${BTN.primary} w-full`}><FaHandHoldingHand aria-hidden />{busy ? "Saving…" : "I have handed it over"}</button>
        </div>
      ) : null}
      {confirms && isOpenRequest(r) ? (
        <div className="mt-auto space-y-2.5">
          {mode ? (
            <>
              {mode === "receive" ? (
                <div role="group" aria-label="Condition" className="grid grid-cols-3 gap-1 rounded-xl bg-hr-fill p-1">
                  {[["good", "Good"], ["damaged", "Damaged"], ["missing", "Missing"]].map(([id, l]) => <button key={id} type="button" aria-pressed={condition === id} onClick={() => setCondition(id)} className={`h-9 rounded-lg text-[12px] font-semibold transition ${condition === id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>{l}</button>)}
                </div>
              ) : null}
              {mode === "receive" && transfer && condition !== "good" ? <p className="text-[11.5px] leading-[18px] text-hr-late-ink">It will be recorded as {condition} and will not be given to {receiver ? "you" : r.receiver_name}.</p> : null}
              {mode === "assign" ? (
                <>
                  <label className="block"><span className={LABEL}>Who takes it over?</span>
                    <select value={to} onChange={(e) => { setTo(e.target.value); if (!e.target.value) setPurpose("return"); }} className={FIELD}>
                      <option value="">Asset team</option>
                      {people?.filter((p) => p.id !== r.employee_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select></label>
                  {to ? <Choice label="What they do with it" value={purpose} onChange={setPurpose} options={[{ id: "transfer", label: "Keeps it" }, { id: "return", label: "Collects it" }]} /> : null}
                </>
              ) : <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Note for the employee (optional)" className={FIELD} />}
              <div className={ROW}>
                <button type="button" disabled={busy} onClick={() => setMode("")} className={BTN.plain}>Back</button>
                {mode === "assign" ? <button type="button" disabled={busy} onClick={() => void patch(path, { action: "assign", receiver_id: to || null, purpose: to ? purpose : "return" }, `The handover of ${r.asset_name} was given to ${people?.find((p) => String(p.id) === to)?.name ?? "the asset team"}.`)} className={BTN.primary}>{busy ? "Saving…" : "Save"}</button>
                  : mode === "receive" ? <button type="button" disabled={busy} onClick={() => void patch(path, { action: "receive", condition, note }, condition === "good" && transfer ? `${r.asset_name} is now with ${receiver ? "you" : r.receiver_name}.` : `${r.asset_name} is recorded as ${condition === "good" ? "received" : condition}.`)} className={BTN.primary}>{busy ? "Saving…" : "Confirm"}</button>
                  : <button type="button" disabled={busy} onClick={() => void patch(path, { action: "cancel", note }, "The handover request was cancelled.")} className={BTN.danger}>{busy ? "Saving…" : "Cancel request"}</button>}
              </div>
            </>
          ) : (
            <div className={ROW}>
              {manage ? <button type="button" onClick={() => setMode("cancel")} className={BTN.plain}>Cancel request</button> : null}
              {manage && people ? <button type="button" onClick={() => setMode("assign")} className={BTN.plain}><FaUserPen aria-hidden /> Change receiver</button> : null}
              <button type="button" onClick={() => setMode("receive")} className={BTN.primary}>{receiver ? "I have received it" : "Record as received"}</button>
            </div>
          )}
        </div>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </ItemShell>
  );
}

const NEED = { repair: "Repair", replacement: "Replacement", new_asset: "New item", question: "Question" };
/** What a ticket is about when it is not about an asset someone has. */
export const ticketTitle = (t: AssetTicket) => t.asset_name ?? (t.need === "new_asset" ? `Needs: ${assetType(t.wanted_type).label}` : "Question");

/** The replies on a ticket, with a box to write one while it is open. */
function Conversation({ ticket: t, mine, busy, onSend }: { ticket: AssetTicket; mine: (authorId: number) => boolean; busy: boolean; onSend: (message: string) => void }) {
  const [message, setMessage] = useState("");
  const open = isOpenTicket(t);
  if (!t.messages.length && !open) return null;
  return (
    <div className="space-y-2">
      {t.messages.length ? (
        <ul className="max-h-[220px] space-y-1.5 overflow-y-auto pr-1 [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin]" aria-label="Messages">
          {t.messages.map((m) => (
            <li key={m.id} className={`w-fit max-w-[88%] rounded-xl px-3 py-2 text-[12px] leading-[18px] ${mine(m.author_id) ? "ml-auto rounded-br-md bg-hr-half-soft" : "rounded-bl-md bg-hr-fill"}`}>
              <p className="whitespace-pre-wrap break-words">{m.message}</p><p className="mt-0.5 text-[11px] leading-4 text-hr-muted">{m.author_name} · {when(m.created_at)}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {open ? (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (message.trim()) onSend(message.trim()); }}>
          <input value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} aria-label="Reply" placeholder="Write a reply…" className={`${FIELD} h-9!`} />
          <button type="submit" disabled={busy || !message.trim()} aria-label="Send reply" className={`${BTN.plain} w-10 shrink-0 px-0! text-hr-primary`}><FaPaperPlane aria-hidden /></button>
        </form>
      ) : null}
    </div>
  );
}

export function TicketItem({ item: t, orgId, manage = false, stock = [], onDone }: Props<AssetTicket> & { stock?: StockItem[] }) {
  const [stockId, setStockId] = useState("");
  const [mode, setMode] = useState<"" | "start" | "resolve" | "reject">("");
  const [note, setNote] = useState("");
  const [newName, setNewName] = useState("");
  const [serial, setSerial] = useState("");
  const { busy, error, setError, patch } = useSend(orgId, onDone);
  const replace = t.need === "replacement", question = t.need === "question", gives = replace || t.need === "new_asset";
  const type = t.asset_type ?? t.wanted_type;
  const fromStock = stock.find((s) => String(s.id) === stockId);
  const choices = [...stock].sort((a, b) => Number(b.asset_type === type) - Number(a.asset_type === type));
  const path = `tickets/${t.id}`;
  const pick = (m: typeof mode) => { setMode(m); setError(null); };
  function confirm() {
    if (mode === "reject" && !note.trim()) return setError("Write a short reason.");
    if (mode === "resolve" && question && !note.trim()) return setError("Write the answer.");
    if (mode === "resolve" && gives && !fromStock && !newName.trim()) return setError(stock.length ? "Choose an item from stock, or write the name of a new one." : "Write the name of the new asset.");
    void patch(path, { action: mode, note, ...(gives ? fromStock ? { company_asset_id: fromStock.id } : { new_asset_name: newName, new_serial_number: serial } : {}) },
      mode === "reject" ? "The request was declined." : mode === "start" ? "The request was accepted." : question ? "Your answer was sent." : gives ? `${fromStock?.asset_name ?? newName.trim()} was assigned to ${t.employee_name}.` : "The request was marked as solved.");
  }
  return (
    <ItemShell type={type} url={t.asset_image_url} name={ticketTitle(t)} pill={<StatePill pill={TICKET_PILL[t.status]} />}
      line={manage ? <><b className="font-semibold text-hr-ink">{t.employee_name}</b> · {when(t.created_at)}</> : <>Sent to <b className="font-semibold text-hr-ink">{t.reviewer_name}</b> on {when(t.created_at)}</>}>
      <div className="flex flex-wrap gap-1.5 text-[11.5px] font-semibold leading-6">
        <span className="rounded-lg bg-hr-half-soft px-2 text-hr-primary">{NEED[t.need]}</span>{t.need === "repair" || replace ? <span className="rounded-lg bg-hr-fill px-2 text-hr-muted">{problemLabel(t.problem)}</span> : null}
        {t.urgent ? <span className="rounded-lg bg-hr-absent-soft px-2 text-hr-absent-ink">Urgent</span> : null}
        {t.photo_url ? <a href={t.photo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-hr-fill px-2 text-hr-primary hover:underline"><FaImage aria-hidden /> Photo</a> : null}
      </div>
      <p className="break-words text-[12.5px] leading-5">{t.description}</p>
      {t.status !== "cancelled" ? <Steps labels={t.status === "rejected" ? ["Sent", "Declined"] : ["Sent", "Accepted", replace ? "Replaced" : question ? "Answered" : gives ? "Given" : "Solved"]} failed={t.status === "rejected"} done={{ open: 1, in_progress: 2, resolved: 3, rejected: 2 }[t.status]} /> : null}
      <Conversation key={t.messages.length} ticket={t} busy={busy} mine={(id) => (id === t.employee_id) !== manage} onSend={(message) => void patch(path, { action: "reply", note: message }, "Your reply was sent.")} />
      {t.response_note ? <Note from={t.responded_by_name ?? "Note"}>{t.response_note}</Note> : null}
      {t.new_asset_name ? <p className="text-[12px] leading-[18px]">New asset: <b className="font-semibold">{t.new_asset_name}</b></p> : null}
      {manage && isOpenTicket(t) ? (
        <div className="mt-auto space-y-2.5">
          {mode ? (
            <>
              {mode === "resolve" && gives && stock.length ? (
                <label className="block"><span className={LABEL}>Give from stock</span>
                  <select value={stockId} onChange={(e) => setStockId(e.target.value)} className={FIELD}><option value="">Not in stock, add a new one</option>{choices.map((s) => <option key={s.id} value={s.id}>{assetType(s.asset_type).label}: {s.asset_name}{s.serial_number ? ` (${s.serial_number})` : ""}</option>)}</select></label>
              ) : null}
              {mode === "resolve" && gives && !fromStock ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label><span className={LABEL}>New asset name</span><input value={newName} maxLength={250} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Logitech M331" className={FIELD} /></label>
                  <label><span className={LABEL}>Serial number</span><input value={serial} maxLength={120} onChange={(e) => setSerial(e.target.value)} placeholder="Optional" className={FIELD} /></label>
                </div>
              ) : null}
              <textarea rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} aria-label="Note for the employee" placeholder={mode === "reject" ? "Reason, shown to the employee" : mode === "resolve" && question ? "Your answer" : "Note for the employee (optional)"} className={AREA} />
              <div className={ROW}><button type="button" disabled={busy} onClick={() => pick("")} className={BTN.plain}>Back</button><button type="button" disabled={busy} onClick={confirm} className={mode === "reject" ? BTN.danger : BTN.primary}>{busy ? "Saving…" : mode === "reject" ? "Decline request" : mode === "start" ? "Accept request" : replace ? "Give replacement" : question ? "Send answer and close" : gives ? "Assign it" : "Mark as solved"}</button></div>
            </>
          ) : (
            <div className={ROW}>
              <button type="button" onClick={() => pick("reject")} className={`${BTN.plain} text-hr-absent-ink`}>Decline</button>
              {t.status === "open" && !question ? <button type="button" onClick={() => pick("start")} className={BTN.plain}>Accept</button> : null}
              <button type="button" onClick={() => pick("resolve")} className={BTN.primary}>{replace ? "Replace" : question ? "Answer" : gives ? "Give it" : "Solved"}</button>
            </div>
          )}
        </div>
      ) : null}
      {!manage && isOpenTicket(t) ? <button type="button" disabled={busy} onClick={() => void patch(path, { action: "cancel" }, "Your request was cancelled.")} className={`${BTN.plain} mt-auto self-end`}>{busy ? "Cancelling…" : "Cancel request"}</button> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </ItemShell>
  );
}
