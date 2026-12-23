import { type Change, type Structure, structureChange as to } from "@/lib/orgStructure";
import { type Popup, askManager } from "./StructurePopups";
import { count } from "./structureUi";

/** What is being dragged, and the place under it: "manager:3", "department:3", "lead:5", "team:5" or "out". */
export type Dragged = { kind: "person"; ids: number[] } | { kind: "team"; id: number };
/** `ok: false` says why it cannot be dropped here; null means nothing would change. */
export type Drop = { ok: true; label: string; changes: Change[]; done: string; ask?: Popup | null } | { ok: false; label: string } | null;

const no = (label: string): Drop => ({ ok: false, label });

export function planDrop(s: Structure, what: Dragged, place: string): Drop {
  const [kind, idText] = place.split(":");
  const id = Number(idText);

  if (what.kind === "team") {
    const t = s.team.get(what.id);
    const target = kind === "out" ? null : kind === "manager" || kind === "department" ? id : s.team.get(id)?.department_id ?? null;
    if (!t || target === null || target === t.department_id) return null;
    const name = s.department.get(target)!.department_name;
    if (!s.me.full) return no("Only HR can move a team to another department");
    return { ok: true, label: `Move ${t.team_name} to ${name}`, changes: [to.updateTeam(t.id, { department_id: target })], done: `${t.team_name} moved to ${name}` };
  }

  const people = what.ids.flatMap((i) => s.person.get(i) ?? []);
  if (!people.length) return null;
  const one = people.length === 1 ? people[0] : null;
  const who = one ? one.user_name : count(people.length, "person", "people");
  const elsewhere = (departmentId: number | null) => people.find((p) => { const d = s.departmentOf(p.user_id); return d && d.id !== departmentId && d.manager_id === p.user_id; });
  const stuck = (departmentId: number | null) => { const p = elsewhere(departmentId); return p ? no(`${p.user_name} manages ${s.departmentOf(p.user_id)!.department_name}. Choose another manager there first`) : null; };

  if (kind === "out") {
    const inside = people.filter((p) => s.departmentOf(p.user_id));
    if (!inside.length) return null;
    if (!s.me.full) return no("Only HR can take people out of a department");
    return stuck(null) ?? { ok: true, label: `Take ${who} out of the department`, changes: inside.map((p) => to.removeFromDepartment(s.departmentOf(p.user_id)!.id, p.user_id)), done: `${who} ${one ? "has" : "have"} no department now` };
  }

  if (kind === "manager") {
    const d = s.department.get(id);
    if (!d || (one && d.manager_id === one.user_id)) return null;
    if (!s.me.full) return no("HR decides who manages a department");
    if (!one) return no("A department has one manager");
    return { ok: true, label: `Make ${who} the manager of ${d.department_name}`, ...askManager(s, d.id, one.user_id) };
  }

  if (kind === "department") {
    const d = s.department.get(id);
    if (!d) return null;
    if (one && d.manager_id === one.user_id) return s.me.full ? { ok: true, label: `Remove ${who} as manager`, ...askManager(s, d.id, null) } : null;
    const coming = people.filter((p) => s.departmentOf(p.user_id)?.id !== d.id);
    if (coming.length) {
      if (!s.me.full) return no("Only HR can bring people into a department");
      return stuck(d.id) ?? { ok: true, label: `Add ${who} to ${d.department_name}`, changes: [to.addToDepartment(d.id, coming.map((p) => p.user_id))], done: `${who} added to ${d.department_name}` };
    }
    const inTeams = people.filter((p) => s.teamOf(p.user_id));
    if (!inTeams.length) return null;
    if (!s.canManage(d.id)) return no("You can only change your own department");
    return { ok: true, label: `Take ${who} out of the team`, changes: inTeams.map((p) => to.removeFromTeam(s.teamOf(p.user_id)!.id, p.user_id)), done: `${who} ${one ? "is" : "are"} in no team now` };
  }

  // a team, or the place of its lead
  const t = s.team.get(id);
  if (!t) return null;
  if (!s.canManage(t.department_id)) return no("You can only change your own department");
  const d = s.department.get(t.department_id ?? 0);
  if (d && people.some((p) => p.user_id === d.manager_id)) return no("The manager stands above the teams");
  if (d && !s.me.full && people.some((p) => s.departmentOf(p.user_id)?.id !== d.id)) return no("HR adds new people to your department");
  const problem = d ? stuck(d.id) : null;
  if (problem) return problem;
  if (kind === "lead") {
    if (!one) return no("A team has one lead");
    if (t.lead_id === one.user_id) return null;
    return { ok: true, label: `Make ${who} the lead of ${t.team_name}`, changes: [to.updateTeam(t.id, { lead_id: one.user_id })], done: `${who} now leads ${t.team_name}` };
  }
  if (one && t.lead_id === one.user_id) return { ok: true, label: `Remove ${who} as lead`, changes: [to.updateTeam(t.id, { lead_id: null })], done: `${t.team_name} has no lead now` };
  const joining = people.filter((p) => !s.teamPeople.get(t.id)!.some((m) => m.user_id === p.user_id));
  if (!joining.length) return null;
  return { ok: true, label: `Add ${who} to ${t.team_name}`, changes: [to.addToTeam(t.id, joining.map((p) => p.user_id))], done: `${who} added to ${t.team_name}` };
}
