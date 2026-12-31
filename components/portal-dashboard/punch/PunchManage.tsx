"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Check, Laptop, MapPin, Pencil, Plus, ScanFace, Smartphone, Trash2, TriangleAlert, Users, Wifi, X } from "lucide-react";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Button, DataTable, EmptyState, FilterTabs, IconTile, Input, SectionCard, SkeletonRows, StatusChip } from "@/components/portal-dashboard/kit";
import { fmtDate, fmtTime } from "@/lib/employeePortal";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { punchApi, type ManagedDevice, type ManagedFace, type Place, type PunchLog, type PunchOverview } from "@/services/punch";
import PlaceForm, { METHOD_NAME, mapLink } from "./PlaceForm";

type Tab = "places" | "approvals" | "people" | "activity";
type Ask = { title: string; text: string; yes: string; path: string };
const when = (at: string) => `${fmtDate(at.slice(0, 10), { day: "numeric", month: "short" })}, ${fmtTime(at)}`;

/** Management side of punching with the app or the website. */
export default function PunchManage({ orgId }: { orgId: string }) {
  const [data, setData] = useState<PunchOverview | null>(null), [error, setError] = useState<string | null>(null), [note, setNote] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("places"), [form, setForm] = useState<Place | "new" | null>(null), [asking, setAsking] = useState<Ask | null>(null), [busy, setBusy] = useState(false);
  const reload = useCallback(() => punchApi<PunchOverview>(orgId, "/manage").then((d) => { setData(d); setError(null); }, (e: Error) => setError(e.message)), [orgId]);
  useEffect(() => { void Promise.resolve().then(reload); }, [reload]);
  const act = async (path: string, method: string, body: object | undefined, done: string) => {
    if (busy) return;
    setBusy(true); setNote(null);
    try { await punchApi(orgId, path, { method, body }); await reload(); setNote(done); setAsking(null); } catch (e) { setError((e as Error).message); setAsking(null); } finally { setBusy(false); }
  };

  if (!data) return error ? <div className="hrms-card p-5 text-hr-ink"><EmptyState icon={TriangleAlert} tone="red" title="Could not load punch locations" action={<Button onClick={reload}>Try again</Button>}>{error}</EmptyState></div> : <div className="hrms-card p-5"><SkeletonRows count={4} /></div>;
  const person = new Map(data.people.map((p) => [p.user_id, p])), name = (id: number) => person.get(id)?.name ?? "Former employee";
  const waitingDevices = data.devices.filter((d) => d.status === "pending"), waitingFaces = data.faces.filter((f) => f.status === "pending"), waiting = waitingDevices.length + waitingFaces.length;
  const { edit, remove } = data.can, net = data.my_network;
  return (
    <div className="space-y-4 text-hr-ink">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-hr-muted">Late, half day and salary are calculated as before.</p>
        {edit ? <Button variant="primary" onClick={() => setForm("new")}><Plus size={16} aria-hidden /> Add a place</Button> : null}
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {note ? <p role="status" className="rounded-xl bg-hr-success-soft px-4 py-2.5 text-[13px] font-medium text-hr-success-ink">{note}</p> : null}
      <NetworkCard data={data} busy={busy} onAdd={edit ? () => act("/manage/network", "POST", { label: "Office" }, `${net.ip} is an office network now.`) : undefined} />
      <FilterTabs<Tab> label="Show" value={tab} onChange={setTab} options={[{ id: "places", label: "Places", count: data.places.length }, { id: "approvals", label: "Waiting for approval", count: waiting }, { id: "people", label: "Devices and faces" }, { id: "activity", label: "Activity" }]} />

      {tab === "places" ? data.places.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.places.map((p) => (
          <li key={p.id} className="hrms-card flex flex-col px-5 py-4">
            <div className="flex items-start gap-3"><IconTile icon={MapPin} tone={p.is_active ? "blue" : "gray"} /><div className="min-w-0 flex-1"><h2 className="text-[14px] font-semibold leading-5 [overflow-wrap:anywhere]">{p.name}</h2><p className="text-[12px] leading-[18px] text-hr-muted">Within {p.radius_m} m · <a href={mapLink(p.lat, p.lng)} target="_blank" rel="noreferrer" className="font-semibold text-hr-primary hover:underline">Map</a></p></div><StatusChip tone={p.is_active ? "green" : "gray"}>{p.is_active ? "On" : "Off"}</StatusChip></div>
            <dl className="mt-3 flex-1 space-y-1 text-[12.5px] leading-5">
              <Line label="Ways">{p.methods.map((m) => METHOD_NAME[m]).join(", ")}</Line><Line label="Network">{p.network === "always" ? "Office network always" : "Office network on the website only"}</Line><Line label="People">{p.everyone ? "Everyone" : `${p.user_ids.length} chosen`}</Line>
            </dl>
            {edit || remove ? <div className="mt-3 flex gap-2">{edit ? <Button className="flex-1" onClick={() => setForm(p)}><Pencil size={14} aria-hidden /> Change</Button> : null}{remove ? <Button aria-label={`Delete ${p.name}`} onClick={() => setAsking({ title: `Delete ${p.name}?`, text: "Nobody can punch there any more. Punches already made stay.", yes: "Delete", path: `/manage/places/${p.id}` })}><Trash2 size={15} aria-hidden /></Button> : null}</div> : null}
          </li>
        ))}</ul>
      ) : <div className="hrms-card p-5"><EmptyState icon={MapPin} title="No places yet" action={edit ? <Button variant="primary" onClick={() => setForm("new")}>Add a place</Button> : undefined}>Until you add one, people punch only at the machine, as today.</EmptyState></div> : null}

      {tab === "approvals" ? waiting ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {waitingDevices.map((d) => <DeviceRequest key={`d${d.id}`} d={d} name={name(d.user_id)} own={d.user_id === data.me && !data.is_owner} has={data.devices.find((x) => x.user_id === d.user_id && x.platform === d.platform && x.status === "approved")} may={edit} busy={busy} onDecide={(approve) => act(`/manage/devices/${d.id}/decision`, "POST", { approve }, `${name(d.user_id)}'s device ${approve ? "approved" : "rejected"}.`)} />)}
          {waitingFaces.map((f) => <FaceRequest key={`f${f.id}`} orgId={orgId} f={f} name={name(f.user_id)} image={person.get(f.user_id)?.image ?? null} own={f.user_id === data.me && !data.is_owner} may={edit} busy={busy} onDecide={(approve) => act(`/manage/faces/${f.id}/decision`, "POST", { approve }, `${name(f.user_id)}'s face ${approve ? "approved" : "rejected"}.`)} />)}
        </ul>
      ) : <div className="hrms-card p-5"><EmptyState icon={Check} tone="green" title="Nothing is waiting">New phones, browsers and faces appear here.</EmptyState></div> : null}

      {tab === "people" ? <People data={data} onRemove={edit ? setAsking : undefined} /> : null}
      {tab === "activity" ? <Activity orgId={orgId} /> : null}

      {form ? <PlaceForm orgId={orgId} place={form === "new" ? null : form} data={data} onClose={() => setForm(null)} onSaved={(t) => { setForm(null); setNote(t); void reload(); }} /> : null}
      {asking ? <LeaveSheet icon={<Trash2 size={16} />} title={asking.title} onClose={() => setAsking(null)} busy={busy} footer={<><button type="button" className={BTN.plain} onClick={() => setAsking(null)} disabled={busy}>Cancel</button><button type="button" className={BTN.danger} disabled={busy} onClick={() => act(asking.path, "DELETE", undefined, "Done.")}>{asking.yes}</button></>}><p className="text-[13px] leading-5">{asking.text}</p></LeaveSheet> : null}
    </div>
  );
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => <div className="flex gap-2"><dt className="w-[62px] shrink-0 text-hr-muted">{label}</dt><dd className="min-w-0 flex-1 font-medium">{children}</dd></div>;

