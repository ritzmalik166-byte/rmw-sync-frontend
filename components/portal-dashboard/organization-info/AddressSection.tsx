"use client";

import { useState } from "react";
import { FaLocationDot, FaPen, FaPlus } from "react-icons/fa6";
import { AREA, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { Spinner, Star } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { fmtDate } from "@/lib/employeePortal";
import { createOrganizationAddress, updateOrganizationAddress, type OrganizationAddress } from "@/services/organization";
import { CARD_GRID, EDIT_BTN, EmptyBox, LoadingRows, TILE, messageOf, signedIn, type Loaded } from "./infoUi";

const nameOf = (a: OrganizationAddress) => [a.city, a.state].map((v) => v?.trim()).filter(Boolean).join(", ") || "Address";

export default function AddressSection({ orgId, list, canEdit, notify }: { orgId: number; list: Loaded<OrganizationAddress>; canEdit: boolean; notify: (message: string | null) => void }) {
  const [form, setForm] = useState<OrganizationAddress | "new" | null>(null);
  const { rows, error } = list;
  const open = (what: OrganizationAddress | "new") => { notify(null); setForm(what); };
  const add = canEdit ? <button type="button" onClick={() => open("new")} className={BTN.primary}><FaPlus aria-hidden /> <span>Add<span className="max-sm:sr-only"> address</span></span></button> : null;

  return (
    <HomeCard icon={<FaLocationDot />} iconClassName="bg-[#ffdcb5] text-[15px]! text-[#c85a00]" title="Office addresses" subtitle={rows ? plural(rows.length, "location") : "Offices, branches and warehouses"} action={rows?.length ? add : null}>
      {error ? <div className="mb-3"><ErrorNote>{error} <button type="button" onClick={() => void list.reload()} className="ml-1 font-semibold underline">Try again</button></ErrorNote></div> : null}
      {!rows ? (error ? null : <LoadingRows />) : rows.length ? (
        <ul className={CARD_GRID}>
          {rows.map((a) => (
            <li key={String(a.id)} className={TILE}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8b5cf6] to-[#5a34cb] text-[15px] text-white" aria-hidden><FaLocationDot /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[13.5px] font-semibold leading-5 [overflow-wrap:anywhere]">{nameOf(a)}</h3>
                  {a.address_line?.trim() ? <p className="mt-1 whitespace-pre-line text-[12.5px] leading-5 text-[#23265a] [overflow-wrap:anywhere]">{a.address_line.trim()}</p> : null}
                  <p className="mt-0.5 text-[12px] leading-[18px] text-[#4a4d78] [overflow-wrap:anywhere]">{[a.district, a.country, a.zip_code].map((v) => v?.trim()).filter(Boolean).join(", ")}</p>
                  {a.updated_at ? <p className="mt-1.5 text-[11.5px] leading-4 text-[#5c5f82]">Updated {fmtDate(a.updated_at)}</p> : null}
                </div>
                {canEdit ? <button type="button" onClick={() => open(a)} aria-label={`Edit ${nameOf(a)}`} title="Edit" className={EDIT_BTN}><FaPen aria-hidden /></button> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyBox icon={<FaLocationDot />} title="No addresses yet" action={add}>{canEdit ? "Add your first office or branch." : null}</EmptyBox>}
      {canEdit ? null : <p className="mt-3 text-[12px] text-[#4a4d78]">Only the organization owner can add or change addresses.</p>}
      {form ? <AddressSheet orgId={orgId} address={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={(m) => { setForm(null); notify(m); void list.reload(); }} /> : null}
    </HomeCard>
  );
}

const FIELDS = [
  { key: "city", label: "City", auto: "address-level2" }, { key: "district", label: "District", auto: "off" },
  { key: "state", label: "State", auto: "address-level1" }, { key: "country", label: "Country", auto: "country-name" },
] as const;

function AddressSheet({ orgId, address, onClose, onSaved }: { orgId: number; address: OrganizationAddress | null; onClose: () => void; onSaved: (message: string) => void }) {
  const [f, setF] = useState({
    address_line: address?.address_line ?? "", city: address?.city ?? "", district: address?.district ?? "", state: address?.state ?? "", country: address?.country ?? "", zip_code: address?.zip_code ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF((old) => ({ ...old, [key]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const missing = FIELDS.find((x) => !f[x.key].trim());
    if (missing) return setError(`Please enter the ${missing.label.toLowerCase()}.`);
    setSaving(true);
    setError(null);
    try {
      const body = { ...f, org_id: orgId };
      if (address) await updateOrganizationAddress(signedIn(), { ...body, organization_address_id: address.id });
      else await createOrganizationAddress(signedIn(), body);
      onSaved(address ? "The address was updated." : "The address was added.");
    } catch (err) {
      setError(messageOf(err, "Could not save the address."));
      setSaving(false);
    }
  }

  return (
    <LeaveSheet icon={<FaLocationDot />} title={address ? "Edit address" : "Add address"} subtitle={address ? nameOf(address) : "An office, branch or warehouse"} busy={saving} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={saving} onClick={onClose}>Cancel</button><button type="submit" form="address-form" className={BTN.primary} disabled={saving}>{saving ? <Spinner /> : null}{address ? "Save changes" : "Add address"}</button></>}>
      <form id="address-form" onSubmit={save} className="space-y-4">
        <label className="block"><span className={LABEL}>Street address <span className="font-normal text-[#4a4d78]">(optional)</span></span>
          <textarea className={AREA} rows={3} autoComplete="street-address" value={f.address_line} onChange={set("address_line")} placeholder="Building, street, area" disabled={saving} /></label>
        <div className="grid gap-4 min-[400px]:grid-cols-2 min-[400px]:gap-x-3">
          {FIELDS.map((x) => (
            <label key={x.key} className="block min-w-0"><span className={LABEL}>{x.label}<Star /></span>
              <input className={FIELD} autoComplete={x.auto} value={f[x.key]} onChange={set(x.key)} required disabled={saving} /></label>
          ))}
          <label className="block min-w-0"><span className={LABEL}>PIN code <span className="font-normal text-[#4a4d78]">(optional)</span></span>
            <input className={FIELD} autoComplete="postal-code" value={f.zip_code} onChange={set("zip_code")} disabled={saving} /></label>
        </div>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </LeaveSheet>
  );
}
