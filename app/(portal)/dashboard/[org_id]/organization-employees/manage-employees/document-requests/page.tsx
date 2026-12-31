"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FileCheck } from "lucide-react";
import { FaCalendarPlus, FaCommentDots, FaFileCircleQuestion, FaPhone, FaRotateLeft, FaXmark } from "react-icons/fa6";
import LastDate, { DUE_ERROR, dueIn, dueIso } from "@/components/portal-dashboard/documents/LastDate";
import { AREA, ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Field, useSave } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { SearchBox, Spinner } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { Button, EmptyState, FilterTabs, Modal, SectionCard, SkeletonRows, StatusChip, buttonCls } from "@/components/portal-dashboard/kit";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useNow } from "@/lib/meetings";
import { askAgain, cancelRequest, changeLastDate, countdown, isLate, msLeft, showWhen, useDocumentRequests, type DocumentRequest, type RequestItem } from "@/services/documentRequests";

type Tab = "waiting" | "late" | "done" | "cancelled";
type Ask = { kind: "extend" | "cancel"; request: DocumentRequest } | { kind: "again"; request: DocumentRequest; item: RequestItem };

export default function DocumentRequestsPage() {
  return <Suspense fallback={<div className="h-[420px] animate-pulse rounded-xl bg-white" aria-busy="true" />}><DocumentRequests /></Suspense>;
}

