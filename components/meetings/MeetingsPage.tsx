"use client";

import { useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { FaBan, FaCheck, FaCopy, FaLink, FaPen, FaPlus, FaUsers, FaVideo } from "react-icons/fa6";
import { Dialog, dangerBtn, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { canEnter, codeFrom, endOf, type EmailState, fmtWhen, isOpen, type Meeting, type MeetingDetail, meetingPath, meetingRequest, meetingUrl, startOf, useMeetings, useNow } from "@/lib/meetings";
import MeetingCounter from "./MeetingCounter";
import MeetingForm from "./MeetingForm";

const EMAIL: Record<EmailState, { text: string; cls: string }> = {
  sent: { text: "Email sent", cls: "text-hr-success-ink" }, waiting: { text: "Sending email…", cls: "text-hr-muted" }, no_address: { text: "No real email address, portal chat only", cls: "text-hr-late-ink" },
  off: { text: "Email is not set up, portal chat only", cls: "text-hr-late-ink" }, failed: { text: "Email failed, portal chat only", cls: "text-hr-absent-ink" },
};
const STATUS: Record<Meeting["status"], { text: string; cls: string }> = {
  live: { text: "Running", cls: "bg-hr-success-soft text-hr-success-ink" }, scheduled: { text: "Scheduled", cls: "bg-hr-half-soft text-hr-primary" }, ended: { text: "Ended", cls: "bg-hr-fill text-hr-muted" }, cancelled: { text: "Cancelled", cls: "bg-hr-absent-soft text-hr-absent-ink" },
};

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className={`${plainBtn} h-9!`} onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }); }}>{done ? <FaCheck aria-hidden /> : <FaCopy aria-hidden />} {done ? "Copied" : label}</button>;
}

/** Everybody joins here. On the management dashboard people also schedule here. */
export default function MeetingsPage() {
  const orgId = String(useParams()?.org_id ?? "");
  const management = (usePathname() ?? "").startsWith("/dashboard/");
  const { data, error, drift, reload } = useMeetings(orgId);
  const now = useNow(drift);
  const [form, setForm] = useState<MeetingDetail | "new" | null>(null);
  const [detail, setDetail] = useState<MeetingDetail | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (!data) return error ? <p role="alert" className="hrms-card p-6 text-[13px] text-hr-absent-ink">{error} <button type="button" className="font-semibold underline" onClick={() => void reload()}>Try again</button></p> : <HomeSkeleton />;
  const over = (m: Meeting) => !isOpen(m) || (m.status !== "live" && endOf(m) < now);
  const coming = data.meetings.filter((m) => !over(m)), past = data.meetings.filter(over).reverse();
  const mayCreate = management && data.can_create;
  const openDetail = async (m: Meeting) => { setProblem(null); try { setDetail(await meetingRequest<MeetingDetail>(orgId, `/${m.id}`)); } catch (e) { setProblem((e as Error).message); } };
  const row = (m: Meeting) => <MeetingRow key={m.id} m={m} orgId={orgId} now={now} early={data.early_min} past={over(m)} onOpen={m.is_owner && management ? () => void openDetail(m) : undefined} />;

  return (
    <div className="space-y-4 text-hr-ink">
      <MeetingCounter orgId={orgId} />
      {problem ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-4 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{problem}</p> : null}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="hrms-card p-4 sm:p-5 max-xl:order-2">
          <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold">Coming up</h2>
            {mayCreate ? <button type="button" className={primaryBtn} onClick={() => setForm("new")}><FaPlus aria-hidden /> Schedule meeting</button> : null}
          </header>
          {coming.length ? <ul className="space-y-2">{coming.map(row)}</ul> : <p className="rounded-xl border border-dashed border-hr-field px-4 py-8 text-center text-[13px] text-hr-muted">{mayCreate ? "No meetings planned. Schedule one and invite people." : "No meetings planned. You will see it here when someone invites you."}</p>}
          {past.length ? <><h3 className="mb-2 mt-6 text-[13.5px] font-semibold">Last 30 days</h3><ul className="space-y-2">{past.map(row)}</ul></> : null}
        </section>
        <JoinBox orgId={orgId} />
      </div>
      {form ? <MeetingForm orgId={orgId} edit={form === "new" ? undefined : form} onClose={() => setForm(null)} onSaved={(m) => { setForm(null); setDetail(m); void reload(); }} /> : null}
      {detail ? <Details key={detail.id} m={detail} orgId={orgId} onClose={() => setDetail(null)} onEdit={() => { setForm(detail); setDetail(null); }} onGone={() => { setDetail(null); void reload(); }} /> : null}
    </div>
  );
}

function MeetingRow({ m, orgId, now, early, past, onOpen }: { m: Meeting; orgId: string; now: number; early: number; past: boolean; onOpen?: () => void }) {
  const router = useRouter();
  const open = canEnter(m, now, early), s = STATUS[past && m.status === "scheduled" ? "ended" : m.status];
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl border border-hr-line bg-white px-3.5 py-3">
      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-hr-half-soft text-hr-primary"><span className="text-[11px] font-semibold leading-3">{new Date(m.starts_at).toLocaleDateString("en-IN", { month: "short" })}</span><span className="text-[16px] font-semibold leading-5">{new Date(m.starts_at).getDate()}</span></span>
      <div className="min-w-0 flex-1 basis-[190px]">
        <p className="flex items-center gap-2"><span className="truncate text-[13.5px] font-semibold leading-5">{m.title}</span><span className={`shrink-0 rounded-md px-1.5 text-[11px] font-semibold leading-5 ${s.cls}`}>{s.text}</span></p>
        <p className="flex flex-wrap gap-x-3 text-[12px] leading-[18px] text-hr-muted"><span>{fmtWhen(m.starts_at)}, {m.duration_min} min</span><span>Host: {m.is_owner ? "you" : m.owner_name}</span><span className="inline-flex items-center gap-1.5"><FaUsers aria-hidden /> {m.member_count}</span></p>
      </div>
      <div className="flex gap-2">
        {onOpen ? <button type="button" className={`${plainBtn} h-9!`} onClick={onOpen}>Details</button> : null}
        {past ? null : <button type="button" className={`${primaryBtn} h-9!`} disabled={!open} title={open ? undefined : `You can join from ${early} minutes before the start`} onClick={() => router.push(meetingPath(orgId, m.code))}><FaVideo aria-hidden /> Join</button>}
      </div>
    </li>
  );
}

