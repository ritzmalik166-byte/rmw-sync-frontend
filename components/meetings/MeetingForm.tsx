"use client";

import { useEffect, useState } from "react";
import { Dialog, PeopleField, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { type MeetingDetail, type MeetingInput, type MeetingPerson, meetingRequest, startOf } from "@/lib/meetings";

const two = (n: number) => String(n).padStart(2, "0");
const day = (d: Date) => d.toLocaleDateString("en-CA");
const time = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
const FIELD = "h-11 w-full rounded-xl border border-hr-field bg-white px-3.5 text-[16px] text-hr-ink outline-none transition placeholder:text-hr-muted focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 disabled:opacity-60 sm:text-[13px]";
const LABEL = "mb-1.5 block text-[12.5px] font-semibold text-hr-ink";
const LENGTHS = [15, 30, 45, 60, 90, 120, 180];

/** Schedule a meeting, or change one (`edit`). */
export default function MeetingForm({ orgId, edit, onClose, onSaved }: { orgId: string; edit?: MeetingDetail; onClose: () => void; onSaved: (m: MeetingDetail) => void }) {
  const [first] = useState(() => { const d = edit ? new Date(edit.starts_at) : new Date(Date.now() + 30 * 60_000); if (!edit) d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0); return d; });
  const [title, setTitle] = useState(edit?.title ?? "");
  const [agenda, setAgenda] = useState(edit?.agenda ?? "");
  const [date, setDate] = useState(day(first));
  const [clock, setClock] = useState(time(first));
  const [length, setLength] = useState(edit?.duration_min ?? 30);
  const [password, setPassword] = useState(edit?.password ?? "");
  const [members, setMembers] = useState<number[]>(edit?.members.filter((m) => m.user_id !== edit.owner_id).map((m) => m.user_id) ?? []);
  const [people, setPeople] = useState<MeetingPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = edit?.status === "live";

  useEffect(() => {
    let gone = false;
    meetingRequest<MeetingPerson[]>(orgId, "/people").then((p) => { if (!gone) setPeople(p); }, (e: Error) => { if (!gone) setError(e.message); });
    return () => { gone = true; };
  }, [orgId]);

  // somebody invited earlier who is not in the list of active people any more still has to be shown
  const extra = (edit?.members ?? []).filter((m) => m.user_id !== edit?.owner_id && people && !people.some((p) => p.user_id === m.user_id))
    .map((m) => ({ user_id: m.user_id, user_name: m.user_name, user_image: m.user_image, user_email: "", is_owner: false, role_name: null, designation: null, department_name: null }) as MeetingPerson);
  const all = [...(people ?? []), ...extra];

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const starts = new Date(`${date}T${clock}`);
    if (!title.trim()) return setError("Give the meeting a title.");
    if (Number.isNaN(starts.getTime())) return setError("Choose a date and time.");
    if (!members.length) return setError("Invite at least one person.");
    setBusy(true); setError(null);
    // an unchanged time is sent back exactly, so a meeting that is about to start can still be edited
    const same = edit && date === day(first) && clock === time(first);
    const body: MeetingInput = { title, agenda, starts_at: same ? new Date(startOf(edit)).toISOString() : starts.toISOString(), duration_min: length, password, member_ids: members };
    try { onSaved(await meetingRequest<MeetingDetail>(orgId, edit ? `/${edit.id}` : "", { method: edit ? "PATCH" : "POST", body })); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  };

  return (
    <Dialog title={edit ? "Change meeting" : "Schedule a meeting"} subtitle="Everyone invited gets the link and password by email and in their portal chat" onClose={() => { if (!busy) onClose(); }}
      footer={<><button type="button" className={plainBtn} disabled={busy} onClick={onClose}>Cancel</button><button type="submit" form="meeting-form" className={primaryBtn} disabled={busy || !people}>{busy ? "Saving…" : edit ? "Save changes" : "Schedule and invite"}</button></>}>
      <form id="meeting-form" onSubmit={save} className="space-y-4" noValidate>
        <label className="block"><span className={LABEL}>Title</span><input data-autofocus className={FIELD} value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} placeholder="Weekly review" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className={LABEL}>Date</span><input type="date" className={FIELD} value={date} min={day(new Date())} disabled={running} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="block"><span className={LABEL}>Time</span><input type="time" className={FIELD} value={clock} disabled={running} onChange={(e) => setClock(e.target.value)} /></label>
          <label className="block"><span className={LABEL}>Length</span><select className={FIELD} value={length} onChange={(e) => setLength(Number(e.target.value))}>{[...new Set([...LENGTHS, length])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n < 60 ? `${n} minutes` : `${n / 60} ${n === 60 ? "hour" : "hours"}`}</option>)}</select></label>
          <label className="block"><span className={LABEL}>Room password</span><input className={FIELD} value={password} maxLength={20} autoComplete="off" onChange={(e) => setPassword(e.target.value.replace(/\s/g, ""))} placeholder="Made for you" /></label>
        </div>
        {people ? <PeopleField label="Members" choices={all.map((person) => ({ person }))} value={members} onChange={(v) => { setMembers(v); setError(null); }} empty="No one invited yet" /> : <p className="text-[12.5px] text-hr-muted">{error ? "" : "Loading people…"}</p>}
        <label className="block"><span className={LABEL}>What is it about? <span className="font-normal text-hr-muted">Optional</span></span><textarea className={`${FIELD} h-20 resize-none py-2.5`} value={agenda} maxLength={1000} onChange={(e) => setAgenda(e.target.value)} /></label>
        {error ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{error}</p> : null}
      </form>
    </Dialog>
  );
}