function NetworkCard({ data, busy, onAdd }: { data: PunchOverview; busy: boolean; onAdd?: () => void }) {
  const net = data.my_network, none = !data.networks.length;
  return (
    <section className="hrms-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
      <IconTile icon={Wifi} tone={none ? "amber" : "green"} />
      <div className="min-w-0 flex-1 basis-[240px]">
        <h2 className="text-[13.5px] font-semibold leading-5">{none ? "No office network yet, so nobody can punch where one is needed" : `${data.networks.length} office network${data.networks.length === 1 ? "" : "s"}`}</h2>
        <p className="text-[12px] leading-[18px] text-hr-muted [overflow-wrap:anywhere]">{none ? "" : `${data.networks.map((n) => n.label || n.ip_address).join(", ")}. `}You are on {net.ip || "an unknown network"}{net.known ? ", an office network." : ". Add it only when you are in the office. When the internet provider changes this address, add the new one."}</p>
      </div>
      {!net.known && net.ip && onAdd ? <Button disabled={busy} onClick={onAdd}>I am in the office: add this network</Button> : null}
    </section>
  );
}

function Decide({ own, may, busy, onDecide }: { own: boolean; may: boolean; busy: boolean; onDecide: (approve: boolean) => void }) {
  if (own) return <p className="mt-3 text-[12px] text-hr-muted">Somebody else has to approve your own request.</p>;
  return may ? <div className="mt-3 flex gap-2"><Button className="flex-1" disabled={busy} onClick={() => onDecide(false)}><X size={15} aria-hidden /> Reject</Button><Button variant="primary" className="flex-1" disabled={busy} onClick={() => onDecide(true)}><Check size={15} aria-hidden /> Approve</Button></div> : null;
}
function DeviceRequest({ d, name, has, ...rest }: { d: ManagedDevice; name: string; has?: ManagedDevice; own: boolean; may: boolean; busy: boolean; onDecide: (approve: boolean) => void }) {
  return (
    <li className="hrms-card flex flex-col px-5 py-4">
      <div className="flex items-start gap-3"><IconTile icon={d.platform === "app" ? Smartphone : Laptop} tone="blue" /><div className="min-w-0 flex-1"><h2 className="text-[14px] font-semibold leading-5">{name}</h2><p className="text-[12px] leading-[18px] text-hr-muted">{d.platform === "app" ? "Phone" : "Browser"}: {d.name ?? "unknown"} · {when(d.created_at)}</p></div></div>
      <div className="mt-2 flex-1"><StatusChip tone={d.office ? "green" : "amber"}>{d.office ? "Asked from the office network" : "Not asked from the office network"}</StatusChip>{has ? <p className="mt-2 text-[12px] leading-[18px] text-hr-muted">It takes the place of “{has.name ?? "the old device"}”. Ask {name} whether they really changed it.</p> : null}</div>
      <Decide {...rest} />
    </li>
  );
}
function FaceRequest({ orgId, f, name, image, ...rest }: { orgId: string; f: ManagedFace; name: string; image: string | null; own: boolean; may: boolean; busy: boolean; onDecide: (approve: boolean) => void }) {
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => { let here = true; punchApi<{ picture: string }>(orgId, `/manage/faces/${f.id}/photo`).then((r) => here && setPicture(r.picture), () => undefined); return () => { here = false; }; }, [orgId, f.id]);
  const box = "h-[120px] w-full rounded-lg bg-hr-fill object-cover";
  return (
    <li className="hrms-card flex flex-col px-5 py-4">
      <div className="flex items-start gap-3"><IconTile icon={ScanFace} tone="violet" /><div className="min-w-0 flex-1"><h2 className="text-[14px] font-semibold leading-5">{name}</h2><p className="text-[12px] leading-[18px] text-hr-muted">New face · {when(f.created_at)}</p></div></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="mt-3 grid flex-1 grid-cols-2 gap-2 text-[12px] text-hr-muted"><figure>{picture ? <img src={picture} alt={`Picture taken now for ${name}`} className={box} /> : <span className={`${box} block`} />}<figcaption className="mt-1">Taken now</figcaption></figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <figure>{image ? <img src={image} alt={`Profile photo of ${name}`} className={box} /> : <span className={`${box} flex items-center justify-center`}>No photo</span>}<figcaption className="mt-1">Profile photo</figcaption></figure></div>
      {f.looks_like ? <p className="mt-2 rounded-lg bg-hr-absent-soft px-3 py-2 text-[12px] font-medium leading-[18px] text-hr-absent-ink">This face is already registered for {f.looks_like}.</p> : null}
      <Decide {...rest} />
    </li>
  );
}