function DocumentRequests() {
  const orgId = String(useParams()?.org_id ?? "");
  const first = useSearchParams().get("show");
  const { data, loading, error, reload } = useDocumentRequests(orgId, "all");
  const { navSections } = useManagementShell();
  const now = useNow();
  const [tab, setTab] = useState<Tab>(first === "late" ? "late" : "waiting");
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const base = `/dashboard/${orgId}`, people = `${base}/organization-employees/manage-employees`;
  const chat = navSections.some((s) => [s.path, ...s.children.map((c) => c.path)].includes(`${base}/sync-connection`));
  const tabOf = (r: DocumentRequest): Tab => (r.status !== "open" ? r.status : isLate(r, now) ? "late" : "waiting");
  const all = data?.requests ?? [], count = (t: Tab) => all.filter((r) => tabOf(r) === t).length;
  const s = q.trim().toLowerCase();
  const list = all.filter((r) => tabOf(r) === tab && (!s || `${r.user_name} ${r.emp_code ?? ""} ${r.items.map((i) => i.label).join(" ")}`.toLowerCase().includes(s)));

  return (
    <div className="space-y-4 pb-2 text-hr-ink">
      <PageHero title="Document requests" text="See who still has to upload documents, check what came in, and give more time."
        actions={<><Link href={`${people}?ask=1`} className={buttonCls("primary", "max-md:flex-1")}><FaFileCircleQuestion aria-hidden /> Ask for documents</Link><HeroRefresh busy={loading} onClick={reload} /></>} />
      {notice ? <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-4 py-1 text-[13px] font-medium text-hr-success-ink">{notice}<button type="button" onClick={() => setNotice(null)} className="min-h-11 px-2 font-semibold underline">Dismiss</button></p> : null}
      <SectionCard title="Requests" action={<SearchBox value={q} onChange={setQ} placeholder="Search name or document" className="w-full sm:w-[260px]" />}>
        <div className="my-3"><FilterTabs<Tab> label="Show" value={tab} onChange={setTab} options={[{ id: "waiting", label: "Waiting", count: count("waiting") }, { id: "late", label: "Overdue", count: count("late") }, { id: "done", label: "Completed", count: count("done") }, { id: "cancelled", label: "Cancelled", count: count("cancelled") }]} /></div>
        {error && !data ? <div className="space-y-3"><ErrorNote>{error}</ErrorNote><Button onClick={reload}>Try again</Button></div>
          : !data ? <SkeletonRows count={4} />
          : !list.length ? <EmptyState icon={FileCheck} title={s ? "No one matches your search" : tab === "late" ? "No one is overdue" : "Nothing here"} />
          : <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">{list.map((r) => <RequestCard key={r.id} r={r} now={now} profile={`${people}/get-employee?user_id=${r.user_id}`} chat={chat ? `${base}/sync-connection?user=${r.user_id}` : null} onAsk={setAsk} />)}</ul>}
      </SectionCard>
      {ask ? <AskDialog orgId={orgId} ask={ask} late={msLeft(ask.request, now) <= 0} onClose={() => setAsk(null)} onDone={(m) => { setAsk(null); setNotice(m); reload(); }} /> : null}
    </div>
  );
}

function RequestCard({ r, now, profile, chat, onAsk }: { r: DocumentRequest; now: number; profile: string; chat: string | null; onAsk: (a: Ask) => void }) {
  const open = r.status === "open", late = isLate(r, now), phone = (r.user_phone ?? "").replace(/[^\d+]/g, "");
  return (
    <li className={`flex min-w-0 flex-col rounded-xl border bg-white p-4 ${late ? "border-hr-absent/50" : "border-hr-line"}`}>
      <div className="flex flex-wrap items-center gap-3">
        <UserAvatar name={r.user_name} image={r.user_image} className="h-10 w-10 rounded-xl text-[15px]" />
        <div className="min-w-0 flex-1"><Link href={profile} className="block truncate text-[13.5px] font-semibold leading-5 hover:text-hr-primary">{r.user_name}</Link><p className="text-[12px] leading-[18px] text-hr-muted">{r.emp_code ?? "No code"}{r.requested_by_name ? ` · asked by ${r.requested_by_name}` : ""}</p></div>
        {open ? <div role="timer" className="text-right"><p className="text-[11px] leading-4 text-hr-muted">{late ? "Overdue by" : "Time left"}</p><p className={`text-[14px] font-semibold leading-5 tabular-nums ${late ? "text-hr-absent-ink" : ""}`}>{countdown(msLeft(r, now))}</p></div>
          : <StatusChip tone={r.status === "done" ? "green" : "gray"}>{r.status === "done" ? "Completed" : "Cancelled"}</StatusChip>}
      </div>
      <p className="mt-2 text-[12px] leading-[18px] text-hr-muted">Last date: {showWhen(r.due_at)}</p>
      <ul className="mt-2 divide-y divide-hr-hairline border-t border-hr-hairline">
        {r.items.map((i) => (
          <li key={i.id} className="py-2.5 text-[12.5px] leading-5">
            <div className="flex items-center justify-between gap-3"><b className="font-semibold">{i.label}</b><StatusChip tone={i.status === "uploaded" ? (i.late ? "amber" : "green") : i.status === "sent_back" ? "red" : "gray"}>{i.status === "uploaded" ? (i.late ? "Uploaded late" : "Uploaded") : i.status === "sent_back" ? "Asked again" : "Not uploaded"}</StatusChip></div>
            {i.status === "sent_back" ? <p className="text-hr-muted">Reason: {i.reason}</p> : null}
            {i.status === "uploaded" ? <>
              {i.number ? <p className="break-words"><span className="text-hr-muted">{i.number.label}: </span>{i.document_number}<span className="text-hr-muted"> · Name: </span>{i.name_on_document}</p> : null}
              {i.details ? <p className="break-words"><span className="text-hr-muted">Details: </span>{i.details}</p> : null}
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {i.files.map((f) => <a key={f.field} href={f.url} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center font-semibold text-hr-primary hover:underline">View {f.label.toLowerCase()}</a>)}
                {i.files.length ? null : <span className="text-hr-muted">The file was deleted.</span>}
                {r.status !== "cancelled" ? <button type="button" onClick={() => onAsk({ kind: "again", request: r, item: i })} className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-hr-absent-ink hover:underline"><FaRotateLeft aria-hidden /> Not clear, ask again</button> : null}
              </p>
            </> : null}
          </li>
        ))}
      </ul>
      {open ? (
        <div className="mt-auto flex flex-wrap gap-2 border-t border-hr-hairline pt-3">
          <Button variant={late ? "primary" : "secondary"} onClick={() => onAsk({ kind: "extend", request: r })}><FaCalendarPlus aria-hidden /> {late ? "Give more time" : "Change date"}</Button>
          {phone.length >= 6 ? <a href={`tel:${phone}`} className={buttonCls("secondary")}><FaPhone aria-hidden /> Call</a> : null}
          {chat ? <Link href={chat} className={buttonCls("secondary")}><FaCommentDots aria-hidden /> Message</Link> : null}
          <Button onClick={() => onAsk({ kind: "cancel", request: r })}><FaXmark aria-hidden /> Cancel request</Button>
        </div>
      ) : null}
    </li>
  );
}

function AskDialog({ orgId, ask, late, onClose, onDone }: { orgId: string; ask: Ask; late: boolean; onClose: () => void; onDone: (message: string) => void }) {
  const { busy, error, setError, save } = useSave();
  const [due, setDue] = useState(() => dueIn(2));
  const [reason, setReason] = useState("");
  const item = ask.kind === "again" ? ask.item : null;
  const name = ask.request.user_name, needsDate = ask.kind === "extend" || (ask.kind === "again" && late);
  function submit() {
    const due_at = needsDate ? dueIso(due) : null;
    if (needsDate && !due_at) return setError(DUE_ERROR);
    if (ask.kind === "again" && !reason.trim()) return setError("Write what is wrong, so they know what to change.");
    void save(async () => {
      if (ask.kind === "extend") { await changeLastDate(orgId, ask.request.id, due_at!); onDone(`${name} has a new last date.`); }
      else if (ask.kind === "cancel") { await cancelRequest(orgId, ask.request.id); onDone(`The request to ${name} is cancelled.`); }
      else if (item) { await askAgain(orgId, item.id, { reason: reason.trim(), ...(due_at ? { due_at } : {}) }); onDone(`${name} was asked to upload the ${item.label} again.`); }
    });
  }
  const [title, yes] = ask.kind === "extend" ? ["New last date", "Save"] : ask.kind === "cancel" ? ["Cancel this request?", "Cancel request"] : [`Ask for the ${item?.label} again`, "Ask again"];
  return (
    <Modal open onClose={() => { if (!busy) onClose(); }} title={title} subtitle={name}
      footer={<><Button onClick={onClose} disabled={busy}>Close</Button><Button variant={ask.kind === "cancel" ? "danger" : "primary"} onClick={submit} disabled={busy}>{busy ? <Spinner /> : null}{yes}</Button></>}>
      <div className="space-y-4">
        {ask.kind === "cancel" ? <p>{name} will not have to upload the remaining documents. Files that are already uploaded stay in their profile.</p> : null}
        {ask.kind === "again" ? <Field label="What is wrong?" required><textarea className={AREA} maxLength={300} value={reason} disabled={busy} onChange={(e) => setReason(e.target.value)} placeholder="The number is blurred. Please take a new photo." /></Field> : null}
        {needsDate ? <LastDate value={due} onChange={setDue} disabled={busy} /> : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </Modal>
  );
}
