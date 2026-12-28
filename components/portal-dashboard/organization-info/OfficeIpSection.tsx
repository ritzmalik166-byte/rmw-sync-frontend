"use client";

import { useEffect, useState } from "react";
import { FaNetworkWired, FaPen, FaPlus, FaTrashCan, FaUserPlus, FaUsers, FaWifi } from "react-icons/fa6";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox, Spinner, Star } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtDate } from "@/lib/employeePortal";
import ActiveTabs, { isWho, type Who } from "@/components/portal-dashboard/ActiveTabs";
import { getAllOrgUsers, isWorkingUser, type OrgUserRow } from "@/services/adminUser";
import { addCompanyIPAddress, assignIpToEmployee, deleteCompanyIPAddress, unassignIpFromEmployee, updateCompanyIPAddressLabel, type CompanyIpRow } from "@/services/organizationSettings";
import { CARD_GRID, DELETE_BTN, EDIT_BTN, EmptyBox, LoadingRows, TILE, messageOf, signedIn, type Loaded } from "./infoUi";

export const assignedCount = (r: CompanyIpRow) => Math.max(0, Math.floor(Number(r.total_assigned_users ?? 0)) || 0);

/** A quick check for typing mistakes. */
function looksLikeIp(value: string) {
  if (/^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(value)) return true;
  return value.includes(":") && /^[0-9a-f:.]+$/i.test(value);
}

type Popup = { kind: "edit" | "delete" | "people"; row: CompanyIpRow };

