"use client";

import { useState } from "react";
import { FaCheck, FaCircleQuestion, FaLaptopMedical, FaRotate, FaScrewdriverWrench } from "react-icons/fa6";
import { type AssetReviewer, type AssetRow, PROBLEMS, sendAssets, type TicketNeed } from "@/lib/employeeAssets";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { HomeCard } from "../homeUi";
import { BTN, ROLE_LABEL } from "../leaves/leaveUi";
import { AREA, ASSET_TYPES, AssetPicture, assetType, ErrorNote, FIELD, LABEL, PhotoInput } from "./assetUi";

const CHOICE = (on: boolean) => `border transition ${on ? "border-hr-primary bg-hr-half-soft ring-1 ring-hr-primary" : "border-hr-field bg-white hover:border-hr-primary/60"}`;

/** On-page form for a repair, a replacement, something new or a question. Remount (via `key`) to clear it. */
export default function TicketForm({ orgId, assets, blocked, reviewers, picked, onPick, onClear, onSaved }: {
  orgId: string; assets: AssetRow[]; blocked: Map<number, string>; reviewers: AssetReviewer[]; picked: number | null; onPick: (id: number) => void; onClear: () => void; onSaved: (message: string) => void;
}) {
  const free = assets.filter((a) => !blocked.has(a.id));
  const [need, setNeed] = useState<TicketNeed>(free.length ? "repair" : "new_asset");
  const [wanted, setWanted] = useState("");
  const broken = need === "repair" || need === "replacement";
  const [problem, setProblem] = useState("");
  const [description, setDescription] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [reviewer, setReviewer] = useState<number | null>(reviewers[0]?.reviewer_id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const assetId = picked != null && free.some((a) => a.id === picked) ? picked : free.length === 1 ? free[0].id : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (broken && !assetId) return setError("Choose the asset you have a problem with.");
    if (need === "new_asset" && !wanted) return setError("Choose what you need.");
    if (broken && !problem) return setError("Choose what is wrong.");
    if (!description.trim()) return setError(broken ? "Describe the problem in a few words." : need === "question" ? "Write your question." : "Write why you need it.");
    if (!reviewer) return setError("Choose who should get this request.");
    const body = new FormData();
    for (const [k, v] of Object.entries({ need, ...(broken ? { asset_id: assetId, problem } : {}), ...(need === "new_asset" ? { wanted_type: wanted } : {}), description: description.trim(), urgent: urgent ? 1 : 0, reviewer_id: reviewer })) body.append(k, String(v));
    if (photo) body.append("photo", photo);
    setError(null);
    setSaving(true);
    try {
      await sendAssets(orgId, "POST", "tickets", body);
      onSaved(`Your ${need === "question" ? "question" : need === "new_asset" ? "request" : `${need} request`} was sent to ${reviewers.find((r) => r.reviewer_id === reviewer)?.reviewer_name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the request");
      setSaving(false);
    }
  }

  return (
    <HomeCard className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col" icon={<FaScrewdriverWrench />} iconClassName="bg-hr-late-soft text-[15px]! text-hr-late-ink"
      title="Ask for help" subtitle="A repair, a replacement, something new, or a question">
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
        <fieldset>
          <legend className={LABEL}>What do you need?</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {([["repair", "Repair", "Fix this one", <FaScrewdriverWrench key="r" />], ["replacement", "Replacement", "Swap this one", <FaRotate key="n" />], ["new_asset", "Something new", "I don't have one", <FaLaptopMedical key="a" />], ["question", "Question", "Ask anything", <FaCircleQuestion key="q" />]] as const).map(([id, label, hint, icon]) => (
              <button key={id} type="button" aria-pressed={need === id} disabled={!free.length && (id === "repair" || id === "replacement")} onClick={() => { setNeed(id); setError(null); }} className={`rounded-xl px-3 py-2.5 text-left disabled:opacity-50 ${CHOICE(need === id)}`}>
                <span className="flex items-center gap-2 text-[13px] font-semibold leading-5"><span className="text-[12px] text-hr-primary" aria-hidden>{icon}</span>{label}</span>
                <span className="block text-[11.5px] leading-[18px] text-hr-muted">{hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {broken ? <fieldset>
          <legend className={LABEL}>Which asset?</legend>
          <div className="flex flex-wrap gap-2">
            {assets.map((a) => {
              const why = blocked.get(a.id), on = a.id === assetId;
              return (
                <button key={a.id} type="button" aria-pressed={on} disabled={Boolean(why)} onClick={() => onPick(a.id)} className={`flex min-w-0 flex-[1_1_210px] items-center gap-2.5 rounded-xl p-2 text-left disabled:opacity-55 ${CHOICE(on)}`}>
                  <AssetPicture type={a.asset_type} url={a.asset_image_url} name="" className="h-9 w-9 shrink-0 rounded-lg" iconClassName="text-[15px]" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-semibold leading-5">{a.asset_name}</span><span className="block truncate text-[11.5px] leading-[18px] text-hr-muted">{why ?? assetType(a.asset_type).label}</span></span>
                  {on ? <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-hr-primary text-[11px] text-white" aria-hidden><FaCheck /></span> : null}
                </button>
              );
            })}
          </div>
        </fieldset> : null}

        <div className="grid flex-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            {broken ? <fieldset>
              <legend className={LABEL}>What is wrong?</legend>
              <div className="flex flex-wrap gap-2">
                {PROBLEMS.map((p) => <button key={p.id} type="button" aria-pressed={problem === p.id} onClick={() => setProblem(p.id)} className={`h-9 flex-auto rounded-xl px-3 text-[12px] font-semibold ${CHOICE(problem === p.id)}`}>{p.label}</button>)}
              </div>
            </fieldset> : null}
            {need === "new_asset" ? <label><span className={LABEL}>What would you like?</span><select value={wanted} onChange={(e) => setWanted(e.target.value)} className={FIELD}><option value="">Choose</option>{ASSET_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label> : null}
            <label className={`mt-auto flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${urgent ? "border-hr-late/25 bg-hr-late-soft" : "border-hr-field bg-white"}`}>
              <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="h-[18px] w-[18px] shrink-0 accent-hr-late" />
              <span className="text-[12.5px] leading-5"><b className="font-semibold">Urgent</b><span className="block text-[11.5px] leading-[18px] text-hr-muted">I cannot work until this is done</span></span>
            </label>
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-1 flex-col">
              <label htmlFor="asset-problem" className={LABEL}>{broken ? "Describe the problem" : need === "question" ? "Your question" : "Why do you need it?"}</label>
              <textarea id="asset-problem" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={broken ? "e.g. The left click stopped working yesterday" : need === "question" ? "e.g. Can I take my laptop home?" : "e.g. I need a second screen for design work"} className={`${AREA} min-h-[96px]! flex-1`} />
            </div>
            <PhotoInput photo={photo} onPick={setPhoto} onProblem={setError} />
          </div>
        </div>

        <fieldset>
          <legend className={LABEL}>Send to</legend>
          {reviewers.length ? (
            <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
              {reviewers.map((r) => (
                <label key={r.reviewer_id} className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${CHOICE(reviewer === r.reviewer_id)}`}>
                  <input type="radio" name="asset-reviewer" checked={reviewer === r.reviewer_id} onChange={() => setReviewer(r.reviewer_id)} className="h-[18px] w-[18px] shrink-0 accent-hr-primary" />
                  <UserAvatar name={r.reviewer_name} image={r.reviewer_image} className="h-8 w-8 rounded-full text-[13.5px]" />
                  <span className="min-w-0"><span className="block truncate text-[12.5px] font-semibold leading-5">{r.reviewer_name}</span><span className="block text-[11.5px] leading-[18px] text-hr-muted">{ROLE_LABEL[r.role] ?? r.role}</span></span>
                </label>
              ))}
            </div>
          ) : <p className="rounded-xl bg-hr-late-soft px-3 py-2.5 text-[12px] text-hr-late-ink">No manager or HR person found. Please contact HR.</p>}
        </fieldset>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="flex justify-end gap-2 border-t border-hr-line pt-3.5 max-sm:*:h-10 max-sm:*:flex-1">
          <button type="button" disabled={saving} onClick={onClear} className={BTN.plain}>Clear</button>
          <button type="submit" disabled={saving || (broken && !free.length) || !reviewers.length} className={BTN.primary}>{saving ? "Sending…" : "Send request"}</button>
        </div>
      </form>
    </HomeCard>
  );
}
