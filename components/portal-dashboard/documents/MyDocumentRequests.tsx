"use client";

import { useState, type FormEvent } from "react";
import { FileUp } from "lucide-react";
import { FaCheck, FaFileArrowUp } from "react-icons/fa6";
import { IconTile, StatusChip, buttonCls } from "@/components/portal-dashboard/kit";
import { AREA, ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Actions, Field, FileField, useSave } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { useNow } from "@/lib/meetings";
import { countdown, isLate, msLeft, showWhen, uploadRequested, useDocumentRequests, type DocumentRequest, type RequestItem } from "@/services/documentRequests";

/** On the home page of whoever has documents to upload, with a running countdown. Nothing when there are none. */
export default function MyDocumentRequests({ orgId }: { orgId: string }) {
  const { data, reload } = useDocumentRequests(orgId, "mine");
  const [done, setDone] = useState<string | null>(null);
  if (!data?.requests.length && !done) return null;
  return (
    <div className="space-y-3">
      {done ? <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-4 py-1 text-[13px] font-medium text-hr-success-ink">{done}<button type="button" onClick={() => setDone(null)} className="min-h-11 px-2 font-semibold underline">Dismiss</button></p> : null}
      {data?.requests.map((r) => <RequestCard key={r.id} orgId={orgId} request={r} onUploaded={(message) => { setDone(message); reload(); }} />)}
    </div>
  );
}

function RequestCard({ orgId, request: r, onUploaded }: { orgId: string; request: DocumentRequest; onUploaded: (message: string) => void }) {
  const now = useNow();
  const [open, setOpen] = useState<number | null>(null);
  const late = isLate(r, now), left = msLeft(r, now), ready = r.items.filter((i) => i.status === "uploaded").length;
  return (
    <section aria-label="Documents to upload" className={`hrms-card px-5 py-4 text-hr-ink ${late ? "!border-hr-absent" : "!border-hr-late"}`}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <IconTile icon={FileUp} tone={late ? "red" : "amber"} size="lg" />
        <div className="min-w-0 flex-1 basis-[200px]">
          <h2 className="text-[15px] font-semibold leading-5">Upload your documents</h2>
          <p className="text-[12px] leading-5 text-hr-muted">Last date: {showWhen(r.due_at)} · {ready} of {r.items.length} uploaded</p>
          {r.note ? <p className="mt-1 text-[12.5px] leading-5">{r.requested_by_name ? <b className="font-semibold">{r.requested_by_name}: </b> : null}{r.note}</p> : null}
        </div>
        <div role="timer" className="sm:text-right">
          <p className="text-[11px] leading-4 text-hr-muted">{late ? "Overdue by" : "Time left"}</p>
          <p className={`text-[20px] font-semibold leading-6 tabular-nums ${late ? "text-hr-absent-ink" : ""}`}>{countdown(left)}</p>
        </div>
      </header>
      <ul className="mt-3 divide-y divide-hr-hairline border-t border-hr-hairline">
        {r.items.map((i) => (
          <li key={i.id} className="py-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1 basis-[180px]">
                <p className="text-[13px] font-semibold leading-5">{i.label}</p>
                {i.status === "sent_back" ? <p className="text-[12px] leading-[18px] text-hr-absent-ink">Please upload it again: {i.reason}</p> : null}
              </div>
              {i.status === "uploaded" ? <StatusChip tone="green">Uploaded</StatusChip>
                : open === i.id ? null : <button type="button" className={buttonCls("primary")} onClick={() => setOpen(i.id)}><FaFileArrowUp aria-hidden /> Upload</button>}
            </div>
            {open === i.id && i.status !== "uploaded" ? <UploadForm key={i.id} orgId={orgId} item={i} onClose={() => setOpen(null)} onDone={(n) => { setOpen(null); onUploaded(`${i.label} uploaded.${n ? "" : " All your documents are in, thank you."}`); }} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function UploadForm({ orgId, item, onClose, onDone }: { orgId: string; item: RequestItem; onClose: () => void; onDone: (left: number) => void }) {
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [details, setDetails] = useState("");
  const { busy, error, setError, save } = useSave();
  const photo = item.doc_type === "passport_photo";
  function submit(e: FormEvent) {
    e.preventDefault();
    const missing = item.fields.filter((f) => !files[f.field]);
    if (missing.length) return setError(`Add the file: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.`);
    void save(async () => {
      const form = new FormData();
      if (item.number) { form.append("document_number", number); form.append("name_on_document", name); }
      form.append("details", details);
      for (const f of item.fields) form.append(f.field, files[f.field]!);
      onDone((await uploadRequested(orgId, item.id, form)).left);
    });
  }
  return (
    <form onSubmit={submit} className="mt-3 space-y-4 rounded-xl bg-hr-subtle p-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.fields.map((f) => (
          <FileField key={f.field} label={f.label} required hint={photo ? "JPG, PNG or WebP, up to 5 MB" : "Clear photo or PDF, up to 5 MB"} accept={`image/png,image/jpeg,image/webp${photo ? "" : ",application/pdf"}`} types={photo ? /^image\/(png|jpeg|webp)$/ : /^(image\/(png|jpeg|webp)|application\/pdf)$/}
            file={files[f.field]} disabled={busy} onProblem={setError} onPick={(file) => setFiles((p) => ({ ...p, [f.field]: file }))} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {item.number ? <>
          <Field label={item.number.label} required hint={item.number.hint}><input className={FIELD} value={number} maxLength={30} required autoComplete="off" disabled={busy} onChange={(e) => setNumber(e.target.value)} /></Field>
          <Field label="Name on the document" required><input className={FIELD} value={name} maxLength={150} required autoComplete="off" disabled={busy} onChange={(e) => setName(e.target.value)} /></Field>
        </> : null}
        <Field label="Other details" hint="Only if there is something to add." className="sm:col-span-2"><textarea className={AREA} value={details} maxLength={500} disabled={busy} onChange={(e) => setDetails(e.target.value)} /></Field>
      </div>
      <p className="text-[12px] leading-[18px] text-hr-muted">All corners must be visible and the text easy to read, without glare or blur.</p>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Actions busy={busy} onClose={onClose} label="Send" icon={<FaCheck aria-hidden />} />
    </form>
  );
}