/** `adding` lives in the page, because the banner and old links can open the form too. */
export default function OfficeIpSection({ orgId, list, adding, setAdding, notify }: {
  orgId: number; list: Loaded<CompanyIpRow>; adding: boolean; setAdding: (open: boolean) => void; notify: (message: string | null) => void;
}) {
  const [popup, setPopup] = useState<Popup | null>(null);
  const [search, setSearch] = useState("");
  const { rows, error, blocked } = list;
  const q = search.trim().toLowerCase();
  const shown = (rows ?? []).filter((r) => !q || r.ip_address.toLowerCase().includes(q) || (r.label ?? "").toLowerCase().includes(q));
  const open = (kind: Popup["kind"], row: CompanyIpRow) => { notify(null); setPopup({ kind, row }); };
  const done = (message: string) => { setPopup(null); setAdding(false); notify(message); void list.reload(); };
  const add = <button type="button" onClick={() => { notify(null); setAdding(true); }} className={BTN.primary}><FaPlus aria-hidden /> <span>Add<span className="max-sm:sr-only"> IP address</span></span></button>;

  return (
    <HomeCard icon={<FaWifi />} iconClassName="bg-[#c9ecd0] text-[15px]! text-[#0a7040]" title="Office IPs" subtitle={rows ? `${plural(rows.length, "network")} allowed for attendance` : "Networks allowed for attendance"} action={rows?.length || blocked ? add : null}>
      {error ? <div className="mb-3"><ErrorNote>{error} <button type="button" onClick={() => void list.reload()} className="ml-1 font-semibold underline">Try again</button></ErrorNote></div> : null}
      {blocked ? <p className="text-[12.5px] text-[#4a4d78]">You can add an IP address, but you do not have access to the list.</p> : null}
      {(rows?.length ?? 0) > 6 ? <SearchBox value={search} onChange={setSearch} placeholder="Search IP or label" className="mb-3 sm:max-w-[320px]" /> : null}
      {!rows ? (error || blocked ? null : <LoadingRows />) : shown.length ? (
        <ul className={CARD_GRID}>
          {shown.map((r) => {
            const people = assignedCount(r);
            return (
              <li key={String(r.id)} className={TILE}>
                <div className="flex flex-1 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#22c98d] to-[#0b8f50] text-[15px] text-white" aria-hidden><FaNetworkWired /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13.5px] font-semibold leading-5 [overflow-wrap:anywhere]">{r.label?.trim() || "No label"}</h3>
                    <p className="mt-0.5 text-[13px] leading-5 tabular-nums text-[#23265a] [overflow-wrap:anywhere]">{r.ip_address}</p>
                    <p className="mt-1 text-[11.5px] leading-4 text-[#5c5f82] [overflow-wrap:anywhere]">Added {fmtDate(r.created_at)}{r.ip_added_by_name?.trim() ? ` by ${r.ip_added_by_name.trim()}` : ""}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 border-t border-[#efe6f0] pt-3">
                  <button type="button" onClick={() => open("people", r)} className="flex h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#f1ecff] px-2 text-[12.5px] font-semibold text-[#5a34cb] transition hover:bg-[#e2d8ff]">
                    {people ? <FaUsers className="shrink-0" aria-hidden /> : <FaUserPlus className="shrink-0" aria-hidden />}<span className="truncate">{people ? `${people} assigned` : "Assign people"}</span>
                  </button>
                  <button type="button" onClick={() => open("edit", r)} aria-label={`Edit the label of ${r.ip_address}`} title="Edit label" className={EDIT_BTN}><FaPen aria-hidden /></button>
                  <button type="button" onClick={() => open("delete", r)} aria-label={`Delete ${r.ip_address}`} title="Delete" className={DELETE_BTN}><FaTrashCan aria-hidden /></button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : q ? <EmptyBox icon={<FaWifi />} title="No IP address matches your search" /> : <EmptyBox icon={<FaWifi />} title="No office IPs yet" action={add}>Add the public IP address of your office or VPN.</EmptyBox>}

      {adding ? <IpSheet orgId={orgId} row={null} onClose={() => setAdding(false)} onSaved={done} /> : null}
      {popup?.kind === "edit" ? <IpSheet orgId={orgId} row={popup.row} onClose={() => setPopup(null)} onSaved={done} /> : null}
      {popup?.kind === "delete" ? <DeleteSheet orgId={orgId} row={popup.row} onClose={() => setPopup(null)} onDone={done} /> : null}
      {popup?.kind === "people" ? <PeopleSheet row={popup.row} onClose={(changed) => { setPopup(null); if (changed) void list.reload(); }} /> : null}
    </HomeCard>
  );
}

/** Add an IP address, or change the label of one. The address itself cannot be changed. */
function IpSheet({ orgId, row, onClose, onSaved }: { orgId: number; row: CompanyIpRow | null; onClose: () => void; onSaved: (message: string) => void }) {
  const [ip, setIp] = useState(row?.ip_address ?? "");
  const [label, setLabel] = useState(row?.label ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const address = ip.trim(), name = label.trim();
    if (!row && !looksLikeIp(address)) return setError("Please enter a valid IP address, for example 203.0.113.10.");
    if (row && !name) return setError("Please enter a label.");
    setSaving(true);
    setError(null);
    try {
      if (row) await updateCompanyIPAddressLabel(signedIn(), { org_id: orgId, ip_id: row.id, label: name });
      else await addCompanyIPAddress(signedIn(), { org_id: orgId, ip_address: address, label: name });
      onSaved(row ? `The label of ${address} was updated.` : `${address} was added.`);
    } catch (err) {
      setError(messageOf(err, "Could not save the IP address."));
      setSaving(false);
    }
  }

  return (
    <LeaveSheet icon={<FaWifi />} title={row ? "Edit label" : "Add IP address"} subtitle={row ? row.ip_address : "A network your team marks attendance from"} busy={saving} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={saving} onClick={onClose}>Cancel</button><button type="submit" form="ip-form" className={BTN.primary} disabled={saving}>{saving ? <Spinner /> : null}{row ? "Save label" : "Add IP address"}</button></>}>
      <form id="ip-form" onSubmit={save} className="space-y-4">
        {row ? null : (
          <label className="block"><span className={LABEL}>IP address<Star /></span>
            <input className={FIELD} value={ip} onChange={(e) => setIp(e.target.value)} placeholder="e.g. 203.0.113.10" autoComplete="off" autoCapitalize="none" spellCheck={false} required disabled={saving} />
            <span className="mt-1.5 block text-[12px] leading-[18px] text-[#4a4d78]">To find it, search “what is my IP” on the office network.</span></label>
        )}
        <label className="block"><span className={LABEL}>Label{row ? <Star /> : <span className="font-normal text-[#4a4d78]"> (optional)</span>}</span>
          <input className={FIELD} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Main office" autoComplete="off" maxLength={120} disabled={saving} /></label>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </LeaveSheet>
  );
}

function DeleteSheet({ orgId, row, onClose, onDone }: { orgId: number; row: CompanyIpRow; onClose: () => void; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const people = assignedCount(row);
  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await deleteCompanyIPAddress(signedIn(), { org_id: orgId, ip_id: row.id });
      onDone(`${row.ip_address} was deleted.`);
    } catch (e) {
      setError(messageOf(e, "Could not delete the IP address."));
      setBusy(false);
    }
  }
  return (
    <LeaveSheet icon={<FaTrashCan />} title="Delete this IP address?" subtitle={[row.label?.trim(), row.ip_address].filter(Boolean).join(" · ")} busy={busy} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Keep it</button><button type="button" className={BTN.danger} disabled={busy} onClick={() => void remove()}>{busy ? <Spinner /> : null}Delete</button></>}>
      <div className="space-y-3">
        <p className="text-[13px] leading-[21px]">Attendance can no longer be marked online from this network.{people ? ` It is assigned to ${people === 1 ? "1 person" : `${people} people`}.` : ""} This cannot be undone.</p>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </LeaveSheet>
  );
}

function hasIp(user: OrgUserRow, ipId: number) {
  let list: unknown = user.assigned_ips;
  if (typeof list === "string") {
    try { list = JSON.parse(list); } catch { return false; }
  }
  return Array.isArray(list) && list.some((x: { ip_id?: unknown } | null) => Number(x?.ip_id) === ipId);
}

/** Choose who may use this IP address. Each change is saved at once. */
function PeopleSheet({ row, onClose }: { row: CompanyIpRow; onClose: (changed: boolean) => void }) {
  const ipId = Number(row.id);
  const [users, setUsers] = useState<OrgUserRow[] | null>(null);
  const [on, setOn] = useState<Set<string>>(new Set());
  const [who, setWho] = useState<Who>("active");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => getAllOrgUsers(signedIn())).then((all) => {
      if (cancelled) return;
      const people = all.filter((u) => u.id != null);
      const chosen = new Set(people.filter((u) => hasIp(u, ipId)).map((u) => String(u.id)));
      // people who already have it come first; the order then stays put while changing
      setUsers(people.sort((a, b) => Number(chosen.has(String(b.id))) - Number(chosen.has(String(a.id))) || (a.user_name ?? "").localeCompare(b.user_name ?? "")));
      setOn(chosen);
    }).catch((e) => { if (!cancelled) { setUsers([]); setError(messageOf(e, "Could not load employees.")); } });
    return () => { cancelled = true; };
  }, [ipId]);

  async function toggle(id: string) {
    const assigned = on.has(id);
    setSaving(id);
    setError(null);
    try {
      await (assigned ? unassignIpFromEmployee : assignIpToEmployee)(signedIn(), { employee_id: id, ip_id: row.id });
      setOn((old) => { const next = new Set(old); if (assigned) next.delete(id); else next.add(id); return next; });
      setChanged(true);
    } catch (e) {
      setError(messageOf(e, "Could not save the change."));
    } finally {
      setSaving(null);
    }
  }

  const q = search.trim().toLowerCase();
  const working = (users ?? []).filter(isWorkingUser).length;
  const shown = (users ?? []).filter((u) => isWho(who, isWorkingUser(u)) && (!q || [u.user_name, u.user_email, u.emp_code].some((v) => String(v ?? "").toLowerCase().includes(q))));
  const close = () => onClose(changed);
  return (
    <LeaveSheet icon={<FaUsers />} title="Assign people" subtitle={[row.label?.trim(), row.ip_address].filter(Boolean).join(" · ")} busy={saving !== null} onClose={close}
      footer={<button type="button" className={BTN.primary} disabled={saving !== null} onClick={close}>Done</button>}>
      <div className="mb-2.5"><ActiveTabs value={who} onChange={setWho} active={working} inactive={(users?.length ?? 0) - working} /></div>
      <SearchBox value={search} onChange={setSearch} placeholder="Search name, email or code" />
      <p className="mb-2.5 mt-2 text-[12px] text-[#4a4d78]" aria-live="polite">{users ? `${on.size} assigned` : "Loading employees…"}</p>
      {error ? <div className="mb-2.5"><ErrorNote>{error}</ErrorNote></div> : null}
      {users ? (
        <ul className="space-y-1.5">
          {shown.map((u) => {
            const id = String(u.id), assigned = on.has(id), name = u.user_name?.trim() || "Employee";
            return (
              <li key={id} className={`flex min-w-0 items-center gap-2.5 rounded-xl border p-2 ${assigned ? "border-[#cdbff5] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/70"}`}>
                <UserAvatar name={name} image={typeof u.user_image === "string" ? u.user_image : null} className="h-8 w-8 rounded-full text-[13.5px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-5">{name}</span>
                  <span className="block truncate text-[11.5px] leading-4 text-[#4a4d78]">{[u.emp_code, u.user_email].filter(Boolean).join(" · ")}</span>
                </span>
                <button type="button" onClick={() => void toggle(id)} disabled={saving !== null} aria-label={`${assigned ? "Remove" : "Assign"} ${name}`}
                  className={`flex h-9 w-[84px] shrink-0 items-center justify-center rounded-xl text-[12px] font-semibold transition disabled:opacity-60 ${assigned ? "border border-[#ddd3e8] bg-white text-[#b80f36] hover:bg-[#fdd9de]" : "bg-[#5a34cb] text-white hover:brightness-110"}`}>
                  {saving === id ? <Spinner /> : assigned ? "Remove" : "Assign"}
                </button>
              </li>
            );
          })}
          {!shown.length && !error ? <li className="py-6 text-center text-[12.5px] text-[#4a4d78]">{q ? "No one matches your search." : "No employees to show."}</li> : null}
        </ul>
      ) : <div className="space-y-1.5" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[54px] animate-pulse rounded-xl bg-[#efe8f3]" />)}</div>}
    </LeaveSheet>
  );
}
