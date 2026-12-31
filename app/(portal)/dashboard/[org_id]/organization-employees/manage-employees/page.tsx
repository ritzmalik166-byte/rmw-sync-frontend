"use client";

import { EmptyIcon } from "@/components/portal-dashboard/kit";
import { UsersRound } from "lucide-react";
import { buttonCls } from "@/components/portal-dashboard/kit";
import { HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FaBoxOpen, FaCalendarCheck, FaCalendarDays, FaCalendarPlus, FaCheck, FaCommentDots, FaEllipsis, FaEnvelope, FaFileArrowUp, FaFileCircleQuestion, FaFileExcel, FaIdBadge, FaPhone, FaTableCellsLarge, FaTableList, FaTicket, FaUserCheck, FaUserPen, FaUserPlus, FaUserShield, FaUserXmark, FaUsers, FaXmark } from "react-icons/fa6";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssignAssetsForm, DocumentsForm, EditPersonForm, roleName, ScheduleLeaveForm } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import AskDocumentsForm from "@/components/portal-dashboard/documents/AskDocumentsForm";
import ExportInformationForm from "@/components/portal-dashboard/employees/manage/ExportInformationForm";
import { SearchBox, type Person } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { PersonPositionDialog } from "@/components/portal-dashboard/positions/PositionDialogs";
import TicketsForm from "@/components/portal-dashboard/employees/manage/TicketsForm";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { clearManageOrgUsersCache, readManageOrgUsersCache, shouldRefreshManageOrgUsersCache, writeManageOrgUsersCache } from "@/lib/employeeManagementCache";
import { fmtDate } from "@/lib/employeePortal";
import { dedupeOrgUserRows, getAllOrgUsers, isWorkingUser, type OrgUserRow } from "@/services/adminUser";

type Group = "active" | "inactive" | "management";
type FormKind = "edit" | "role" | "documents" | "leave" | "assets" | "tickets" | "export" | "ask";

const PAGE = 24;
const VIEW_KEY = "manage-employees-view";

const isOff = (v: unknown) => v === false || v === 0 || v === "0" || String(v).toLowerCase() === "false";
const isManagement = (role: string) => /^(admin|hr)$|manager|manger|lead|head/.test(role);

function toPerson(row: OrgUserRow): Person {
  const role = String(row.role_name ?? row.user_role_name ?? "").trim().toLowerCase();
  const action = String(row.exit_process_action_type ?? "").trim(), status = String(row.exit_process_application_status ?? "").trim();
  const phone = String(row.user_phone ?? "").trim();
  return {
    id: String(row.id ?? ""), key: row.org_member_id != null ? `m-${row.org_member_id}` : `u-${row.id}`,
    name: String(row.user_name ?? "").trim() || "Unknown", code: String(row.emp_code ?? "").trim() || "No code", role: roleName(role),
    email: String(row.user_email ?? "").trim(), phone: phone.replace(/[^\d+]/g, "").length >= 6 ? phone : "",
    joined: row.created_at ? fmtDate(String(row.created_at), { day: "numeric", month: "short", year: "numeric" }) : "—",
    image: String((row as { user_image?: unknown }).user_image ?? "").trim() || null,
    active: isWorkingUser(row), management: isManagement(role), left: isOff(row.is_active),
    lastSeen: row.last_attendance ? fmtDate(String(row.last_attendance), { day: "numeric", month: "short", year: "numeric" }) : null,
    leaving: action && status ? `${roleName(action)} · ${roleName(status)}` : null,
  };
}

const inside = (g: Group, p: Person) => p.active === (g !== "inactive") && (g !== "management" || p.management);

