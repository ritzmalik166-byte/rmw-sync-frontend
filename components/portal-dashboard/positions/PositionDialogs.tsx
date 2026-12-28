"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { FaCheck, FaCircleNotch, FaLock, FaTrashCan } from "react-icons/fa6";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { count, dangerBtn, Dialog, Faces, PeopleField, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { roleLabel, usePositions, type Item, type Kind, type PositionChange, type PositionPerson, type Positions, type RoleItem } from "@/lib/orgPositions";

export type RunChange = (changes: PositionChange[]) => Promise<void>;
type Common = { p: Positions; busy: boolean; change: RunChange; onClose: () => void; onDone: (message: string) => void };

export const itemLabel = (kind: Kind, item: Item) => (kind === "role" ? roleLabel(item.name) : item.name);
const Hint = ({ children }: { children: ReactNode }) => <p className="mt-1.5 text-[11.5px] leading-[18px] text-[#4a4d78]">{children}</p>;

/** Runs the change, then closes; a problem stays readable inside the popup. */
function useSubmit({ change, onDone }: Pick<Common, "change" | "onDone">) {
  const [error, setError] = useState<string | null>(null);
  const run = async (changes: PositionChange[], message: string) => {
    setError(null);
    try {
      await change(changes);
      onDone(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  };
  return { error, run };
}

const Footer = ({ busy, onClose, form, disabled, label, danger }: { busy: boolean; onClose: () => void; form: string; disabled?: boolean; label: string; danger?: boolean }) => (
  <>
    <button type="button" className={plainBtn} disabled={busy} onClick={onClose}>Cancel</button>
    <button type="submit" form={form} className={danger ? dangerBtn : primaryBtn} disabled={busy || disabled}>{busy ? <FaCircleNotch className="animate-spin" aria-hidden /> : danger ? <FaTrashCan aria-hidden /> : <FaCheck aria-hidden />}{label}</button>
  </>
);

/** Create a role or designation (and give it to people straight away), rename one, or add people to it. */
export function ItemDialog({ kind, item, mode, p, busy, change, onClose, onDone }: Common & { kind: Kind; item?: Item; mode: "create" | "rename" | "people" }) {
  const id = useId();
  const [name, setName] = useState(item ? itemLabel(kind, item) : "");
  const [people, setPeople] = useState<number[]>([]);
  const { error, run } = useSubmit({ change, onDone });
  const label = item ? itemLabel(kind, item) : name.trim();
  const holders = new Set(item ? p.holders(kind, item.id).map((x) => x.user_id) : []);
  const choices = p.people.filter((x) => !holders.has(x.user_id)).map((x) => ({
    person: x, note: `${roleLabel(p.role.get(x.role_id ?? 0)?.name)} · ${x.designation || "No designation"}`, blocked: kind === "role" ? p.roleLock(x) ?? undefined : undefined,
  }));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === "create") void run([{ method: "POST", path: `${kind}s`, body: { name, user_ids: people } }], `${label} was created${people.length ? ` and given to ${count(people.length, "person", "people")}` : ""}.`);
    else if (mode === "rename") void run([{ method: "PATCH", path: `${kind}s/${item!.id}`, body: { name } }], `Renamed to ${name.trim()}.`);
    else void run([{ method: "PATCH", path: "people", body: { user_ids: people, [`${kind}_id`]: item!.id } }], `${count(people.length, "person is", "people are")} now ${label}.`);
  }
  const title = mode === "create" ? `New ${kind}` : mode === "rename" ? `Rename ${kind}` : `Add people to ${label}`;
  const subtitle = mode === "rename" ? `${count(holders.size, "person sees", "people see")} the new name straight away` : kind === "role" ? "A role decides what a person can open" : "A designation is the job title people see";
  return (
    <Dialog title={title} subtitle={subtitle} onClose={() => !busy && onClose()}
      footer={<Footer busy={busy} onClose={onClose} form={id} label={mode === "create" ? `Create ${kind}` : mode === "rename" ? "Save name" : "Add people"} disabled={mode === "people" ? !people.length : name.trim().length < 2 || (mode === "rename" && name.trim() === (item && itemLabel(kind, item)))} />}>
      <form id={id} onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {mode !== "people" ? (
          <div>
            <label htmlFor={`${id}-name`} className={LABEL}>Name</label>
            <input id={`${id}-name`} data-autofocus value={name} onChange={(e) => setName(e.target.value)} maxLength={kind === "role" ? 60 : 100} autoComplete="off" placeholder={kind === "role" ? "Team lead" : "SEO Executive"} className={FIELD} />
            {kind === "role" ? <Hint>A new role opens nothing by itself. Give its people features in Feature Access.</Hint> : null}
          </div>
        ) : null}
        {mode === "people" || (mode === "create" && p.me.update) ? (
          <PeopleField label={mode === "create" ? "Give it to (optional)" : "People"} choices={choices} value={people} onChange={setPeople} empty="No one chosen" />
        ) : null}
      </form>
    </Dialog>
  );
}

