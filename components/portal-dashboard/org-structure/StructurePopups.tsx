"use client";

import { useState, type ReactNode } from "react";
import { FaArrowRight, FaCrown, FaStar, FaUserPlus, FaUserXmark } from "react-icons/fa6";
import { FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type Change, type Structure, structureChange as to } from "@/lib/orgStructure";
import { personNote } from "@/lib/teamMap";
import { DepartmentForm, type Save, TeamForm, departmentChoices, managerChoices, teamChoices } from "./StructureForms";
import { Dialog, PeopleList, count, dangerBtn, iconBtn, matches, plainBtn, primaryBtn, SearchBox } from "./structureUi";

type Unit = { unit: "department" | "team"; id: number };
export type Popup =
  | { kind: "department"; id?: number }
  | { kind: "team"; id?: number; departmentId?: number | null }
  /** Pick the manager of a department or the lead of a team. */
  | ({ kind: "head" } & Unit)
  | ({ kind: "add" } & Unit)
  | ({ kind: "members" } & Unit)
  | { kind: "person"; id: number }
  | { kind: "confirm"; title: string; body: ReactNode; action: string; danger?: boolean; changes: Change[]; done: string };

export const askDelete = (s: Structure, { unit, id }: Unit): Popup => {
  if (unit === "department") {
    const d = s.department.get(id)!, n = s.departmentPeople.get(id)!.length;
    return { kind: "confirm", title: `Delete ${d.department_name}?`, body: n ? `${count(n, "person", "people")} will have no department.` : "It has no people.", action: "Delete", danger: true, changes: [to.deleteDepartment(id)], done: `${d.department_name} deleted` };
  }
  const t = s.team.get(id)!;
  return { kind: "confirm", title: `Delete ${t.team_name}?`, body: t.department_id === null ? "Its members will no longer be in this team." : "Its members stay in the department.", action: "Delete", danger: true, changes: [to.deleteTeam(id)], done: `${t.team_name} deleted` };
};

/** Setting a manager; asks first when somebody else holds the place. */
export const askManager = (s: Structure, departmentId: number, userId: number | null): { ask: Popup | null; changes: Change[]; done: string } => {
  const d = s.department.get(departmentId)!, old = s.person.get(d.manager_id ?? 0), next = s.person.get(userId ?? 0);
  const changes = [to.updateDepartment(departmentId, { manager_id: userId })];
  const done = next ? `${next.user_name} now manages ${d.department_name}` : `${d.department_name} has no manager now`;
  const ask: Popup | null = old ? {
    kind: "confirm", title: next ? `Make ${next.user_name} the manager?` : `Remove ${old.user_name} as manager?`,
    body: next ? `${next.user_name} replaces ${old.user_name} as the reporting manager of ${d.department_name}.` : `${d.department_name} will have no reporting manager until you choose one.`, action: next ? "Replace" : "Remove", danger: !next, changes, done,
  } : null;
  return { ask, changes, done };
};

export function StructurePopup({ popup, s, busy, save, onClose, open }: { popup: Popup; s: Structure; busy: boolean; save: Save; onClose: () => void; open: (p: Popup) => void }) {
  const cancel = <button type="button" onClick={onClose} className={plainBtn}>Cancel</button>;
  if (popup.kind === "confirm") {
    return (
      <Dialog title={popup.title} onClose={onClose} footer={<>{cancel}<button type="button" disabled={busy} data-autofocus onClick={async () => { if (await save(popup.changes, popup.done)) onClose(); }} className={popup.danger ? dangerBtn : primaryBtn}>{busy ? "Saving…" : popup.action}</button></>}>
        <p className="text-[13px] leading-[22px] text-hr-ink">{popup.body}</p>
      </Dialog>
    );
  }
  if (popup.kind === "department") {
    const d = s.department.get(popup.id ?? 0);
    if (popup.id && !d) return null;
    return <Dialog title={d ? "Edit department" : "New department"} onClose={onClose}><DepartmentForm s={s} department={d} busy={busy} save={save} onDone={onClose} secondary={cancel} /></Dialog>;
  }
  if (popup.kind === "team") {
    const t = s.team.get(popup.id ?? 0);
    if (popup.id && !t) return null;
    return <Dialog title={t ? "Edit team" : "New team"} onClose={onClose}><TeamForm s={s} team={t} departmentId={popup.departmentId} busy={busy} save={save} onDone={onClose} secondary={cancel} /></Dialog>;
  }
  if (popup.kind === "person") return s.person.has(popup.id) ? <PersonPopup key={popup.id} id={popup.id} s={s} busy={busy} save={save} onClose={onClose} open={open} /> : null;
  // somebody else may have deleted it meanwhile
  if (!(popup.unit === "department" ? s.department : s.team).has(popup.id)) return null;
  if (popup.kind === "head") return <HeadPopup {...popup} s={s} busy={busy} save={save} onClose={onClose} open={open} cancel={cancel} />;
  if (popup.kind === "add") return <AddPopup {...popup} s={s} busy={busy} save={save} onClose={onClose} cancel={cancel} />;
  return <MembersPopup {...popup} s={s} busy={busy} save={save} onClose={onClose} open={open} />;
}