function JoinBox({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const field = "h-11 w-full rounded-xl border border-hr-field bg-white px-3.5 text-[16px] outline-none placeholder:text-hr-muted focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/20 sm:text-[13px]";
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeFrom(link);
    if (!code) return setError("Paste the whole meeting link from the invitation.");
    if (!password.trim()) return setError("Enter the room password.");
    // handed over in memory of this tab, never in the address
    sessionStorage.setItem(`meeting-password:${code}`, password.trim());
    router.push(meetingPath(orgId, code));
  };
  return (
    <form onSubmit={go} className="hrms-card space-y-3 p-4 sm:p-5 max-xl:order-1" noValidate>
      <h2 className="flex items-center gap-2.5 text-[16px] font-semibold"><FaLink className="text-[14px] text-hr-primary" aria-hidden /> Join with a link</h2>
      <p className="text-[12.5px] leading-5 text-hr-muted">Both are in the email and in Meetings in your portal chat.</p>
      <input className={field} value={link} onChange={(e) => { setLink(e.target.value); setError(null); }} aria-label="Meeting link" placeholder="Meeting link" />
      <input className={field} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} aria-label="Room password" placeholder="Room password" autoComplete="off" />
      {error ? <p role="alert" className="text-[12.5px] font-medium text-hr-absent-ink">{error}</p> : null}
      <button type="submit" className={`${primaryBtn} w-full`}><FaVideo aria-hidden /> Join meeting</button>
    </form>
  );
}

function Details({ m, orgId, onClose, onEdit, onGone }: { m: MeetingDetail; orgId: string; onClose: () => void; onEdit: () => void; onGone: () => void }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = meetingUrl(orgId, m.code), open = isOpen(m) && (m.status === "live" || startOf(m) + m.duration_min * 60_000 > new Date().getTime());
  const cancel = async () => { setBusy(true); try { await meetingRequest(orgId, `/${m.id}/cancel`, { method: "POST" }); onGone(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return (
    <Dialog title={m.title} subtitle={`${fmtWhen(m.starts_at)}, ${m.duration_min} minutes`} onClose={onClose}
      footer={open ? sure
        ? <><button type="button" className={plainBtn} disabled={busy} onClick={() => setSure(false)}>Keep it</button><button type="button" className={dangerBtn} disabled={busy} onClick={() => void cancel()}>{m.status === "live" ? "End for everyone" : "Cancel meeting"}</button></>
        : <><button type="button" className={plainBtn} onClick={() => setSure(true)}><FaBan aria-hidden /> {m.status === "live" ? "End" : "Cancel meeting"}</button><button type="button" className={primaryBtn} onClick={onEdit}><FaPen aria-hidden /> Change</button></> : undefined}>
      <div className="space-y-4">
        {sure ? <p role="alert" className="rounded-xl bg-hr-late-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-late-ink">{m.status === "live" ? "Everyone will be disconnected." : "Everyone invited will be told that it is cancelled."} This cannot be undone.</p> : null}
        {error ? <p role="alert" className="rounded-xl bg-hr-absent-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{error}</p> : null}
        {m.agenda ? <p className="whitespace-pre-wrap text-[13px] leading-5">{m.agenda}</p> : null}
        {open ? (
          <div className="rounded-xl border border-hr-line bg-white p-3.5 text-[13px]">
            <p className="break-all leading-5"><span className="text-hr-muted">Link: </span>{url}</p>
            <p className="mt-1 leading-5"><span className="text-hr-muted">Password: </span><b className="font-semibold tracking-wide">{m.password}</b></p>
            <div className="mt-3 flex flex-wrap gap-2"><CopyButton text={url} label="Copy link" /><CopyButton text={`${m.title}\n${fmtWhen(m.starts_at)}\n${url}\nPassword: ${m.password}`} label="Copy invitation" /></div>
          </div>
        ) : null}
        <div>
          <h3 className="mb-2 text-[13.5px] font-semibold">{m.members.length} {m.members.length === 1 ? "person" : "people"}</h3>
          <ul className="space-y-1.5">{m.members.map((p) => (
            <li key={p.user_id} className="flex items-center gap-3"><UserAvatar view={false} name={p.user_name} image={p.user_image} className="h-8 w-8 rounded-full text-[13px]" />
              <span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-[18px]">{p.user_name}{p.user_id === m.owner_id ? " (host)" : ""}</span><span className={`block text-[11.5px] leading-4 ${p.joined_at ? "text-hr-success-ink" : p.email ? EMAIL[p.email].cls : ""}`}>{p.joined_at ? "Joined" : p.email ? EMAIL[p.email].text : ""}</span></span></li>
          ))}</ul>
        </div>
      </div>
    </Dialog>
  );
}