/** Deleting something people hold asks what they get instead. */
export function DeleteDialog({ kind, item, p, busy, change, onClose, onDone }: Common & { kind: Kind; item: Item }) {
  const id = useId();
  const [target, setTarget] = useState("");
  const { error, run } = useSubmit({ change, onDone });
  const holders = p.holders(kind, item.id), label = itemLabel(kind, item), inactive = item.hidden_holders ?? 0, total = holders.length + inactive;
  const others = (kind === "role" ? p.roles.filter((r) => r.can_give) : p.designations).filter((x) => x.id !== item.id);
  return (
    <Dialog title={`Delete ${label}?`} subtitle={total ? `${count(total, "person has", "people have")} this ${kind}` : `Nobody has this ${kind}`} onClose={() => !busy && onClose()}
      footer={<Footer busy={busy} onClose={onClose} form={id} label={`Delete ${kind}`} danger disabled={kind === "role" && total > 0 && !target} />}>
      <form id={id} className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run([{ method: "DELETE", path: `${kind}s/${item.id}`, body: { move_to: Number(target) || undefined } }], `${label} was deleted.`); }}>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {total ? (
          <>
            {holders.length ? <Faces people={holders} max={8} /> : null}
            {inactive ? <Hint>{count(inactive, "inactive person has", "inactive people have")} it too and will be moved as well.</Hint> : null}
            <div>
              <label htmlFor={`${id}-to`} className={LABEL}>Give them instead</label>
              <select id={`${id}-to`} className={FIELD} value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="">{kind === "role" ? "Choose a role" : "No designation"}</option>
                {others.map((o) => <option key={o.id} value={o.id}>{itemLabel(kind, o)}</option>)}
              </select>
              {kind === "role" ? <Hint>Everyone needs a role to sign in.</Hint> : null}
            </div>
          </>
        ) : <p className="text-[13px] leading-[21px]">This cannot be undone.</p>}
      </form>
    </Dialog>
  );
}

const KEEP = "keep", NONE = "none", NEW = "new";