type Shared = { s: Structure; busy: boolean; save: Save; onClose: () => void };

function HeadPopup({ unit, id, s, busy, save, onClose, open, cancel }: Unit & Shared & { open: (p: Popup) => void; cancel: ReactNode }) {
  const d = unit === "department" ? s.department.get(id)! : null, t = unit === "team" ? s.team.get(id)! : null;
  const now = d ? d.manager_id : t!.lead_id;
  const [value, setValue] = useState<number[]>(now ? [now] : []);
  const next = value[0] ?? null, unitName = d?.department_name ?? t!.team_name;
  const submit = async () => {
    if (d) {
      const { ask, changes, done } = askManager(s, id, next);
      if (ask) return open(ask);
      if (await save(changes, done)) onClose();
    } else if (await save([to.updateTeam(id, { lead_id: next })], next ? `${s.person.get(next)!.user_name} now leads ${unitName}` : `${unitName} has no lead now`)) onClose();
  };
  return (
    <Dialog title={d ? "Department manager" : "Team lead"} subtitle={d ? `Reporting manager of everyone in ${unitName}` : unitName} onClose={onClose} footer={<>{cancel}<button type="button" disabled={busy || next === now} onClick={submit} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button></>}>
      <PeopleList single autoFocus choices={d ? managerChoices(s, id) : teamChoices(s, t!.department_id)} value={value} onChange={setValue} />
    </Dialog>
  );
}

function AddPopup({ unit, id, s, busy, save, onClose, cancel }: Unit & Shared & { cancel: ReactNode }) {
  const [value, setValue] = useState<number[]>([]);
  const t = s.team.get(id), name = unit === "department" ? s.department.get(id)!.department_name : t!.team_name;
  const people = count(value.length, "person", "people");
  return (
    <Dialog title={`Add people to ${name}`} subtitle={unit === "team" && !s.me.full ? "People in your department. HR adds new ones." : "Anyone who is already somewhere else moves here."} onClose={onClose}
      footer={<>{cancel}<button type="button" disabled={busy || !value.length} className={primaryBtn} onClick={async () => { if (await save([unit === "department" ? to.addToDepartment(id, value) : to.addToTeam(id, value)], `${people} added to ${name}`)) onClose(); }}>{busy ? "Saving…" : value.length ? `Add ${people}` : "Add"}</button></>}>
      <PeopleList autoFocus choices={unit === "department" ? departmentChoices(s, id) : teamChoices(s, t!.department_id, id)} value={value} onChange={setValue} />
    </Dialog>
  );
}

function MembersPopup({ unit, id, s, busy, save, onClose, open }: Unit & Shared & { open: (p: Popup) => void }) {
  const [query, setQuery] = useState("");
  const d = unit === "department" ? s.department.get(id)! : null, t = unit === "team" ? s.team.get(id)! : null;
  const name = d?.department_name ?? t!.team_name, head = d ? d.manager_id : t!.lead_id;
  const people = (d ? s.departmentPeople : s.teamPeople).get(id)!;
  const mayEdit = d ? s.me.full : s.canManage(t!.department_id);
  return (
    <Dialog title={name} subtitle={count(people.length, "person", "people")} onClose={onClose}
      footer={mayEdit ? <button type="button" onClick={() => open({ kind: "add", unit, id })} className={primaryBtn}><FaUserPlus aria-hidden /> Add people</button> : undefined}>
      {people.length > 6 ? <div className="mb-3"><SearchBox value={query} onChange={setQuery} label="Search by name or role" /></div> : null}
      <ul className="space-y-1.5">
        {people.filter((p) => matches(p, query)).map((p) => (
          <li key={p.user_id} className="flex items-center gap-1 rounded-xl border border-hr-line bg-white p-1.5 pr-2">
            <button type="button" onClick={() => open({ kind: "person", id: p.user_id })} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-0.5 text-left hover:text-hr-primary">
              <UserAvatar name={p.user_name} image={p.user_image} className="h-9 w-9 rounded-full text-[14px]" />
              <span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-5">{p.user_name}</span><span className="block truncate text-[11.5px] leading-4 text-hr-muted">{p.user_id === head ? (d ? "Manager" : "Team lead") : d ? s.teamOf(p.user_id)?.team_name ?? "Not in a team yet" : personNote(p)}</span></span>
            </button>
            {p.user_id === head ? <span className="px-3 text-hr-late-ink"><FaCrown aria-hidden /></span> : mayEdit ? (
              <button type="button" disabled={busy} title={`Remove from ${name}`} aria-label={`Remove ${p.user_name} from ${name}`} className={`${iconBtn} hover:bg-hr-absent-soft hover:text-hr-absent-ink`}
                onClick={() => void save([d ? to.removeFromDepartment(id, p.user_id) : to.removeFromTeam(id, p.user_id)], `${p.user_name} removed from ${name}`)}><FaUserXmark aria-hidden /></button>
            ) : null}
          </li>
        ))}
        {!people.length ? <li className="py-8 text-center text-[13px] text-hr-muted">No one here yet</li> : null}
      </ul>
    </Dialog>
  );
}

