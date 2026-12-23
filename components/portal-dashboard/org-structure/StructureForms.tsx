"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { AREA, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { type Change, type Department, type Structure, type Team, structureChange as to } from "@/lib/orgStructure";
import type { MapPerson } from "@/lib/teamMap";
import { type Choice, PeopleField, primaryBtn } from "./structureUi";

export type Save = (changes: Change[], done: string) => Promise<boolean>;

/** Who may be put in this department; people managing another one have to be replaced there first. */
export const departmentChoices = (s: Structure, departmentId: number | null): Choice[] => s.people
  .filter((p) => departmentId === null || s.departmentOf(p.user_id)?.id !== departmentId)
  .map((p) => {
    const d = s.departmentOf(p.user_id);
    return { person: p, note: s.placeOf(p.user_id), blocked: d && d.manager_id === p.user_id ? `Manages ${d.department_name}` : undefined };
  }).sort((a, b) => rank(s, a.person) - rank(s, b.person));
/** Who may manage a department: anyone. Someone already managing one may run a second. */
export const managerChoices = (s: Structure, departmentId: number | null): Choice[] => s.people
  .map((p) => ({ person: p, note: s.manages(p.user_id).length ? `Manages ${s.manages(p.user_id).map((d) => d.department_name).join(", ")}` : s.placeOf(p.user_id) }))
  .sort((a, b) => Number(s.departmentOf(b.person.user_id)?.id === departmentId) - Number(s.departmentOf(a.person.user_id)?.id === departmentId));
/** Who may join a team: the department's people, and for HR everyone else too (they then move department). */
export const teamChoices = (s: Structure, departmentId: number | null, teamId: number | null = null): Choice[] => {
  const manager = s.department.get(departmentId ?? 0)?.manager_id;
  const here = (p: MapPerson) => s.departmentOf(p.user_id)?.id === departmentId;
  return s.people
    .filter((p) => p.user_id !== manager && (s.me.full || here(p)) && !(teamId !== null && s.teamPeople.get(teamId)?.some((m) => m.user_id === p.user_id)))
    .map((p) => {
      const d = s.departmentOf(p.user_id);
      return { person: p, note: here(p) ? s.teamOf(p.user_id)?.team_name ?? "Not in a team yet" : s.placeOf(p.user_id), blocked: d && !here(p) && d.manager_id === p.user_id ? `Manages ${d.department_name}` : undefined };
    })
    .sort((a, b) => Number(here(b.person)) - Number(here(a.person)) || rank(s, a.person) - rank(s, b.person));
};
/** People without a place first. */
const rank = (s: Structure, p: MapPerson) => (s.teamOf(p.user_id) ? 2 : s.departmentOf(p.user_id) ? 1 : 0);

function Shell({ onSubmit, busy, action, children, secondary }: { onSubmit: () => void; busy: boolean; action: string; children: ReactNode; secondary?: ReactNode }) {
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (!busy) onSubmit(); }} className="space-y-4">
      {children}
      <div className="flex gap-2.5 pt-1 sm:justify-end max-sm:[&>*]:flex-1">{secondary}<button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Saving…" : action}</button></div>
    </form>
  );
}

function NameAndInfo({ what, name, setName, info, setInfo, max, example }: { what: string; name: string; setName: (v: string) => void; info: string; setInfo: (v: string) => void; max: [number, number]; example: string }) {
  return (
    <>
      <label className="block"><span className={LABEL}>{what} name</span><input value={name} onChange={(e) => setName(e.target.value)} required maxLength={max[0]} data-autofocus placeholder={example} className={FIELD} /></label>
      <label className="block"><span className={LABEL}>Description <span className="font-normal text-[#5c5f82]">(optional)</span></span><textarea value={info} onChange={(e) => setInfo(e.target.value)} maxLength={max[1]} rows={2} className={AREA} /></label>
    </>
  );
}

