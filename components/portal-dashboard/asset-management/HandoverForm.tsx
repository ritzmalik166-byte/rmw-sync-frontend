"use client";

import { useState, type FormEvent } from "react";
import { FaHandHoldingHand, FaPaperPlane } from "react-icons/fa6";
import { isOpenRequest, sendAssets, type HandoverRequest } from "@/lib/employeeAssets";
import type { AssetPerson, CompanyAsset } from "@/lib/assetManagement";
import { AREA, AssetPicture, assetType, Choice, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { useSend } from "@/components/portal-dashboard/employee-portal/assets/requestItems";
import { Actions, Field } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { FormPanel } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { PeoplePicker } from "./parts";

/** Ask someone for some or all of their assets, back to the company or on to a colleague. */
export default function HandoverForm({ orgId, items, requests, people, itemId = null, onClose, onDone }: {
  orgId: string; items: CompanyAsset[]; requests: HandoverRequest[]; people: AssetPerson[]; itemId?: number | null; onClose: () => void; onDone: (message: string) => void;
}) {
  const leaving = new Set(requests.filter(isOpenRequest).map((r) => r.asset_id));
  const held = items.filter((i) => i.assignment_id !== null && !leaving.has(i.assignment_id));
  const start = held.find((i) => i.id === itemId);
  const [from, setFrom] = useState(String(start?.holder_id ?? ""));
  /** Everything the person has is ticked until something is unticked. */
  const [picked, setPicked] = useState<number[] | null>(start ? [start.assignment_id!] : null);
  const [next, setNext] = useState<"transfer" | "return">("transfer");
  const [to, setTo] = useState<number[]>([]);
  const [due, setDue] = useState("");
  const [reason, setReason] = useState("");
  const { busy, error, setError, run } = useSend(orgId, onDone);

  const holders = [...new Map(held.map((i) => [i.holder_id!, i.holder_name ?? "Employee"]))].sort((a, b) => a[1].localeCompare(b[1]));
  const theirs = held.filter((i) => String(i.holder_id) === from);
  const chosen = theirs.filter((i) => !picked || picked.includes(i.assignment_id!));
  const receiver = people.find((p) => p.id === to[0] && String(p.id) !== from);
  const holder = theirs[0]?.holder_name ?? "";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!from) return setError("Choose who hands over.");
    if (!chosen.length) return setError("Choose at least one asset.");
    if (next === "transfer" && !receiver) return setError("Choose who takes it over.");
    if (!due) return setError("Choose the date and time to hand over by.");
    if (new Date(due) < new Date()) return setError("The hand over time must be in the future.");
    if (!reason.trim()) return setError("Write the reason.");
    void run(() => sendAssets(orgId, "POST", "/asset-management/handovers", { asset_ids: chosen.map((i) => i.assignment_id), receiver_id: receiver?.id ?? null, purpose: next, due_at: due, reason: reason.trim() }),
      `${holder} was asked to hand over ${chosen.length === 1 ? chosen[0].asset_name : `${chosen.length} assets`}${receiver ? ` to ${receiver.name}` : ""}.`);
  }

  return (
    <FormPanel icon={<FaHandHoldingHand />} title="Start a handover" subtitle="Both people are told in their bell" busy={busy} onClose={onClose}>
      {!holders.length ? <p className="rounded-xl border border-dashed border-[#ddd3e2] py-8 text-center text-[13.5px] text-[#4a4d78]">Nobody has an asset that can be handed over.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Who hands over?" required className="sm:max-w-[420px]">
            <select className={FIELD} value={from} disabled={busy} onChange={(e) => { setFrom(e.target.value); setPicked(null); setError(null); }}>
              <option value="">Choose an employee</option>
              {holders.map(([id, name]) => <option key={id} value={id}>{name} ({held.filter((i) => i.holder_id === id).length})</option>)}
            </select>
          </Field>
          {theirs.length ? (
            <fieldset className="min-w-0">
              <legend className={LABEL}>Which assets?</legend>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {theirs.map((i) => {
                  const on = chosen.includes(i);
                  return (
                    <li key={i.id} className="min-w-0">
                      <label className={`flex h-full cursor-pointer items-center gap-2.5 rounded-xl border py-2 pl-3 pr-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-[#6b42e0]/40 ${on ? "border-[#6b42e0] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/70 hover:border-[#5a34cb]/50"}`}>
                        <input type="checkbox" checked={on} disabled={busy} onChange={() => { setError(null); setPicked((on ? chosen.filter((c) => c !== i) : [...chosen, i]).map((c) => c.assignment_id!)); }} className="h-[18px] w-[18px] shrink-0 accent-[#5a34cb] outline-none" />
                        <AssetPicture type={i.asset_type} url={i.asset_image_url} name="" className="h-10 w-10 shrink-0 rounded-lg" iconClassName="text-[17px]" />
                        <span className="min-w-0"><span className="block truncate text-[13.5px] font-semibold leading-5">{i.asset_name}</span><span className="block truncate text-[12px] leading-4 text-[#4a4d78]">{[assetType(i.asset_type).label, i.serial_number].filter(Boolean).join(" · ")}</span></span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ) : null}
          <div className="sm:max-w-[420px]"><span className={LABEL}>Where does it go?</span><Choice label="Where does it go" value={next} disabled={busy} onChange={(v) => { setNext(v); setTo([]); setError(null); }} options={[{ id: "transfer", label: "To another employee" }, { id: "return", label: "Back to stock" }]} /></div>
          <fieldset className="min-w-0">
            <legend className={LABEL}>{next === "transfer" ? "Who takes it over and keeps it?" : <>Who collects it? <span className="font-normal text-[#4a4d78]">Leave empty for the asset team</span></>}</legend>
            <PeoplePicker people={people.filter((p) => String(p.id) !== from)} value={receiver ? [receiver.id] : []} onChange={(ids) => { setError(null); setTo(ids); }} many={false} disabled={busy} />
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-[260px_minmax(0,1fr)]">
            <Field label="Hand over by" required><input type="datetime-local" className={FIELD} value={due} disabled={busy} onChange={(e) => { setError(null); setDue(e.target.value); }} /></Field>
            <Field label="Reason" required><textarea rows={2} maxLength={500} className={AREA} value={reason} disabled={busy} onChange={(e) => { setError(null); setReason(e.target.value); }} placeholder="e.g. Leaving the company on Friday" /></Field>
          </div>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          <Actions busy={busy} onClose={onClose} label="Send request" icon={<FaPaperPlane aria-hidden />} />
        </form>
      )}
    </FormPanel>
  );
}
