"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FaBoxOpen, FaCalendarCheck, FaCalendarDays, FaCalendarPlus, FaCheck, FaCommentDots, FaEllipsis, FaEnvelope, FaFileArrowUp, FaIdBadge, FaPhone, FaRotateRight,
  FaTableCellsLarge, FaTableList, FaTicket, FaUserCheck, FaUserPen, FaUserPlus, FaUserShield, FaUserXmark, FaUsers, FaXmark,
} from "react-icons/fa6";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { ErrorNote, FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssignAssetsForm, DocumentsForm, EditPersonForm, roleName, ScheduleLeaveForm } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { SearchBox, TeamScene, type Person } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { PersonPositionDialog } from "@/components/portal-dashboard/positions/PositionDialogs";
import TicketsForm from "@/components/portal-dashboard/employees/manage/TicketsForm";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { clearManageOrgUsersCache, readManageOrgUsersCache, shouldRefreshManageOrgUsersCache, writeManageOrgUsersCache } from "@/lib/employeeManagementCache";
import { fmtDate } from "@/lib/employeePortal";
import { dedupeOrgUserRows, getAllOrgUsers, type OrgUserRow } from "@/services/adminUser";

type Group = "active" | "inactive" | "management" | "all";
type FormKind = "edit" | "role" | "documents" | "leave" | "assets" | "tickets";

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
    active: Boolean(Number(row.active_in_november ?? 0)) && !isOff(row.is_active), management: isManagement(role), left: isOff(row.is_active),
    lastSeen: row.last_attendance ? fmtDate(String(row.last_attendance), { day: "numeric", month: "short", year: "numeric" }) : null,
    leaving: action && status ? `${roleName(action)} · ${roleName(status)}` : null,
  };
}

const inside = (g: Group, p: Person) => g === "all" || (g === "management" ? p.management : p.active === (g === "active"));

const TILES = [
  { id: "active", label: "Active", hint: "Attendance in November", icon: <FaUserCheck />, card: "from-[#e8f8e8] to-[#d9f3e0] border-[#bfe6cb]", tone: "bg-[#0b9a55]" },
  { id: "inactive", label: "Inactive", hint: "None in November", icon: <FaUserXmark />, card: "from-[#ffecee] to-[#fdd9de] border-[#f9c0c9]", tone: "bg-[#d8123f]" },
  { id: "management", label: "Management", hint: "Admin, HR, managers", icon: <FaUserShield />, card: "from-[#e8f2fe] to-[#d5e8fd] border-[#b7d5f7]", tone: "bg-[#0b62c8]" },
  { id: "all", label: "Everyone", hint: "Active people first", icon: <FaUsers />, card: "from-[#f6ebfe] to-[#ead9fb] border-[#dcc6f3]", tone: "bg-[#6b2fd0]" },
] as const satisfies { id: Group; label: string; hint: string; icon: ReactNode; card: string; tone: string }[];