/** The role and designation of one person, or of several at once. */
export function AssignDialog({ people, p, busy, change, onClose, onDone }: Common & { people: PositionPerson[] }) {
  const id = useId();
  const one = people.length === 1 ? people[0] : null;
  const firstRole = one?.role_id ? String(one.role_id) : KEEP, firstDesignation = one ? (one.designation_id ? String(one.designation_id) : NONE) : KEEP;
  const [role, setRole] = useState(firstRole);
  const [designation, setDesignation] = useState(firstDesignation);
  const [name, setName] = useState("");
  const { error, run } = useSubmit({ change, onDone });
  const lockedPeople = people.filter((x) => p.roleLock(x));
  const lock = one ? p.roleLock(one) : lockedPeople.length ? `The role of ${lockedPeople.map((x) => x.user_name).slice(0, 2).join(", ")}${lockedPeople.length > 2 ? ` and ${lockedPeople.length - 2} more` : ""} cannot be changed here.` : null;
  const picked: RoleItem | undefined = p.role.get(Number(role));
  const roleChanged = role !== firstRole && role !== KEEP, designationChanged = designation !== firstDesignation && designation !== KEEP;
  const ready = (roleChanged || designationChanged) && (designation !== NEW || name.trim().length >= 2);

  function submit(e: FormEvent) {
    e.preventDefault();
    const user_ids = people.map((x) => x.user_id);
    const body = { ...(roleChanged ? { role_id: Number(role) } : {}), ...(designationChanged && designation !== NEW ? { designation_id: designation === NONE ? null : Number(designation) } : {}) };
    const changes: PositionChange[] = [];
    if (Object.keys(body).length) changes.push({ method: "PATCH", path: "people", body: { user_ids, ...body } });
    if (designation === NEW) changes.push({ method: "POST", path: "designations", body: { name, user_ids } });
    void run(changes, `${one ? one.user_name : count(people.length, "person", "people")} updated.`);
  }
  return (
    <Dialog title={one ? one.user_name : count(people.length, "person", "people")} subtitle="Role and designation" onClose={() => !busy && onClose()} footer={<Footer busy={busy} onClose={onClose} form={id} label="Save" disabled={!ready} />}>
      <form id={id} onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {one ? null : <Faces people={people} max={8} />}
        <div>
          <label htmlFor={`${id}-role`} className={LABEL}>Role</label>
          <select id={`${id}-role`} className={FIELD} value={role} disabled={Boolean(lock)} onChange={(e) => setRole(e.target.value)}>
            {firstRole === KEEP ? <option value={KEEP}>{one ? "No role" : "Keep as it is"}</option> : null}
            {p.roles.filter((r) => r.can_give || String(r.id) === firstRole).map((r) => <option key={r.id} value={r.id}>{roleLabel(r.name)}</option>)}
          </select>
          {lock ? <Hint><FaLock className="mr-1.5 inline text-[11px]" aria-hidden />{lock}</Hint>
            : roleChanged && picked ? <Hint>{picked.opens_dashboard ? "Opens the management dashboard." : "Does not open the management dashboard by itself."} It applies the next time they sign in.</Hint> : null}
        </div>
        <div>
          <label htmlFor={`${id}-designation`} className={LABEL}>Designation</label>
          <select id={`${id}-designation`} className={FIELD} value={designation} onChange={(e) => setDesignation(e.target.value)}>
            {one ? null : <option value={KEEP}>Keep as it is</option>}
            <option value={NONE}>No designation</option>
            {p.designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            {p.me.create ? <option value={NEW}>+ New designation…</option> : null}
          </select>
        </div>
        {designation === NEW ? (
          <div><label htmlFor={`${id}-new`} className={LABEL}>New designation</label><input id={`${id}-new`} autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="off" placeholder="SEO Executive" className={FIELD} /></div>
        ) : null}
      </form>
    </Dialog>
  );
}

/** The same popup from the Employees page, which does not have the lists loaded yet. */
export function PersonPositionDialog({ orgId, userId, name, onClose, onDone }: { orgId: string; userId: number; name: string; onClose: () => void; onDone: (message: string) => void }) {
  const { positions: p, error, change, busy } = usePositions(orgId);
  const person = p?.people.find((x) => x.user_id === userId);
  if (p && person && p.me.update) return <AssignDialog people={[person]} p={p} busy={busy} change={change} onClose={onClose} onDone={onDone} />;
  const problem = error ?? (p ? (person ? "You do not have permission to change roles and designations." : "This person is no longer active.") : null);
  return (
    <Dialog title={name} subtitle="Role and designation" onClose={onClose}>
      {problem ? <ErrorNote>{problem}</ErrorNote> : <div className="space-y-4" aria-busy="true" aria-label="Loading">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-[#efe8f3]" />)}</div>}
    </Dialog>
  );
}
