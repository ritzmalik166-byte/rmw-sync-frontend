import type { TaskAssigner } from "@/lib/employeePortal";

export type MapPerson = TaskAssigner;
/** /api/employee-portal/team-map */
export type TeamMapData = {
  people: MapPerson[];
  departments: { id: number; department_name: string; manager_id: number | null }[];
  department_members: { user_id: number; department_id: number }[];
  teams: { id: number; team_name: string; lead_id: number | null; department_id: number | null }[];
  memberships: { user_id: number; team_id: number }[];
};

export type MapNode = {
  id: string; kind: "root" | "lead" | "person" | "group";
  person?: MapPerson; label: string; note: string; tone: number;
  x: number; y: number; w: number; h: number;
  parent?: MapNode;
  /** People with nobody below them, drawn as a block of columns. */
  leaves: MapNode[]; cols: number;
  /** Everything with its own branch below it. */
  kids: MapNode[];
};
export type TeamTree = { root: MapNode; nodes: MapNode[]; byUser: Map<number, MapNode>; width: number; height: number };

/** "employee" to "Employee", and short forms such as "hr" to "HR". */
export const titleCase = (s: string) => (s.length <= 3 ? s.toUpperCase() : s[0].toUpperCase() + s.slice(1));

export const personNote = (p: MapPerson) => {
  const role = p.designation || p.role_name;
  return role ? titleCase(role) : "Team member";
};

const SIZE = { root: [252, 80], lead: [226, 68], person: [208, 62], group: [226, 46] } as const;
const COL_GAP = 40, ROW_GAP = 16, BRANCH_GAP = 84, KID_GAP = 72;

/**
 * Owner at the top, then the departments: manager, teams, team leads and members. Teams that belong to no department
 * follow with their lead above them, and everybody else is collected at the end, so nobody is missing from the map.
 * Everyone appears exactly once. `narrow` makes tall, thin branches for phones.
 */
