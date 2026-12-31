"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FaFileCircleQuestion } from "react-icons/fa6";
import { AREA, ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Actions, Field, useSave } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { FormPanel, type Person } from "@/components/portal-dashboard/employees/manage/employeesUi";
import PeoplePicker from "@/components/portal-dashboard/employees/manage/PeoplePicker";
import { askForDocuments, fetchDocumentTypes, type DocumentType } from "@/services/documentRequests";
import LastDate, { DUE_ERROR, dueIn, dueIso } from "./LastDate";

/** Management asks people to upload documents before a last date. */
export default function AskDocumentsForm({ orgId, people, first, onClose, onDone }: { orgId: number; people: Person[]; /** Already ticked. */ first?: string; onClose: () => void; onDone: (message: string) => void }) {
  const [types, setTypes] = useState<DocumentType[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(first ? [first] : []));
  const [docs, setDocs] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [note, setNote] = useState("");
  const [due, setDue] = useState(() => dueIn(3));
  const [skip, setSkip] = useState(true);
  const { busy, error, setError, save } = useSave();

  useEffect(() => {
    let gone = false;
    fetchDocumentTypes(orgId).then((t) => { if (!gone) setTypes(t); }, (e: Error) => { if (!gone) setError(e.message); });
    return () => { gone = true; };
  }, [orgId, setError]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const due_at = dueIso(due);
    if (!picked.size) return setError("Choose at least one employee.");
    if (!docs.length) return setError("Choose at least one document.");
    if (!due_at) return setError(DUE_ERROR);
    void save(async () => {
      const r = await askForDocuments(orgId, { user_ids: [...picked].map(Number), documents: docs, other_label: other.trim() || undefined, due_at, note: note.trim() || undefined, skip_existing: skip });
      onDone(`${r.created} ${r.created === 1 ? "employee was" : "employees were"} asked to upload documents.${r.skipped.length ? ` Left out because nothing is missing: ${r.skipped.slice(0, 5).join(", ")}${r.skipped.length > 5 ? ` and ${r.skipped.length - 5} more` : ""}.` : ""}`);
    });
  }

  return (
    <FormPanel icon={<FaFileCircleQuestion />} title="Ask for documents" subtitle="They see a countdown on their home page until everything is uploaded." busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PeoplePicker people={people} picked={picked} onChange={setPicked} busy={busy} />
          <div className="min-w-0 space-y-4 rounded-xl border border-hr-leave/25 bg-hr-subtle p-4">
            <p className="text-[13.5px] font-semibold leading-5">{picked.size} {picked.size === 1 ? "employee" : "employees"} selected</p>
            <fieldset disabled={busy}>
              <legend className="mb-2 text-[12px] font-semibold">Which documents?</legend>
              <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
                {(types ?? []).map((t) => (
                  <label key={t.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[12.5px] font-medium max-md:min-h-11">
                    <input type="checkbox" className="h-4 w-4 shrink-0 accent-hr-primary" checked={docs.includes(t.id)} onChange={(e) => setDocs(e.target.checked ? [...docs, t.id] : docs.filter((d) => d !== t.id))} />{t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {docs.includes("other") ? <Field label="Name of the other document" required><input className={FIELD} maxLength={100} required value={other} disabled={busy} onChange={(e) => setOther(e.target.value)} placeholder="Driving licence" /></Field> : null}
            <LastDate value={due} onChange={setDue} disabled={busy} />
            <Field label="Message to them"><textarea className={AREA} maxLength={500} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} placeholder="Please make sure all four corners are visible." /></Field>
            <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-medium"><input type="checkbox" className="h-4 w-4 shrink-0 accent-hr-primary" checked={skip} disabled={busy} onChange={(e) => setSkip(e.target.checked)} /> Do not ask for documents we already have</label>
          </div>
        </div>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Actions busy={busy} onClose={onClose} disabled={!types} label="Ask for documents" icon={<FaFileCircleQuestion aria-hidden />} />
      </form>
    </FormPanel>
  );
}
