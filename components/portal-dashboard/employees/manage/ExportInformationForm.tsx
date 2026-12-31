"use client";

import { useState, type FormEvent } from "react";
import { FaFileExcel } from "react-icons/fa6";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { downloadEmployeeInformation, type ExportMode } from "@/services/employeeExport";
import { useSave } from "./EmployeeForms";
import { FormFooter, FormPanel, Spinner, type Person } from "./employeesUi";
import PeoplePicker from "./PeoplePicker";

const MODES: { id: ExportMode; label: string; text: string }[] = [
  { id: "separate", label: "Separate files", text: "One Excel file for each employee, together in a ZIP" },
  { id: "single", label: "One file", text: "One Excel file with a tab for each employee" },
];

/** Excel export of everything but attendance, for the employees that are ticked. */
export default function ExportInformationForm({ orgId, people, onClose, onDone }: { orgId: number; people: Person[]; onClose: () => void; onDone: (message: string) => void }) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [mode, setMode] = useState<ExportMode>("separate");
  const { busy, error, save } = useSave();

  const everyone = people.length > 0 && picked.size === people.length;
  const many = picked.size > 1;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!picked.size) return;
    void save(async (token) => {
      const { withSalary } = await downloadEmployeeInformation(token, orgId, [...picked].map(Number), mode);
      onDone(`Information of ${picked.size} ${picked.size === 1 ? "employee" : "employees"} downloaded.${withSalary ? "" : " Salary is left out because you do not have access to Payroll."}`);
    });
  }

  return (
    <FormPanel icon={<FaFileExcel />} title="Export employee information" subtitle="Personal details, address, bank, previous companies, document links and salary history. Attendance is not included." busy={busy} onClose={onClose}>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <PeoplePicker people={people} picked={picked} onChange={setPicked} busy={busy} />

        <div className="flex min-w-0 flex-col rounded-xl border border-hr-leave/25 bg-hr-subtle p-4">
          <p className="text-[13.5px] font-semibold leading-5">{picked.size} {picked.size === 1 ? "employee" : "employees"} selected</p>
          <button type="button" disabled={busy || !people.length} onClick={() => setPicked(new Set(everyone ? [] : people.map((p) => p.id)))} className="mt-1 self-start text-[12px] font-semibold text-hr-primary hover:underline disabled:opacity-50">
            {everyone ? "Clear everyone" : `Select everyone, active and inactive (${people.length})`}
          </button>
          {many ? (
            <fieldset className="mt-4 space-y-2" disabled={busy}>
              <legend className="mb-2 text-[12.5px] font-semibold">How to export</legend>
              {MODES.map((m) => (
                <label key={m.id} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border bg-white p-3 transition ${mode === m.id ? "border-hr-primary" : "border-hr-line hover:border-hr-primary/50"}`}>
                  <input type="radio" name="export-mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-hr-primary" />
                  <span className="min-w-0"><span className="block text-[12.5px] font-semibold leading-5">{m.label}</span><span className="block text-[11.5px] leading-[18px] text-hr-muted">{m.text}</span></span>
                </label>
              ))}
            </fieldset>
          ) : <p className="mt-3 text-[12px] leading-[18px] text-hr-muted">{picked.size ? "You will get one Excel file." : "Choose one or more employees from the list."}</p>}
          <div className="mt-auto pt-4"><FormFooter>
            <button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Cancel</button>
            <button type="submit" className={BTN.primary} disabled={busy || !picked.size}>{busy ? <Spinner /> : <FaFileExcel aria-hidden />}{busy ? "Preparing…" : "Export"}</button>
          </FormFooter></div>
        </div>
      </form>
    </FormPanel>
  );
}