export function buildTeamTree({ people, departments = [], department_members = [], teams, memberships }: TeamMapData, narrow = false): TeamTree {
  const byId = new Map(people.map((p) => [p.user_id, p]));
  const byUser = new Map<number, MapNode>();
  const nodes: MapNode[] = [];
  const node = (kind: MapNode["kind"], label: string, note: string, tone: number, parent?: MapNode, person?: MapPerson): MapNode => {
    const [w, h] = SIZE[kind];
    const n: MapNode = { id: person ? `u${person.user_id}` : `g${nodes.length}`, kind, label, note, tone, person, parent, x: 0, y: 0, w, h, leaves: [], cols: 1, kids: [] };
    nodes.push(n);
    if (person) byUser.set(person.user_id, n);
    return n;
  };
  const activeTeams = teams.filter((t) => !t.department_id && memberships.some((m) => m.team_id === t.id && byId.has(m.user_id)));
  const isLead = (id: number) => activeTeams.some((t) => t.lead_id === id);
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  let tone = 0;

  const drawn = new Set<number>();
  const addTeams = (parent: MapNode, list: TeamMapData["teams"]) => {
    for (const team of list) {
      drawn.add(team.id);
      const ids = memberships.filter((m) => m.team_id === team.id && m.user_id !== team.lead_id && byId.has(m.user_id)).map((m) => m.user_id);
      const group = node("group", team.team_name, count(ids.length, "member"), tone++ % 5, parent);
      parent.kids.push(group);
      for (const id of ids) if (!byUser.has(id)) addPerson(group, byId.get(id)!);
    }
  };
  const addPerson = (parent: MapNode, p: MapPerson) => {
    const lead = isLead(p.user_id);
    const n = node(lead ? "lead" : "person", p.user_name, personNote(p), parent.tone, parent, p);
    if (!lead) return void parent.leaves.push(n);
    parent.kids.push(n);
    addTeams(n, activeTeams.filter((t) => t.lead_id === p.user_id));
  };

  const owner = people.find((p) => p.is_owner);
  const root = owner ? node("root", owner.user_name, "Organization owner", 0, undefined, owner) : node("group", "Everyone", count(people.length, "person").replace("persons", "people"), 0);
  const departmentOf = new Map(department_members.map((m) => [m.user_id, m.department_id]));
  for (const d of departments) {
    const all = people.filter((p) => departmentOf.get(p.user_id) === d.id), manager = d.manager_id ? byId.get(d.manager_id) : undefined;
    // somebody who manages two departments stands in their own one; the other only names them
    const here = manager && !byUser.has(manager.user_id) && departmentOf.get(manager.user_id) === d.id;
    const group = node("group", d.department_name, manager && !here ? `Managed by ${manager.user_name}` : count(all.length, "person").replace("persons", "people"), tone++ % 5, root);
    root.kids.push(group);
    const top = here ? node("lead", manager.user_name, "Manager", group.tone, group, manager) : group;
    if (here) group.kids.push(top);
    for (const team of teams.filter((t) => t.department_id === d.id)) {
      const members = memberships.flatMap((m) => (m.team_id === team.id && !byUser.has(m.user_id) ? byId.get(m.user_id) ?? [] : []));
      const box = node("group", team.team_name, count(members.length, "member"), group.tone, top);
      top.kids.push(box);
      const lead = members.find((p) => p.user_id === team.lead_id), above = lead ? node("lead", lead.user_name, "Team lead", group.tone, box, lead) : box;
      if (lead) box.kids.push(above);
      for (const p of members) if (p !== lead) above.leaves.push(node("person", p.user_name, personNote(p), group.tone, above, p));
    }
    for (const p of all) if (!byUser.has(p.user_id)) top.leaves.push(node("person", p.user_name, personNote(p), group.tone, top, p));
  }
  // Leads nobody else leads come first; the second pass catches teams that lead each other in a circle.
  const ledByOther = (id: number) => memberships.some((m) => m.user_id === id && activeTeams.some((t) => t.id === m.team_id && t.lead_id !== id && t.lead_id !== null && byId.has(t.lead_id)));
  addTeams(root, activeTeams.filter((t) => t.lead_id === null || t.lead_id === owner?.user_id || !byId.has(t.lead_id)));
  for (const pass of [true, false]) {
    for (const t of activeTeams) {
      const lead = byId.get(t.lead_id ?? 0);
      if (lead && !byUser.has(lead.user_id) && !(pass && ledByOther(lead.user_id))) addPerson(root, lead);
    }
  }
  // the lead already stands in a department
  addTeams(root, activeTeams.filter((t) => !drawn.has(t.id)));
  const rest = people.filter((p) => !byUser.has(p.user_id));
  if (rest.length) {
    const byDepartment = new Set(rest.map((p) => p.department_name)).size > 1;
    const groups = new Map<string, MapPerson[]>();
    for (const p of rest) {
      const key = (byDepartment ? p.department_name : p.role_name) || "Others";
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    for (const [key, list] of [...groups].sort((a, b) => a[1].length - b[1].length)) {
      const group = node("group", titleCase(key), `${list.length} not in a ${departments.length ? "department" : "team"} yet`, 5, root);
      root.kids.push(group);
      for (const p of list) addPerson(group, p);
    }
  }

  // Each branch gets its own full-width box, so branches can never overlap however uneven the teams are.
  const blockW = (n: MapNode) => (n.leaves.length ? n.cols * (SIZE.person[0] + COL_GAP) : 0);
  const spans = new Map<MapNode, number>();
  const measure = (n: MapNode): number => {
    n.cols = n.leaves.length <= 5 ? 1 : Math.ceil(Math.sqrt(n.leaves.length * (narrow ? 0.12 : 0.55)));
    const parts = [blockW(n), ...n.kids.map(measure)].filter(Boolean);
    const span = Math.max(n.w, parts.reduce((s, w) => s + w, 0) + KID_GAP * Math.max(0, parts.length - 1));
    spans.set(n, span);
    return span;
  };
  let height = 0;
  const place = (n: MapNode, left: number, top: number) => {
    const span = spans.get(n)!;
    n.x = left + (span - n.w) / 2;
    n.y = top;
    height = Math.max(height, top + n.h);
    const parts = [blockW(n), ...n.kids.map((k) => spans.get(k)!)].filter(Boolean);
    let cursor = left + (span - parts.reduce((s, w) => s + w, 0) - KID_GAP * Math.max(0, parts.length - 1)) / 2;
    const below = top + n.h + BRANCH_GAP;
    n.leaves.forEach((leaf, i) => {
      leaf.x = cursor + COL_GAP / 2 + (i % n.cols) * (leaf.w + COL_GAP);
      leaf.y = below + Math.floor(i / n.cols) * (leaf.h + ROW_GAP);
      height = Math.max(height, leaf.y + leaf.h);
    });
    if (n.leaves.length) cursor += blockW(n) + KID_GAP;
    for (const k of n.kids) {
      place(k, cursor, below);
      cursor += spans.get(k)! + KID_GAP;
    }
  };
  const width = measure(root);
  place(root, 0, 0);
  return { root, nodes, byUser, width, height };
}