function StatusBadge({ person }: { person: Person }) {
  const [label, cls, dot] = person.left ? ["Left", "bg-[#fdd9de] text-[#b80f36]", "bg-[#d8123f]"] : person.leaving ? ["Leaving", "bg-[#ffe6c4] text-[#94480a]", "bg-[#fb7a0a]"] : !person.active ? ["Inactive", "bg-[#e7e8f0] text-[#4a4d78]", "bg-[#7a7d9c]"] : ["Active", "bg-[#c9ecd0] text-[#0a7040]", "bg-[#0a9f55]"];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold ${cls}`}><span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />{label}</span>;
}

const RoleBadge = ({ role }: { role: string }) => <span className="inline-flex min-h-6 min-w-0 items-center rounded-lg bg-[#ece5ff] px-2 text-[11.5px] font-semibold text-[#4a29b0]"><span className="truncate">{role}</span></span>;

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
      { kind: "edit", label: "Edit details", icon: <FaUserPen />, off: locked }, { kind: "role", label: "Role & designation", icon: <FaUserShield />, off: locked || !can("/organization-employees/roles-designations") },
      { kind: "documents", label: "Add documents", icon: <FaFileArrowUp /> }, { kind: "leave", label: "Schedule leave", icon: <FaCalendarPlus /> }, { kind: "assets", label: "Assign assets", icon: <FaBoxOpen /> },
    ] as { kind: FormKind; label: string; icon: ReactNode; off?: boolean }[]).filter((a) => !a.off);
  };
  const actionList = (p: Person) => actions(p).map((a) => (
    <button key={a.kind} type="button" role="menuitem" onClick={() => open(a.kind, p.id)} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition hover:bg-[#f1ecff] max-lg:py-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ece5ff] text-[13px] text-[#5a34cb]" aria-hidden>{a.icon}</span>{a.label}
    </button>
  ));
  const moreButton = (p: Person) => (
    <div className="relative shrink-0" data-person-menu>
      <button type="button" aria-haspopup="menu" aria-expanded={menu === p.key} aria-label={`More for ${p.name}`} onClick={() => setMenu(menu === p.key ? null : p.key)}
        className={`flex h-8 w-8 items-center justify-center rounded-full transition ${menu === p.key ? "bg-[#5a34cb] text-white" : "text-[#4a4d78] hover:bg-[#ece5ff] hover:text-[#5a34cb]"}`}><FaEllipsis aria-hidden /></button>
      {menu === p.key ? <div role="menu" aria-label={`Actions for ${p.name}`} className="hrms-popup absolute right-0 top-full z-30 mt-1.5 hidden w-[218px] p-1.5 lg:block">{actionList(p)}</div> : null}
    </div>
  );

  const linkBtn = "flex h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-[#f1ecff] px-1 text-[11.5px] font-semibold leading-4 text-[#4a29b0] transition hover:bg-[#5a34cb] hover:text-white";
  const card = (p: Person) => (
    <li key={p.key} className={`relative flex min-w-0 flex-col rounded-2xl border bg-white/75 p-3.5 transition hover:border-[#5a34cb]/45 hover:shadow-[0_8px_18px_rgba(88,70,140,0.14)] ${menu === p.key ? "z-20 border-[#5a34cb]/45" : "border-[#e9e0ee]"}`}>
      <div className="flex items-start gap-3">
        <Link href={profileHref(p)} tabIndex={-1} aria-hidden><UserAvatar name={p.name} image={p.image} className="h-[48px] w-[48px] rounded-2xl text-[19.5px]" /></Link>
        <div className="min-w-0 flex-1">
          <Link href={profileHref(p)} title={p.name} className="block truncate text-[14px] font-bold leading-6 tracking-[-0.01em] hover:text-[#5a34cb]">{p.name}</Link>
          <p className="text-[11.5px] leading-[18px] text-[#4a4d78]">{p.code}</p>
        </div>
        {moreButton(p)}
      </div>
      <div className="mt-2.5 flex min-w-0 items-center gap-1.5"><RoleBadge role={p.role} /><StatusBadge person={p} /></div>
      <ul className="mb-3 mt-3 space-y-1.5 border-t border-[#ece4f0] pt-3 text-[12px] leading-5 text-[#2f3263]">
        <li className="flex min-w-0 items-center gap-2.5"><FaEnvelope className="shrink-0 text-[12px] text-[#8a72d8]" aria-label="Email" />{p.email ? <a href={`mailto:${p.email}`} className="truncate hover:text-[#5a34cb] hover:underline">{p.email}</a> : <span className="text-[#6a6d8f]">No email</span>}</li>
        <li className="flex min-w-0 items-center gap-2.5"><FaPhone className="shrink-0 text-[12px] text-[#8a72d8]" aria-label="Phone" />{p.phone ? <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="truncate hover:text-[#5a34cb] hover:underline">{p.phone}</a> : <span className="text-[#6a6d8f]">No phone</span>}</li>
        <li className="flex min-w-0 items-center gap-2.5"><FaCalendarDays className="shrink-0 text-[12px] text-[#8a72d8]" aria-hidden /><span className="truncate">{p.leaving ?? (p.active ? `Added ${p.joined}` : p.lastSeen ? `Last attendance ${p.lastSeen}` : "No attendance yet")}</span></li>
      </ul>
      <div className="mt-auto grid auto-cols-fr grid-flow-col gap-1.5">
        <Link href={profileHref(p)} className={linkBtn}><FaIdBadge className="shrink-0 text-[13.5px]" aria-hidden /> Profile</Link>
        {seesAttendance ? <Link href={attendanceHref(p)} className={linkBtn} title="Attendance" aria-label={`Attendance of ${p.name}`}><FaCalendarCheck className="shrink-0 text-[13.5px]" aria-hidden /> Attendance</Link> : null}
        <Link href={chatHref(p)} className={linkBtn} aria-label={`Message ${p.name}`}><FaCommentDots className="shrink-0 text-[13.5px]" aria-hidden /> Chat</Link>
      </div>
    </li>
  );

  const iconBtn = "flex h-8 w-8 items-center justify-center rounded-full text-[#4a4d78] transition hover:bg-[#ece5ff] hover:text-[#5a34cb]";
  const table = (
    <div className="hidden rounded-2xl border border-[#e9e0ee] bg-white/60 lg:block">
      <table className="w-full table-fixed text-left text-[12.5px]">
        <thead className="text-[11.5px] text-[#4a4d78]"><tr className="border-b border-[#e9e0ee] *:px-4 *:py-3 *:font-semibold"><th className="w-[29%]">Name</th><th className="w-[16%]">Role</th><th>Contact</th><th className="w-[11%]">Status</th><th className="w-[158px]"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody className="divide-y divide-[#efe8f3]">
          {shown.map((p) => (
            <tr key={p.key} className="transition *:px-4 *:py-2.5 hover:bg-[#f6f2ff]">
              <td><span className="flex min-w-0 items-center gap-3"><UserAvatar name={p.name} image={p.image} className="h-9 w-9 rounded-xl text-[15px]" /><span className="min-w-0"><Link href={profileHref(p)} title={p.name} className="block truncate font-semibold hover:text-[#5a34cb]">{p.name}</Link><span className="block truncate text-[11.5px] text-[#4a4d78]">{p.code}</span></span></span></td>
              <td><RoleBadge role={p.role} /></td>
              <td><span className="block truncate" title={p.email}>{p.email || "No email"}</span><span className="block truncate text-[11.5px] text-[#4a4d78]">{p.phone || "No phone"}</span></td>
              <td><StatusBadge person={p} />{p.active ? null : <span className="mt-1 block truncate text-[11.5px] text-[#4a4d78]">{p.lastSeen ?? "No attendance"}</span>}</td>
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
  const heroBtn = "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-2.5 text-[12.5px] sm:text-[13px] font-semibold transition disabled:opacity-50 sm:px-4";

  return (
    <div className="space-y-[14px] pb-2 text-[#0b0b4f]">
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-5 text-white shadow-[0_14px_30px_rgba(74,47,174,0.3)] sm:p-6 lg:min-h-[190px]">
        <span className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
        <span className="pointer-events-none absolute -bottom-24 left-1/4 h-52 w-52 rounded-full bg-[#8b5cf6]/35 blur-2xl" aria-hidden />
        <TeamScene className="pointer-events-none absolute bottom-2 right-3 hidden h-[176px] md:block xl:right-10" />
        <TeamScene className="pointer-events-none relative -mt-1 mb-2 h-[116px] w-full md:hidden" idPrefix="emp" />
        <div className="relative md:max-w-[52%] xl:max-w-[60%]">
          <h2 className="text-[19.5px] font-bold leading-8 tracking-[-0.03em] sm:text-[22.5px] sm:leading-9">{first ? "Your team" : `${working} active ${working === 1 ? "person" : "people"} in your team`}</h2>
          <p className="mt-1 max-w-[520px] text-[13px] leading-[21px] text-[#e6e0ff]">Find anyone, open their profile, or give them a role, leave, assets and tickets.</p>
          <div className="mt-4 flex gap-2 sm:gap-2.5">
            {can("/organization-employees/employee-onboarding") ? <Link href={`${base}/organization-employees/employee-onboarding`} className={`${heroBtn} bg-white text-[#4a29b0] hover:bg-[#f1ecff] max-sm:flex-auto`}><FaUserPlus aria-hidden /> Add employee</Link> : null}
            <button type="button" disabled={!people.length} onClick={() => open("tickets")} className={`${heroBtn} bg-white/15 ring-1 ring-white/25 hover:bg-white/25 max-sm:flex-1`}><FaTicket aria-hidden /> Tickets</button>
            <button type="button" disabled={loading} onClick={() => void load(true)} aria-label="Refresh" title="Refresh" className={`${heroBtn} w-11 shrink-0 bg-white/15 px-0! ring-1 ring-white/25 hover:bg-white/25`}><FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /></button>
          </div>
        </div>
      </section>

      <div role="group" aria-label="Show" className="grid grid-cols-2 gap-[14px] lg:grid-cols-4">
        {TILES.map((t) => (
          <button key={t.id} type="button" aria-pressed={group === t.id} onClick={() => choose(t.id)}
            className={`relative flex min-w-0 items-center gap-3 rounded-[18px] border bg-gradient-to-br p-3.5 text-left shadow-[0_5px_14px_rgba(88,70,140,0.1),inset_0_1px_0_#fff] transition hover:-translate-y-0.5 sm:p-4 ${t.card} ${group === t.id ? "ring-2 ring-[#5a34cb]" : ""}`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] text-white sm:h-10 sm:w-10 sm:text-[17.5px] ${t.tone}`} aria-hidden>{t.icon}</span>
            <span className="min-w-0">
              <span className="block text-[20px] font-bold leading-7 tracking-[-0.03em] tabular-nums sm:text-[22.5px] sm:leading-8">{first ? "–" : count(t.id)}</span>
              <span className="block text-[12.5px] font-semibold leading-[18px]">{t.label}</span>
              <span className="hidden truncate text-[11.5px] leading-[18px] text-[#3b3f6b] sm:block lg:hidden xl:block">{t.hint}</span>
            </span>
            {group === t.id ? <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#5a34cb] text-[10px] text-white" aria-hidden><FaCheck /></span> : null}
          </button>
        ))}
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-2xl border border-[#bfe6cb] bg-[#e2f6e6] px-4 py-3 text-[13px] font-medium text-[#0a5c36]">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/70"><FaXmark aria-hidden /></button>
        </p>
      ) : null}
      {error ? <div className="flex flex-wrap items-center gap-2.5 *:first:flex-1"><ErrorNote>{error}</ErrorNote><button type="button" className={BTN.plain} onClick={() => void load(true)}>Try again</button></div> : null}

      {form?.kind === "tickets" ? <TicketsForm orgId={orgId} people={people.filter((p) => !p.left && !p.leaving)} onClose={close} onDone={done} /> : null}
      {common && targetRow && form?.kind === "edit" ? <EditPersonForm key={form.id} {...common} row={targetRow} /> : null}
      {target && form?.kind === "role" ? <PersonPositionDialog key={form.id} orgId={orgParam} userId={Number(target.id)} name={target.name} onClose={close} onDone={(message) => done(message, true)} /> : null}
      {common && form?.kind === "documents" ? <DocumentsForm key={form.id} {...common} /> : null}
      {common && form?.kind === "leave" ? <ScheduleLeaveForm key={form.id} {...common} leaveTypesHref={can("/organization-leave/manage-leave-types") ? `${base}/organization-leave/manage-leave-types` : undefined} /> : null}
      {common && form?.kind === "assets" ? <AssignAssetsForm key={form.id} {...common} /> : null}

      <HomeCard icon={<FaUsers />} iconClassName="bg-[#e2d8fb] text-[15px] text-[#5a34cb]" title={TILES.find((t) => t.id === group)!.label} subtitle={first ? "Loading…" : `${found.length} ${found.length === 1 ? "person" : "people"}${query.trim() || role ? " found" : ""}`}
        action={
          <div role="group" aria-label="Layout" className="hidden gap-1 rounded-xl bg-[#ece5f5] p-1 lg:flex">
            {([["cards", "Cards", <FaTableCellsLarge key="c" aria-hidden />], ["table", "List", <FaTableList key="t" aria-hidden />]] as const).map(([id, label, icon]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => changeView(id)} className={`flex h-9 items-center gap-2 rounded-lg px-3 text-[12px] font-semibold transition ${view === id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>{icon}{label}</button>
            ))}
          </div>
        }>
        <div className="mb-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_200px]">
          <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search name, code, email or phone" />
          <select aria-label="Role" className={FIELD} value={role} onChange={(e) => { setRole(e.target.value); setLimit(PAGE); }}><option value="">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        {first ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-[232px] animate-pulse rounded-2xl bg-[#efe8f3]" />)}</div>
        ) : !found.length ? (error && !people.length ? null : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#ddd3e2] bg-white/40 px-4 py-10 text-center">
            <img src="/portal/employee/art-people.svg" alt="" className="h-[96px] w-auto" />
            <p className="mt-2 text-[13.5px] font-semibold">{query.trim() || role ? "No one matches" : group === "inactive" ? "Everyone is active" : "No one here yet"}</p>
            {query.trim() || role ? <button type="button" className={`${BTN.plain} mt-3`} onClick={() => { setQuery(""); setRole(""); }}>Clear search</button> : null}
          </div>
        )) : (
          <>
            {view === "table" ? table : null}
            <ul className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${view === "table" ? "lg:hidden" : ""}`}>{shown.map(card)}</ul>
            {found.length > shown.length ? (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-[#4a4d78]"><span>Showing {shown.length} of {found.length}</span><button type="button" className={BTN.plain} onClick={() => setLimit((n) => n + PAGE)}>Show more</button></div>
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