export function DepartmentForm({ s, department, busy, save, onDone, secondary }: { s: Structure; department?: Department; busy: boolean; save: Save; onDone: () => void; secondary?: ReactNode }) {
  const [name, setName] = useState(department?.department_name ?? "");
  const [info, setInfo] = useState(department?.department_info ?? "");
  const [manager, setManager] = useState<number[]>(department?.manager_id ? [department.manager_id] : []);
  const [members, setMembers] = useState<number[]>([]);
  const submit = async () => {
    const managerId = manager[0] ?? null;
    const ok = department
      ? await save([to.updateDepartment(department.id, { name, info, ...(s.me.full ? { manager_id: managerId } : {}) })], `${name.trim()} saved`)
      : await save([to.createDepartment({ name, info, manager_id: managerId, member_ids: members.filter((m) => m !== managerId) })], `${name.trim()} created`);
    if (ok) onDone();
  };
  return (
    <Shell onSubmit={submit} busy={busy} action={department ? "Save" : "Create department"} secondary={secondary}>
      <NameAndInfo what="Department" name={name} setName={setName} info={info} setInfo={setInfo} max={[100, 300]} example="Creative" />
      {s.me.full ? (
        <>
          <PeopleField label="Manager" single choices={managerChoices(s, department?.id ?? null)} value={manager} onChange={setManager} empty="No manager yet" />
          {department ? null : <PeopleField label="People" choices={departmentChoices(s, null)} value={members} onChange={setMembers} empty="You can add people later" />}
        </>
      ) : department ? null : <p className="rounded-xl bg-[#f1ecff] px-3.5 py-3 text-[13.5px] leading-5 text-[#3d2596]">You will be the manager. HR adds the people.</p>}
    </Shell>
  );
}

export function TeamForm({ s, team, departmentId, busy, save, onDone, secondary }: { s: Structure; team?: Team; departmentId?: number | null; busy: boolean; save: Save; onDone: () => void; secondary?: ReactNode }) {
  const open = s.departments.filter((d) => s.canManage(d.id));
  const [name, setName] = useState(team?.team_name ?? "");
  const [info, setInfo] = useState(team?.team_info ?? "");
  const [department, setDepartment] = useState<number | null>(team ? team.department_id : departmentId ?? (open.length === 1 ? open[0].id : null));
  const [lead, setLead] = useState<number[]>([]);
  const [members, setMembers] = useState<number[]>([]);
  const choices = department === null ? [] : teamChoices(s, department);
  const submit = async () => {
    const leadId = lead[0] ?? null;
    const ok = team
      ? await save([to.updateTeam(team.id, { name, info, ...(department !== null && department !== team.department_id ? { department_id: department } : {}) })], `${name.trim()} saved`)
      : await save([to.createTeam({ department_id: department!, name, info, lead_id: leadId, member_ids: members.filter((m) => m !== leadId) })], `${name.trim()} created`);
    if (ok) onDone();
  };
  if (!team && !open.length) return <p className="rounded-xl bg-[#f1ecff] px-3.5 py-3 text-[13.5px] leading-5 text-[#3d2596]">Create a department first. Teams live inside departments.</p>;
  return (
    <Shell onSubmit={submit} busy={busy} action={team ? "Save" : "Create team"} secondary={secondary}>
      <label className="block"><span className={LABEL}>Department</span>
        <select required value={department ?? ""} disabled={Boolean(team) && !s.me.full} onChange={(e) => { setDepartment(Number(e.target.value) || null); setLead([]); setMembers([]); }} className={FIELD}>
          <option value="" disabled>Choose a department</option>
          {(team ? s.departments : open).map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
        </select>
      </label>
      <NameAndInfo what="Team" name={name} setName={setName} info={info} setInfo={setInfo} max={[150, 350]} example="Graphic designers" />
      {team || department === null ? null : (
        <>
          <PeopleField label="Team lead" single choices={choices} value={lead} onChange={setLead} empty="No lead yet" />
          <PeopleField label="Members" choices={choices.filter((c) => c.person.user_id !== lead[0])} value={members} onChange={setMembers} empty="You can add people later" />
        </>
      )}
    </Shell>
  );
}