/** Everything that can be done with one person: the same as dragging them on the map, without dragging. */
function PersonPopup({ id, s, busy, save, onClose, open }: Shared & { id: number; open: (p: Popup) => void }) {
  const openProfile = useColleagueProfile();
  const p = s.person.get(id)!, d = s.departmentOf(id), t = s.teamOf(id);
  const isManager = d?.manager_id === id, isLead = t?.lead_id === id;
  const mayTeam = d !== null && s.canManage(d.id) && !isManager;
  const move = (value: string) => {
    if (value) void save([to.addToDepartment(Number(value), [id])], `${p.user_name} moved to ${s.department.get(Number(value))!.department_name}`);
    else if (d) void save([to.removeFromDepartment(d.id, id)], `${p.user_name} has no department now`);
  };
  const moveTeam = (value: string) => {
    if (value) void save([to.addToTeam(Number(value), [id])], `${p.user_name} moved to ${s.team.get(Number(value))!.team_name}`);
    else if (t) void save([to.removeFromTeam(t.id, id)], `${p.user_name} is in no team now`);
  };
  const setManager = async (userId: number | null) => {
    const { ask, changes, done } = askManager(s, d!.id, userId);
    if (ask) open(ask); else await save(changes, done);
  };
  return (
    <Dialog title={p.user_name} subtitle={personNote(p)} onClose={onClose}>
      <div className="flex items-center gap-4">
        <UserAvatar name={p.user_name} image={p.user_image} className="h-14 w-14 rounded-full text-[22.5px]" />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold leading-5 [overflow-wrap:anywhere]">{p.is_owner && !d ? "Organization owner" : s.placeOf(id)}</p>
          {isManager || isLead ? <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-hr-late-soft px-2 text-[11.5px] font-semibold leading-6 text-hr-late-ink">{isManager ? <FaCrown aria-hidden /> : <FaStar aria-hidden />}{isManager ? "Department manager" : "Team lead"}</p> : null}
        </div>
        <button type="button" onClick={() => openProfile(p)} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl bg-hr-half-soft px-3 text-[12.5px] font-semibold text-hr-primary hover:bg-hr-half-soft">Profile <FaArrowRight className="text-[11px]" aria-hidden /></button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={LABEL}>Department</span>
          <select value={d?.id ?? ""} disabled={busy || !s.me.full || isManager} onChange={(e) => move(e.target.value)} className={FIELD}>
            <option value="">No department</option>{s.departments.map((x) => <option key={x.id} value={x.id}>{x.department_name}</option>)}
          </select>
        </label>
        <label className="block"><span className={LABEL}>Team</span>
          <select value={t?.id ?? ""} disabled={busy || !mayTeam} onChange={(e) => moveTeam(e.target.value)} className={FIELD}>
            <option value="">No team</option>{d ? s.teamsIn(d.id).map((x) => <option key={x.id} value={x.id}>{x.team_name}</option>) : null}
          </select>
        </label>
      </div>
      {isManager && s.me.full ? <p className="mt-2 text-[12px] leading-[18px] text-hr-muted">Choose another manager to move this person.</p> : null}

      <div className="mt-5 flex flex-wrap gap-2.5 max-sm:[&>*]:flex-1">
        {t && mayTeam ? <button type="button" disabled={busy} className={plainBtn} onClick={() => void save([to.updateTeam(t.id, { lead_id: isLead ? null : id })], isLead ? `${t.team_name} has no lead now` : `${p.user_name} now leads ${t.team_name}`)}><FaStar className="text-hr-late-ink" aria-hidden />{isLead ? "Remove as lead" : "Make team lead"}</button> : null}
        {d && s.me.full ? <button type="button" disabled={busy} className={plainBtn} onClick={() => void setManager(isManager ? null : id)}><FaCrown className="text-hr-late-ink" aria-hidden />{isManager ? "Remove as manager" : "Make manager"}</button> : null}
      </div>
    </Dialog>
  );
}