const TILES = [
  { id: "active", label: "Active", hint: "Punched in since 1 Nov", icon: <FaUserCheck />, card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-success" },
  { id: "inactive", label: "Inactive", hint: "No punch since 1 Nov", icon: <FaUserXmark />, card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-absent" },
  { id: "management", label: "Management", hint: "Admin, HR, managers", icon: <FaUserShield />, card: "bg-white border-hr-line shadow-[0_1px_2px_rgba(16,24,40,.05)]", tone: "bg-hr-primary" },
] as const satisfies { id: Group; label: string; hint: string; icon: ReactNode; card: string; tone: string }[];

function StatusBadge({ person }: { person: Person }) {
  const [label, cls, dot] = person.left ? ["Left", "bg-hr-absent-soft text-hr-absent-ink", "bg-hr-absent"] : person.leaving ? ["Leaving", "bg-hr-late-soft text-hr-late-ink", "bg-hr-late"] : !person.active ? ["Inactive", "bg-hr-fill text-hr-muted", "bg-hr-muted"] : ["Active", "bg-hr-success-soft text-hr-success-ink", "bg-hr-success"];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold ${cls}`}><span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />{label}</span>;
}

const RoleBadge = ({ role }: { role: string }) => <span className="inline-flex min-h-6 min-w-0 items-center rounded-lg bg-hr-half-soft px-2 text-[11.5px] font-semibold text-hr-primary"><span className="truncate">{role}</span></span>;

export default function ManageEmployeesPage() {
  const params = useParams();
  const ctx = useManagementDashboardContext();
  const { navSections } = useManagementShell();
  const orgParam = String(params?.org_id ?? "");
  const orgId = Number(ctx?.organization?.id ?? orgParam);
  const base = `/dashboard/${orgParam}`;
  const can = (path: string) => navSections.some((s) => [s.path, ...s.children.map((c) => c.path)].includes(base + path));

  const [rows, setRows] = useState<OrgUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState<Group>("active");
  const [role, setRole] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [view, setView] = useState<"cards" | "table">("cards");
  const [menu, setMenu] = useState<string | null>(null);
  const [form, setForm] = useState<{ kind: FormKind; id: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    const token = localStorage.getItem("token");
    if (!token) { setLoading(false); setError("You are not signed in."); return; }
    const cached = force ? null : readManageOrgUsersCache(orgId);
    if (force) clearManageOrgUsersCache(orgId);
    if (cached) {
      setRows(dedupeOrgUserRows(cached));
      setLoading(false);
      if (!shouldRefreshManageOrgUsersCache(orgId)) return;
    } else setLoading(true);
    try {
      const fresh = dedupeOrgUserRows(await getAllOrgUsers(token));
      setRows(fresh);
      writeManageOrgUsersCache(orgId, fresh);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the employees.");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (localStorage.getItem(VIEW_KEY) === "table") setView("table");
      if (new URLSearchParams(window.location.search).has("ask")) setForm({ kind: "ask", id: "" });
      void load();
    }, 0);
    return () => window.clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest("[data-person-menu],[role=dialog]")) setMenu(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [menu]);

  const people = useMemo(() => rows.map(toPerson).sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)), [rows]);
  const count = (g: Group) => people.filter((p) => inside(g, p)).length;
  const working = count("active");
  const inGroup = useMemo(() => people.filter((p) => inside(group, p)), [people, group]);
  const roles = useMemo(() => [...new Set(inGroup.map((p) => p.role))].sort(), [inGroup]);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inGroup.filter((p) => (!role || p.role === role) && (!q || `${p.name} ${p.code} ${p.email} ${p.role} ${p.phone}`.toLowerCase().includes(q)));
  }, [inGroup, role, query]);
  const shown = found.slice(0, limit);
  const first = loading && !people.length;

  const choose = (g: Group) => { setGroup(g); setRole(""); setLimit(PAGE); setMenu(null); };
  const changeView = (v: "cards" | "table") => { setView(v); setMenu(null); localStorage.setItem(VIEW_KEY, v); };
  const open = (kind: FormKind, id = "") => { setMenu(null); setNotice(null); setForm({ kind, id }); };
  const close = () => setForm(null);
  const done = (message: string, reload = false) => {
    setForm(null);
    setNotice(message);
    if (reload) void load(true);
  };

  const profileHref = (p: Person) => `${base}/organization-employees/manage-employees/get-employee?user_id=${encodeURIComponent(p.id)}`;
  const attendanceHref = (p: Person) => `${base}/attendance-management/manage-attendance/0?employee_id=${encodeURIComponent(p.id)}`;
  const chatHref = (p: Person) => `${base}/sync-connection?user=${encodeURIComponent(p.id)}`;
  const seesAttendance = can("/attendance-management/manage-attendance");

  const actions = (p: Person) => {
    const locked = p.left || Boolean(p.leaving);
    return ([
      { kind: "edit", label: "Edit details", icon: <FaUserPen />, off: locked }, { kind: "role", label: "Role & designation", icon: <FaUserShield />, off: locked || !p.active || !can("/organization-employees/roles-designations") },
      { kind: "documents", label: "Add documents", icon: <FaFileArrowUp /> }, { kind: "ask", label: "Ask for documents", icon: <FaFileCircleQuestion />, off: p.left }, { kind: "leave", label: "Schedule leave", icon: <FaCalendarPlus /> }, { kind: "assets", label: "Assign assets", icon: <FaBoxOpen /> },
    ] as { kind: FormKind; label: string; icon: ReactNode; off?: boolean }[]).filter((a) => !a.off);
  };
  const actionList = (p: Person) => actions(p).map((a) => (
    <button key={a.kind} type="button" role="menuitem" onClick={() => open(a.kind, p.id)} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition hover:bg-hr-fill max-lg:py-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-half-soft text-[13px] text-hr-primary" aria-hidden>{a.icon}</span>{a.label}
    </button>
  ));
  const moreButton = (p: Person) => (
    <div className="relative shrink-0" data-person-menu>
      <button type="button" aria-haspopup="menu" aria-expanded={menu === p.key} aria-label={`More for ${p.name}`} onClick={() => setMenu(menu === p.key ? null : p.key)}
        className={`flex h-8 w-8 items-center justify-center rounded-full transition ${menu === p.key ? "bg-hr-primary text-white" : "text-hr-muted hover:bg-hr-half-soft hover:text-hr-primary"}`}><FaEllipsis aria-hidden /></button>
      {menu === p.key ? <div role="menu" aria-label={`Actions for ${p.name}`} className="hrms-popup absolute right-0 top-full z-30 mt-1.5 hidden w-[218px] p-1.5 lg:block">{actionList(p)}</div> : null}
    </div>
  );

  const linkBtn = "flex h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-hr-fill px-1 text-[11.5px] font-semibold leading-4 text-hr-primary transition hover:bg-hr-primary hover:text-white";
  const card = (p: Person) => (
    <li key={p.key} className={`relative flex min-w-0 flex-col rounded-xl border bg-white p-3.5 transition hover:border-hr-primary/45 ${menu === p.key ? "z-20 border-hr-primary/45" : "border-hr-line"}`}>
      <div className="flex items-start gap-3">
        <Link href={profileHref(p)} tabIndex={-1} aria-hidden><UserAvatar name={p.name} image={p.image} className="h-[48px] w-[48px] rounded-xl text-[19.5px]" /></Link>
        <div className="min-w-0 flex-1">
          <Link href={profileHref(p)} title={p.name} className="block truncate text-[14px] font-semibold leading-6 hover:text-hr-primary">{p.name}</Link>
          <p className="text-[11.5px] leading-[18px] text-hr-muted">{p.code}</p>
        </div>
        {moreButton(p)}
      </div>
      <div className="mt-2.5 flex min-w-0 items-center gap-1.5"><RoleBadge role={p.role} /><StatusBadge person={p} /></div>
      <ul className="mb-3 mt-3 space-y-1.5 border-t border-hr-line pt-3 text-[12px] leading-5 text-hr-ink">
        <li className="flex min-w-0 items-center gap-2.5"><FaEnvelope className="shrink-0 text-[12px] text-hr-primary" aria-label="Email" />{p.email ? <a href={`mailto:${p.email}`} className="truncate hover:text-hr-primary hover:underline">{p.email}</a> : <span className="text-hr-muted">No email</span>}</li>
        <li className="flex min-w-0 items-center gap-2.5"><FaPhone className="shrink-0 text-[12px] text-hr-primary" aria-label="Phone" />{p.phone ? <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="truncate hover:text-hr-primary hover:underline">{p.phone}</a> : <span className="text-hr-muted">No phone</span>}</li>
        <li className="flex min-w-0 items-center gap-2.5"><FaCalendarDays className="shrink-0 text-[12px] text-hr-primary" aria-hidden /><span className="truncate">{p.leaving ?? (p.active ? `Added ${p.joined}` : p.lastSeen ? `Last attendance ${p.lastSeen}` : "No attendance yet")}</span></li>
      </ul>
      <div className="mt-auto grid auto-cols-fr grid-flow-col gap-1.5">
        <Link href={profileHref(p)} className={linkBtn}><FaIdBadge className="shrink-0 text-[13.5px]" aria-hidden /> Profile</Link>
        {seesAttendance ? <Link href={attendanceHref(p)} className={linkBtn} title="Attendance" aria-label={`Attendance of ${p.name}`}><FaCalendarCheck className="shrink-0 text-[13.5px]" aria-hidden /> Attendance</Link> : null}
        <Link href={chatHref(p)} className={linkBtn} aria-label={`Message ${p.name}`}><FaCommentDots className="shrink-0 text-[13.5px]" aria-hidden /> Chat</Link>
      </div>
    </li>
  );

  const iconBtn = "flex h-8 w-8 items-center justify-center rounded-full text-hr-muted transition hover:bg-hr-half-soft hover:text-hr-primary";
  const table = (
    <div className="hidden rounded-xl border border-hr-line bg-white lg:block">
      <table className="w-full table-fixed text-left text-[12.5px]">
        <thead className="text-[11.5px] text-hr-muted"><tr className="border-b border-hr-line *:px-4 *:py-3 *:font-semibold"><th className="w-[29%]">Name</th><th className="w-[16%]">Role</th><th>Contact</th><th className="w-[11%]">Status</th><th className="w-[158px]"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody className="divide-y divide-hr-line">
          {shown.map((p) => (
            <tr key={p.key} className="transition *:px-4 *:py-2.5 hover:bg-hr-subtle">
              <td><span className="flex min-w-0 items-center gap-3"><UserAvatar name={p.name} image={p.image} className="h-9 w-9 rounded-xl text-[15px]" /><span className="min-w-0"><Link href={profileHref(p)} title={p.name} className="block truncate font-semibold hover:text-hr-primary">{p.name}</Link><span className="block truncate text-[11.5px] text-hr-muted">{p.code}</span></span></span></td>
              <td><RoleBadge role={p.role} /></td>
              <td><span className="block truncate" title={p.email}>{p.email || "No email"}</span><span className="block truncate text-[11.5px] text-hr-muted">{p.phone || "No phone"}</span></td>
              <td><StatusBadge person={p} />{p.active ? null : <span className="mt-1 block truncate text-[11.5px] text-hr-muted">{p.lastSeen ?? "No attendance"}</span>}</td>
              <td><span className="flex justify-end gap-0.5">{seesAttendance ? <Link href={attendanceHref(p)} className={iconBtn} title="Attendance" aria-label={`Attendance of ${p.name}`}><FaCalendarCheck aria-hidden /></Link> : null}<Link href={chatHref(p)} className={iconBtn} title="Message" aria-label={`Message ${p.name}`}><FaCommentDots aria-hidden /></Link>{moreButton(p)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const target = form ? people.find((p) => p.id === form.id) : undefined;
  const targetRow = target ? rows.find((r) => String(r.id) === target.id) : undefined;
  const common = target ? { orgId, person: target, onClose: close, onDone: done } : null;
  const menuPerson = menu ? people.find((p) => p.key === menu) : undefined;

  return (
    <div className="space-y-[14px] pb-2 text-hr-ink">
      <PageHero title={first ? "Your team" : `${working} active ${working === 1 ? "person" : "people"} in your team`} text="Find anyone, open their profile, or give them a role, leave, assets and tickets."
        actions={<>
          {can("/organization-employees/employee-onboarding") ? <Link href={`${base}/organization-employees/employee-onboarding`} className={buttonCls("primary", "max-md:flex-1")}><FaUserPlus aria-hidden /> Add employee</Link> : null}
          <button type="button" disabled={!people.length} onClick={() => open("tickets")} className={buttonCls("secondary", "max-md:flex-1")}><FaTicket aria-hidden /> Tickets</button>
          <button type="button" disabled={!people.length} onClick={() => open("export")} className={buttonCls("secondary", "max-md:flex-1")}><FaFileExcel aria-hidden /> Export information</button>
          <Link href={`${base}/organization-employees/manage-employees/document-requests`} className={buttonCls("secondary", "max-md:flex-1")}><FaFileCircleQuestion aria-hidden /> Document requests</Link>
          <HeroRefresh busy={loading} onClick={() => void load(true)} />
        </>} />

      <div role="group" aria-label="Show" className="grid grid-cols-3 gap-2 sm:gap-[14px]">
        {TILES.map((t) => (
          <button key={t.id} type="button" aria-pressed={group === t.id} onClick={() => choose(t.id)}
            className={`relative flex min-w-0 items-center gap-3 rounded-xl border p-3 max-sm:flex-col max-sm:items-start max-sm:gap-1.5 text-left transition sm:p-4 ${t.card} ${group === t.id ? "!border-hr-primary ring-1 ring-hr-primary" : ""}`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] text-white sm:h-10 sm:w-10 sm:text-[17.5px] ${t.tone}`} aria-hidden>{t.icon}</span>
            <span className="min-w-0">
              <span className="block text-[20px] font-semibold leading-7 tabular-nums sm:text-[22.5px] sm:leading-8">{first ? "–" : count(t.id)}</span>
              <span className="block text-[12.5px] font-semibold leading-[18px]">{t.label}</span>
              <span className="hidden truncate text-[11.5px] leading-[18px] text-hr-text sm:block lg:hidden xl:block">{t.hint}</span>
            </span>
            {group === t.id ? <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-hr-primary text-[11px] text-white" aria-hidden><FaCheck /></span> : null}
          </button>
        ))}
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-3 text-[13px] font-medium text-hr-success-ink">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white"><FaXmark aria-hidden /></button>
        </p>
      ) : null}
      {error ? <div className="flex flex-wrap items-center gap-2.5 *:first:flex-1"><ErrorNote>{error}</ErrorNote><button type="button" className={BTN.plain} onClick={() => void load(true)}>Try again</button></div> : null}

      {form?.kind === "tickets" ? <TicketsForm orgId={orgId} people={people.filter((p) => p.active && !p.leaving)} onClose={close} onDone={done} /> : null}
      {form?.kind === "ask" && people.length ? <AskDocumentsForm key={`ask-${form.id}`} orgId={orgId} people={people.filter((p) => !p.left)} first={form.id} onClose={close} onDone={done} /> : null}
      {form?.kind === "export" ? <ExportInformationForm orgId={orgId} people={people} onClose={close} onDone={done} /> : null}
      {common && targetRow && form?.kind === "edit" ? <EditPersonForm key={form.id} {...common} row={targetRow} /> : null}
      {target && form?.kind === "role" ? <PersonPositionDialog key={form.id} orgId={orgParam} userId={Number(target.id)} name={target.name} onClose={close} onDone={(message) => done(message, true)} /> : null}
      {common && form?.kind === "documents" ? <DocumentsForm key={form.id} {...common} /> : null}
      {common && form?.kind === "leave" ? <ScheduleLeaveForm key={form.id} {...common} leaveTypesHref={can("/organization-leave/manage-leave-types") ? `${base}/organization-leave/manage-leave-types` : undefined} /> : null}
      {common && form?.kind === "assets" ? <AssignAssetsForm key={form.id} {...common} /> : null}

      <HomeCard icon={<FaUsers />} iconClassName="bg-hr-half-soft text-[15px] text-hr-primary" title={TILES.find((t) => t.id === group)!.label} subtitle={first ? "Loading…" : `${found.length} ${found.length === 1 ? "person" : "people"}${query.trim() || role ? " found" : ""}`}
        action={
          <div role="group" aria-label="Layout" className="hidden gap-1 rounded-xl bg-hr-fill p-1 lg:flex">
            {([["cards", "Cards", <FaTableCellsLarge key="c" aria-hidden />], ["table", "List", <FaTableList key="t" aria-hidden />]] as const).map(([id, label, icon]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => changeView(id)} className={`flex h-9 items-center gap-2 rounded-lg px-3 text-[12px] font-semibold transition ${view === id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>{icon}{label}</button>
            ))}
          </div>
        }>
        <div className="mb-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_200px]">
          <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search name, code, email or phone" />
          <select aria-label="Role" className={FIELD} value={role} onChange={(e) => { setRole(e.target.value); setLimit(PAGE); }}><option value="">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        {first ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-[232px] animate-pulse rounded-xl bg-hr-fill" />)}</div>
        ) : !found.length ? (error && !people.length ? null : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-hr-field bg-white/40 px-4 py-10 text-center">
            <EmptyIcon icon={UsersRound} />
            <p className="mt-2 text-[13.5px] font-semibold">{query.trim() || role ? "No one matches" : group === "inactive" ? "Everyone is active" : "No one here yet"}</p>
            {query.trim() || role ? <button type="button" className={`${BTN.plain} mt-3`} onClick={() => { setQuery(""); setRole(""); }}>Clear search</button> : null}
          </div>
        )) : (
          <>
            {view === "table" ? table : null}
            <ul className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${view === "table" ? "lg:hidden" : ""}`}>{shown.map(card)}</ul>
            {found.length > shown.length ? (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-hr-muted"><span>Showing {shown.length} of {found.length}</span><button type="button" className={BTN.plain} onClick={() => setLimit((n) => n + PAGE)}>Show more</button></div>
            ) : null}
          </>
        )}
      </HomeCard>

      {menuPerson ? <div className="lg:hidden"><MobileMenu person={menuPerson} onClose={() => setMenu(null)}>{actionList(menuPerson)}</MobileMenu></div> : null}
    </div>
  );
}

/** Phones and tablets: the same actions in a bottom sheet. */
function MobileMenu({ person, onClose, children }: { person: Person; onClose: () => void; children: ReactNode }) {
  const [small] = useState(() => window.matchMedia("(max-width: 1023.98px)").matches);
  if (!small) return null;
  return <LeaveSheet icon={<FaUserPen />} title={person.name} subtitle={`${person.code} · ${person.role}`} onClose={onClose}><div role="menu" aria-label={`Actions for ${person.name}`} className="-m-2">{children}</div></LeaveSheet>;
}
