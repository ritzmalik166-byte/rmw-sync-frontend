"use client";

import { useMemo, useState } from "react";
import ActiveTabs, { isWho, type Who } from "@/components/portal-dashboard/ActiveTabs";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { PickRow, SearchBox, type Person } from "./employeesUi";

/** A searchable list to tick one, several or all people. Active and inactive people are on separate tabs. */
export default function PeoplePicker({ people, picked, onChange, busy }: { people: Person[]; picked: Set<string>; onChange: (ids: Set<string>) => void; busy: boolean }) {
  const [who, setWho] = useState<Who>(() => (picked.size && people.some((p) => picked.has(p.id) && !p.active) ? "inactive" : "active"));
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people.filter((p) => isWho(who, p.active) && (!s || `${p.name} ${p.code} ${p.role} ${p.email}`.toLowerCase().includes(s)));
  }, [people, who, q]);
  const active = people.filter((p) => p.active).length;
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id));
  const toggle = (ids: string[], on: boolean) => {
    if (busy) return;
    const next = new Set(picked);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    onChange(next);
  };
  return (
    <div className="min-w-0 rounded-xl border border-hr-line bg-white p-3">
      <div className="mb-2.5"><ActiveTabs value={who} active={active} inactive={people.length - active} onChange={setWho} /></div>
      <div className="flex gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, code or role" className="min-w-0 flex-1" />
        <button type="button" className={`${BTN.plain} h-10!`} disabled={busy || !shown.length} onClick={() => toggle(shown.map((p) => p.id), !allShown)}>{allShown ? "Clear" : "Select all"}</button>
      </div>
      <ul role="group" aria-label="Employees" className="mt-3 grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 2xl:grid-cols-3">
        {shown.map((p) => <PickRow key={p.key} person={p} on={picked.has(p.id)} many onPick={() => toggle([p.id], !picked.has(p.id))} />)}
      </ul>
      {!shown.length ? <p className="py-8 text-center text-[12.5px] text-hr-muted">{q.trim() ? "No one matches your search." : "No one here."}</p> : null}
    </div>
  );
}
