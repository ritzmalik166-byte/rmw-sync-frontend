"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { FaCheck, FaInfinity, FaLayerGroup, FaPen, FaPlus, FaUmbrellaBeach, FaUserCheck, FaUserPlus, FaUsers, FaXmark } from "react-icons/fa6";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard, HomeSkeleton, HomeStat } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { Spinner, Star } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { HeroButton, HeroRefresh, LeaveTypesScene, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { createLeaveType, getLeaveTypes, getPeopleWithBalance, updateLeaveType, type LeavePerson, type LeaveTypeRow } from "@/services/leaveManagement";
import AssignLeaveCard from "./AssignLeaveCard";

const TILES = [
  "from-[#8b5cf6] to-[#5a34cb]", "from-[#4aa8ff] to-[#0b62c8]", "from-[#22c98d] to-[#0b8f50]", "from-[#ffae45] to-[#f97316]", "from-[#ff7a90] to-[#d8123f]",
];
const nameOf = (row: LeaveTypeRow) => row.leave_type_name?.trim() || "Unnamed";
const initials = (name: string) => {
  const words = name.split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : name.slice(0, 2)).toUpperCase();
};

export default function ManageLeaveTypesPage() {
  const orgParam = String(useParams()?.org_id ?? "");
  const ctx = useManagementDashboardContext();
  const orgId = Number(ctx?.organization?.id ?? orgParam);
  const orgName = ctx?.organization?.org_name?.trim() || "your organization";

  const [rows, setRows] = useState<LeaveTypeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // the open form: a row to rename, or "new"
  const [form, setForm] = useState<LeaveTypeRow | "new" | null>(null);
  const [picked, setPicked] = useState("");
  const [loaded, setLoaded] = useState<{ type: string; rows: LeavePerson[]; error: string | null } | null>(null);
  const latest = useRef("");

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("You are not signed in.");
      if (!orgId) throw new Error("This organization could not be found.");
      setRows(await getLeaveTypes(token, orgId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load leave types.");
    } finally {
      setBusy(false);
    }
  }, [orgId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  // the chosen leave type: its people fill the cards and the assign form
  const current = rows?.find((r) => String(r.id) === picked) ?? rows?.[0];
  const type = current ? String(current.id) : "";
  const loadPeople = useCallback(async () => {
    latest.current = type;
    if (!type) return;
    let people: LeavePerson[] = [], problem: string | null = null;
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("You are not signed in.");
      people = await getPeopleWithBalance(token, orgId, type);
    } catch (e) {
      problem = e instanceof Error ? e.message : "Could not load the employees.";
    }
    // a slow answer for a type that is no longer chosen is ignored
    if (latest.current === type) setLoaded({ type, rows: people, error: problem });
  }, [orgId, type]);
  useEffect(() => { void Promise.resolve().then(loadPeople); }, [loadPeople]);
  const people = useMemo(() => (loaded?.type === type ? loaded.rows : []), [loaded, type]);

  if (!rows && !error) return <HomeSkeleton />;

  const list = rows ?? [];
  const problem = loaded?.type === type ? loaded.error : null;
  const ready = Boolean(type) && loaded?.type === type && !problem;
  const have = people.filter((p) => p.total !== null).length;
  const known = (v: number) => (ready ? v : "—");
  const typeName = current ? nameOf(current) : "this leave";
  const open = (what: LeaveTypeRow | "new") => { setNotice(null); setForm(what); };

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero eyebrow={<><FaUmbrellaBeach className="mr-1.5 inline text-[#ffb14d]" aria-hidden />Leave types</>}
        title={!rows ? "Leave types" : list.length ? `${plural(list.length, "kind")} of leave` : "Add your first leave type"}
        text={`Choose a leave type, then give it to people at ${orgName}.`} art={<LeaveTypesScene />}
        facts={[{ label: "Leave types", value: rows ? list.length : "—", icon: <FaLayerGroup /> }, { label: "Have it", value: known(have), icon: <FaUserCheck /> }, { label: "Unpaid leave", value: "Always on", icon: <FaInfinity /> }]}
        actions={<><HeroButton icon={<FaPlus />} onClick={() => open("new")} disabled={!orgId}>Add leave type</HeroButton><HeroRefresh busy={busy} onClick={() => { void load(); void loadPeople(); }} /></>} />

      <div className="hidden grid-cols-2 gap-[14px] lg:grid xl:grid-cols-4">
        <HomeStat tone="purple" icon={<FaLayerGroup />} art="/portal/employee/art-calendar-purple.webp" label="Leave types" value={rows ? list.length : "—"} hint="Unpaid leave is always on" />
        <HomeStat tone="blue" icon={<FaUsers />} art="/portal/employee/art-hourglass.webp" label="People" value={known(people.length)} hint="Can be given leave" />
        <HomeStat tone="green" icon={<FaUserCheck />} art="/portal/employee/art-calendar-green.webp" label="Have it" value={known(have)} hint={<span className="line-clamp-2 break-words">{typeName}</span>} />
        <HomeStat tone="orange" icon={<FaUserPlus />} art="/portal/employee/art-clock.webp" artFloating label="Do not have it" value={known(people.length - have)} hint={<span className="line-clamp-2 break-words">{typeName}</span>} />
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-2xl border border-[#bfe6cb] bg-[#e2f6e6] px-4 py-2.5 text-[14px] font-medium text-[#0a5c36]">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1 break-words">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/70"><FaXmark aria-hidden /></button>
        </p>
      ) : null}
      {error ? <ErrorNote>{error} <button type="button" onClick={() => void load()} className="ml-1 font-semibold underline">Try again</button></ErrorNote> : null}

      <div className="grid items-start gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <HomeCard className="xl:sticky xl:top-4 xl:flex xl:max-h-[calc(100dvh-2rem)] xl:flex-col" bodyClassName="xl:flex xl:min-h-0 xl:flex-1 xl:flex-col" icon={<FaLayerGroup />} iconClassName="bg-[#e4d2fb] text-[17px]! text-[#5a34cb]" title="Leave types" subtitle="Choose one to assign it">
          {list.length ? (
            <ul className="grid gap-2 sm:grid-cols-2 xl:min-h-0 xl:grid-cols-1 xl:overflow-y-auto">
              {list.map((row, i) => {
                const on = String(row.id) === type;
                return (
                  <li key={String(row.id)} className={`flex min-w-0 items-center gap-2 rounded-2xl border p-2.5 transition ${on ? "border-[#6b42e0] bg-[#f1ecff]" : "border-[#ebe2ee] bg-white/80 hover:border-[#5a34cb]/50"}`}>
                    <button type="button" aria-pressed={on} onClick={() => setPicked(String(row.id))} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-[#5a34cb]">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-[14px] font-bold text-white ${TILES[i % TILES.length]}`} aria-hidden>{initials(nameOf(row))}</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 break-words text-[14.5px] font-semibold leading-5">{nameOf(row)}</span>
                        <span className={`block text-[12.5px] leading-[18px] ${on ? "font-semibold text-[#5a34cb]" : "text-[#4a4d78]"}`}>{on ? "Selected" : "Tap to choose"}</span>
                      </span>
                    </button>
                    <button type="button" onClick={() => open(row)} aria-label={`Rename ${nameOf(row)}`} title="Rename" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[13px] text-[#5a34cb] transition hover:bg-[#5a34cb] hover:text-white"><FaPen aria-hidden /></button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#ddd3e2] bg-white/40 px-4 py-8 text-center">
              <img src="/portal/employee/art-calendar-purple.webp" alt="" className="h-[80px] w-auto" />
              <p className="mt-2 text-[15px] font-semibold">{error ? "Leave types are not available" : "No leave types yet"}</p>
              {error ? null : <p className="mt-0.5 max-w-[300px] text-[13px] leading-[18px] text-[#4a4d78]">Add one, such as Casual or Sick leave, then assign it to people here.</p>}
            </div>
          )}
        </HomeCard>

        {type ? <AssignLeaveCard key={type} orgId={orgId} type={type} typeName={typeName} all={people} ready={ready} problem={problem} reload={loadPeople} /> : null}
      </div>

      {form ? <TypeSheet key={form === "new" ? "new" : form.id} orgId={orgId} row={form === "new" ? null : form} onClose={() => setForm(null)}
        onSaved={(message, newId) => { setForm(null); setNotice(message); if (newId) setPicked(newId); void load(); }} /> : null}
    </div>
  );
}

function TypeSheet({ orgId, row, onClose, onSaved }: { orgId: number; row: LeaveTypeRow | null; onClose: () => void; onSaved: (message: string, newId?: string) => void }) {
  const [name, setName] = useState(row?.leave_type_name?.trim() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const leave_type_name = name.trim();
    if (!leave_type_name) return setError("Please enter a name.");
    const token = localStorage.getItem("token");
    if (!token) return setError("You are not signed in.");
    setSaving(true);
    setError(null);
    try {
      if (row) {
        await updateLeaveType(token, { org_id: orgId, leave_type_id: row.id, leave_type_name });
        onSaved(`Renamed to “${leave_type_name}”.`);
      } else {
        const id = (await createLeaveType(token, { org_id: orgId, leave_type_name })).data?.leave_type_id;
        onSaved(`“${leave_type_name}” was added. You can now assign it to people.`, id == null ? undefined : String(id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the leave type.");
      setSaving(false);
    }
  }

  return (
    <LeaveSheet icon={row ? <FaPen /> : <FaPlus />} title={row ? "Rename leave type" : "Add leave type"} subtitle={row ? nameOf(row) : "You can assign it to people next"} busy={saving} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={saving} onClick={onClose}>Cancel</button><button type="submit" form="leave-type-form" className={BTN.primary} disabled={saving}>{saving ? <Spinner /> : null}{row ? "Save name" : "Add leave type"}</button></>}>
      <form id="leave-type-form" onSubmit={save} className="space-y-3">
        <label className="block"><span className={LABEL}>Name<Star /></span>
          <input ref={input} className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Casual Leave" maxLength={100} required disabled={saving} /></label>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </LeaveSheet>
  );
}
