"use client";

import { useState, type FormEvent } from "react";
import { FaBoxOpen, FaBoxesStacked, FaCheck, FaPen } from "react-icons/fa6";
import { sendAssets } from "@/lib/employeeAssets";
import type { AssetPerson, CompanyAsset } from "@/lib/assetManagement";
import { ASSET_TYPES, AssetPicture, assetType, Choice, ErrorNote, FIELD, LABEL, PhotoInput } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { useSend } from "@/components/portal-dashboard/employee-portal/assets/requestItems";
import { Actions, Field } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import { FormPanel, SearchBox } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { PeoplePicker } from "./parts";

const SOFTWARE = ["software", "email"];
const plural = (n: number) => `${n} asset${n === 1 ? "" : "s"}`;
type Common = { orgId: string; onClose: () => void; onDone: (message: string) => void };

/** Give assets to people: something new, or items that are in stock. `itemId` starts with that item chosen. */
export function AssignForm({ orgId, items, people, itemId = null, onClose, onDone }: Common & { items: CompanyAsset[]; people: AssetPerson[]; itemId?: number | null }) {
  const stock = items.filter((i) => i.status === "available");
  const [source, setSource] = useState<"new" | "stock">(itemId || stock.length ? "stock" : "new");
  const choose = <Choice label="Where it comes from" value={source} onChange={setSource} options={[{ id: "stock", label: `From stock (${stock.length})` }, { id: "new", label: "Something new" }]} />;
  return (
    <FormPanel icon={<FaBoxOpen />} title="Assign assets" subtitle="They see it on their Assets page straight away" busy={false} onClose={onClose}>
      {choose}
      {source === "new" ? <ItemFields orgId={orgId} people={people} recipients onClose={onClose} onDone={onDone} /> : <StockFields orgId={orgId} stock={stock} people={people} itemId={itemId} onClose={onClose} onDone={onDone} />}
    </FormPanel>
  );
}

export const AddItemForm = (p: Common) => (
  <FormPanel icon={<FaBoxesStacked />} title="Add to stock" subtitle="Hardware or software nobody has yet" busy={false} onClose={p.onClose}><ItemFields {...p} /></FormPanel>
);

export const EditItemForm = ({ item, ...p }: Common & { item: CompanyAsset }) => (
  <FormPanel icon={<FaPen />} title="Edit asset" subtitle={item.holder_name ? `${item.holder_name} sees the changes too` : item.asset_name} busy={false} onClose={p.onClose}><ItemFields {...p} item={item} /></FormPanel>
);

function StockFields({ orgId, stock, people, itemId, onClose, onDone }: Common & { stock: CompanyAsset[]; people: AssetPerson[]; itemId: number | null }) {
  const [picked, setPicked] = useState<number[]>(itemId ? [itemId] : []);
  const [who, setWho] = useState<number[]>([]);
  const [given, setGiven] = useState("");
  const [search, setSearch] = useState("");
  const { busy, error, setError, run } = useSend(orgId, onDone);
  const q = search.trim().toLowerCase();
  const shown = stock.filter((i) => picked.includes(i.id) || !q || `${i.asset_name} ${i.serial_number ?? ""} ${assetType(i.asset_type).label}`.toLowerCase().includes(q));
  function submit(e: FormEvent) {
    e.preventDefault();
    const ids = picked.filter((id) => stock.some((i) => i.id === id));
    if (!ids.length) return setError("Choose at least one asset.");
    if (!who.length) return setError("Choose who gets it.");
    void run(() => sendAssets(orgId, "POST", "/asset-management/assign", { item_ids: ids, employee_id: who[0], given_at: given || null }), `${plural(ids.length)} assigned to ${people.find((p) => p.id === who[0])?.name}.`);
  }
  if (!stock.length) return <p className="rounded-xl border border-dashed border-hr-field py-8 text-center text-[12.5px] text-hr-muted">Nothing is in stock. Choose “Something new” instead.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset className="min-w-0">
        <legend className={LABEL}>Which assets? {picked.length ? <span className="font-normal text-hr-muted">({picked.length} chosen)</span> : null}</legend>
        {stock.length > 6 ? <SearchBox value={search} onChange={setSearch} placeholder="Search name, type or serial number" className="mb-2" /> : null}
        <ul className="grid max-h-[250px] gap-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-color:var(--color-hr-field)_transparent] [scrollbar-width:thin] sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((i) => {
            const on = picked.includes(i.id);
            return (
              <li key={i.id} className="min-w-0">
                <label className={`flex h-full cursor-pointer items-center gap-2.5 rounded-xl border py-2 pl-3 pr-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-hr-primary/40 ${on ? "border-hr-primary bg-hr-fill" : "border-hr-line bg-white hover:border-hr-primary/50"}`}>
                  <input type="checkbox" checked={on} disabled={busy} onChange={() => { setError(null); setPicked(on ? picked.filter((x) => x !== i.id) : [...picked, i.id]); }} className="h-[18px] w-[18px] shrink-0 accent-hr-primary outline-none" />
                  <AssetPicture type={i.asset_type} url={i.asset_image_url} name="" className="h-9 w-9 shrink-0 rounded-lg" iconClassName="text-[15px]" />
                  <span className="min-w-0"><span className="block truncate text-[12.5px] font-semibold leading-5">{i.asset_name}</span><span className="block truncate text-[11.5px] leading-4 text-hr-muted">{[assetType(i.asset_type).label, i.serial_number].filter(Boolean).join(" · ")}</span></span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <fieldset className="min-w-0"><legend className={LABEL}>Who gets it?</legend><PeoplePicker people={people} value={who} onChange={(ids) => { setError(null); setWho(ids); }} many={false} disabled={busy} /></fieldset>
      <Field label="Given on" hint="Empty means right now" className="sm:max-w-[280px]"><input type="datetime-local" className={FIELD} value={given} disabled={busy} onChange={(e) => setGiven(e.target.value)} /></Field>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Actions busy={busy} onClose={onClose} label="Assign" icon={<FaCheck aria-hidden />} />
    </form>
  );
}