function People({ data, onRemove }: { data: PunchOverview; onRemove?: (a: Ask) => void }) {
  const [find, setFind] = useState(""), q = find.trim().toLowerCase();
  const rows = data.people.map((p) => ({ ...p, app: data.devices.find((d) => d.user_id === p.user_id && d.platform === "app" && d.status === "approved"), web: data.devices.find((d) => d.user_id === p.user_id && d.platform === "web" && d.status === "approved"), face: data.faces.find((f) => f.user_id === p.user_id && f.status === "approved") }))
    .filter((p) => (p.app || p.web || p.face) && (!q || `${p.name} ${p.emp_code ?? ""}`.toLowerCase().includes(q)));
  const device = (d: ManagedDevice | undefined, who: string) => (d ? <span className="inline-flex items-center gap-1.5"><span>{d.name ?? "Unknown"}{d.fingerprint ? " · fingerprint" : ""}<span className="block text-[12px] font-normal text-hr-muted">{d.last_used_at ? `Used ${when(d.last_used_at)}` : "Not used yet"}</span></span>{onRemove ? <RemoveButton label={`Remove ${d.name ?? "device"} of ${who}`} onClick={() => onRemove({ title: "Remove this device?", text: `${who} cannot punch with it any more, until they register again and you approve it.`, yes: "Remove", path: `/manage/devices/${d.id}` })} /> : null}</span> : "–");
  return (
    <SectionCard flush title="Devices and faces" subtitle="Everybody may have one phone and one browser" action={<Input aria-label="Search people" className="sm:w-[220px]" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name or code" />}>
      {rows.length ? <DataTable label="Devices and faces" rows={rows} keyOf={(r) => String(r.user_id)} columns={[
        { id: "name", head: "Employee", cell: (r) => <>{r.name}<span className="block text-[12px] font-normal text-hr-muted">{r.emp_code}</span></> },
        { id: "app", head: "Phone", cell: (r) => device(r.app, r.name) }, { id: "web", head: "Browser", cell: (r) => device(r.web, r.name) },
        { id: "face", head: "Face", cell: (r) => (r.face ? <span className="inline-flex items-center gap-1.5"><StatusChip tone="green">Approved</StatusChip>{onRemove ? <RemoveButton label={`Delete the face of ${r.name}`} onClick={() => onRemove({ title: "Delete this face?", text: `${r.name} cannot punch with the face any more, until they add it again and you approve it.`, yes: "Delete", path: `/manage/faces/${r.face!.id}` })} /> : null}</span> : "–") },
      ]} /> : <div className="px-5 pb-4"><EmptyState icon={Users} title={q ? "No one matches your search" : "No approved devices yet"} /></div>}
    </SectionCard>
  );
}
const RemoveButton = ({ label, onClick }: { label: string; onClick: () => void }) => <button type="button" aria-label={label} title={label} onClick={onClick} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-hr-muted hover:bg-hr-absent-soft hover:text-hr-absent-ink"><Trash2 size={15} aria-hidden /></button>;

function Activity({ orgId }: { orgId: string }) {
  const [date, setDate] = useState(getTodayLocalYmd()), [show, setShow] = useState<"punches" | "refusals">("punches");
  const [log, setLog] = useState<PunchLog | null>(null), [error, setError] = useState<string | null>(null);
  useEffect(() => { let here = true; punchApi<PunchLog>(orgId, "/manage/log", { query: { date } }).then((l) => { if (here) { setLog(l); setError(null); } }, (e: Error) => here && setError(e.message)); return () => { here = false; }; }, [orgId, date]);
  const on = (p: "app" | "web") => (p === "app" ? "App" : "Website"), map = (r: { lat: number | null; lng: number | null }) => (r.lat != null && r.lng != null ? <a className="font-semibold text-hr-primary hover:underline" href={mapLink(r.lat, r.lng)} target="_blank" rel="noreferrer">Map</a> : "–");
  return (
    <SectionCard flush title="Activity" subtitle="Accepted punches, and tries the server refused" action={<Input type="date" aria-label="Day" className="sm:w-[170px]" value={date} max={getTodayLocalYmd()} onChange={(e) => e.target.value && setDate(e.target.value)} />}>
      <div className="px-3 pb-2"><FilterTabs label="Kind" value={show} onChange={setShow} options={[{ id: "punches", label: "Punches", count: log?.punches.length }, { id: "refusals", label: "Refused", count: log?.refusals.length }]} /></div>
      {error ? <div className="px-5 pb-4"><ErrorNote>{error}</ErrorNote></div> : !log ? <div className="px-5 pb-4"><SkeletonRows /></div> : show === "punches" ? (
        log.punches.length ? <DataTable label="Punches" rows={log.punches} keyOf={(r) => String(r.id)} columns={[
          { id: "name", head: "Employee", cell: (r) => r.name }, { id: "at", head: "Time", phone: "aside", cell: (r) => <StatusChip tone={r.action === "in" ? "green" : "amber"}>{r.action === "in" ? "In" : "Out"} {fmtTime(r.at)}</StatusChip> },
          { id: "place", head: "Place", cell: (r) => `${r.place}, ${r.distance_m} m from the point` }, { id: "how", head: "How", cell: (r) => `${METHOD_NAME[r.method]} · ${on(r.platform)}` }, { id: "map", head: "Position", cell: map },
        ]} /> : <div className="px-5 pb-4"><EmptyState icon={MapPin} title="No punches from the app or website on this day" /></div>
      ) : log.refusals.length ? <DataTable label="Refused tries" rows={log.refusals} keyOf={(r) => String(r.id)} columns={[
        { id: "name", head: "Employee", cell: (r) => r.name }, { id: "at", head: "Time", phone: "aside", cell: (r) => fmtTime(r.at) }, { id: "why", head: "Why", cell: (r) => r.message }, { id: "on", head: "From", cell: (r) => on(r.platform) }, { id: "map", head: "Position", cell: map },
      ]} /> : <div className="px-5 pb-4"><EmptyState icon={Check} tone="green" title="No refused tries on this day" /></div>}
    </SectionCard>
  );
}