/** Details of an item. With `recipients` each chosen person gets one; without, it goes to stock; with `item` it is edited. */
function ItemFields({ orgId, item, people = [], recipients = false, onClose, onDone }: Common & { item?: CompanyAsset; people?: AssetPerson[]; recipients?: boolean }) {
  const [kind, setKind] = useState<"hardware" | "software">(item?.asset_kind ?? "hardware");
  const [f, setF] = useState({
    asset_type: item?.asset_type ?? "laptop", asset_name: item?.asset_name ?? "", serial_number: item?.serial_number ?? "", asset_condition: item?.asset_condition ?? "",
    purchased_on: item?.purchased_on ?? "", expires_on: item?.expires_on ?? "", notes: item?.notes ?? "", quantity: "1", given_at: "",
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [who, setWho] = useState<number[]>([]);
  const { busy, error, setError, run } = useSend(orgId, onDone);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setError(null); setF((old) => ({ ...old, [k]: e.target.value })); };
  const software = kind === "software";
  const count = recipients ? who.length : item ? 1 : Number(f.quantity);

  function submit(e: FormEvent) {
    e.preventDefault();
    const name = f.asset_name.trim();
    if (!name) return setError("Write the name.");
    if (recipients && !who.length) return setError("Choose who gets it.");
    if (!Number.isInteger(count) || count < 1 || count > 100) return setError(recipients ? "Choose 100 people or fewer." : "How many must be from 1 to 100.");
    if (count > 1 && f.serial_number.trim()) return setError(`A ${software ? "licence key" : "serial number"} belongs to one item. Leave it empty to add several.`);
    if (f.purchased_on && f.expires_on && f.expires_on < f.purchased_on) return setError(`The ${software ? "licence" : "warranty"} ends before the purchase date.`);
    const body = new FormData();
    const { quantity, given_at, ...details } = f;
    for (const [k, v] of Object.entries({ ...details, asset_condition: software ? "" : f.asset_condition, ...(item ? {} : recipients ? { given_at, employee_ids: JSON.stringify(who) } : { quantity }) })) body.append(k, String(v).trim());
    if (photo) body.append("photo", photo);
    void run(() => sendAssets(orgId, item ? "PATCH" : "POST", item ? `/asset-management/items/${item.id}` : "/asset-management/items", body),
      item ? `${name} was saved.` : recipients ? `${name} assigned to ${who.length === 1 ? people.find((p) => p.id === who[0])?.name : `${who.length} people`}.` : `${count > 1 ? `${count} × ` : ""}${name} added to stock.`);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="sm:max-w-[320px]"><Choice label="Kind" value={kind} disabled={busy} onChange={(k) => { setKind(k); setF((old) => ({ ...old, asset_type: k === "software" ? "software" : "laptop" })); }} options={[{ id: "hardware", label: "Hardware" }, { id: "software", label: "Software" }]} /></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Type" required><select className={FIELD} value={f.asset_type} disabled={busy} onChange={set("asset_type")}>{ASSET_TYPES.filter((t) => SOFTWARE.includes(t.id) === software).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
        <Field label="Name" required className="xl:col-span-2"><input className={FIELD} maxLength={250} value={f.asset_name} disabled={busy} onChange={set("asset_name")} placeholder={software ? "e.g. Adobe Creative Cloud" : "e.g. Dell Latitude 5420"} /></Field>
        <Field label={software ? "Licence or account" : "Serial number"}><input className={FIELD} maxLength={120} value={f.serial_number} disabled={busy} onChange={set("serial_number")} /></Field>
        {software ? null : <Field label="Condition"><select className={FIELD} value={f.asset_condition} disabled={busy} onChange={set("asset_condition")}><option value="">Not set</option><option value="new">New</option><option value="good">Good</option><option value="fair">Fair</option></select></Field>}
        <Field label="Bought on"><input type="date" className={FIELD} value={f.purchased_on} disabled={busy} onChange={set("purchased_on")} /></Field>
        <Field label={software ? "Licence ends" : "Warranty ends"}><input type="date" className={FIELD} value={f.expires_on} disabled={busy} onChange={set("expires_on")} /></Field>
        {item ? null : recipients ? <Field label="Given on" hint="Empty means right now"><input type="datetime-local" className={FIELD} value={f.given_at} disabled={busy} onChange={set("given_at")} /></Field>
          : <Field label="How many?" required><input type="number" inputMode="numeric" min={1} max={100} className={FIELD} value={f.quantity} disabled={busy} onChange={set("quantity")} /></Field>}
        <Field label="Notes" className="sm:col-span-2"><input className={FIELD} maxLength={600} value={f.notes} disabled={busy} onChange={set("notes")} placeholder={software ? "Plan, who pays for it…" : "Colour, what comes with it…"} /></Field>
        <div className="sm:col-span-2"><PhotoInput photo={photo} onPick={setPhoto} onProblem={setError} label={item?.asset_image_url ? "New photo" : "Photo"} /></div>
      </div>
      {recipients ? <fieldset className="min-w-0"><legend className={LABEL}>Who gets it? <span className="font-normal text-hr-muted">Each person gets one</span></legend><PeoplePicker people={people} value={who} onChange={(ids) => { setError(null); setWho(ids); }} many disabled={busy} /></fieldset> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Actions busy={busy} onClose={onClose} label={item ? "Save changes" : recipients ? "Assign" : "Add to stock"} icon={<FaCheck aria-hidden />} />
    </form>
  );
}
