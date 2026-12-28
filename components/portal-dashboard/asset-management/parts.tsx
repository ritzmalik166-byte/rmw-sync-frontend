"use client";

import { useState } from "react";
import { FaBan, FaBoxesStacked, FaScrewdriverWrench, FaTriangleExclamation, FaUserCheck } from "react-icons/fa6";
import type { AssetPerson, ItemStatus } from "@/lib/assetManagement";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { SearchBox } from "@/components/portal-dashboard/employees/manage/employeesUi";

export const STATUS: Record<ItemStatus, { label: string; icon: React.ReactNode; cls: string }> = {
  available: { label: "In stock", icon: <FaBoxesStacked />, cls: "bg-[#c9ecd0] text-[#0a7040]" }, assigned: { label: "In use", icon: <FaUserCheck />, cls: "bg-[#ece5ff] text-[#4a29b0]" },
  repair: { label: "In repair", icon: <FaScrewdriverWrench />, cls: "bg-[#ffe6c4] text-[#94480a]" }, lost: { label: "Lost", icon: <FaTriangleExclamation />, cls: "bg-[#fdd9de] text-[#b80f36]" },
  retired: { label: "Retired", icon: <FaBan />, cls: "bg-[#e9e5f1] text-[#4a4d78]" },
};

/** Search and tick people. With `many` off only one can be chosen. */
export function PeoplePicker({ people, value, onChange, many, disabled = false }: { people: AssetPerson[]; value: number[]; onChange: (ids: number[]) => void; many: boolean; disabled?: boolean }) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const chosen = new Set(value);
  const shown = people.filter((p) => !q || `${p.name} ${p.code ?? ""}`.toLowerCase().includes(q));
  const pick = (id: number) => onChange(many ? (chosen.has(id) ? value.filter((v) => v !== id) : [...value, id]) : [id]);
  return (
    <div>
      <SearchBox value={search} onChange={setSearch} placeholder="Search name or code" />
      <p className="flex min-h-9 items-center justify-between gap-3 text-[12px] text-[#4a4d78]" aria-live="polite">
        <span className="min-w-0 truncate">{value.length ? <><b className="text-[#0b0b4f]">{many && value.length > 1 ? `${value.length} people` : people.find((p) => p.id === value[0])?.name}</b> chosen</> : "No one chosen yet"}</span>
        {value.length ? <button type="button" disabled={disabled} onClick={() => onChange([])} className="shrink-0 py-1 font-semibold text-[#5a34cb] hover:underline">Clear</button> : null}
      </p>
      {shown.length ? (
        <ul className="grid max-h-[250px] gap-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-color:#cdbff5_transparent] [scrollbar-width:thin] sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => {
            const on = chosen.has(p.id);
            return (
              <li key={p.id} className="min-w-0">
                <label className={`flex h-full cursor-pointer items-center gap-2.5 rounded-xl border py-2 pl-3 pr-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-[#6b42e0]/40 ${on ? "border-[#6b42e0] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/70 hover:border-[#5a34cb]/50"}`}>
                  <input type={many ? "checkbox" : "radio"} disabled={disabled} checked={on} onChange={() => pick(p.id)} className="h-[18px] w-[18px] shrink-0 accent-[#5a34cb] outline-none" />
                  <UserAvatar view={false} name={p.name} image={p.image} className="h-8 w-8 shrink-0 rounded-full text-[13.5px]" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-semibold leading-5">{p.name}</span><span className="block truncate text-[11.5px] leading-4 text-[#4a4d78]">{[p.code, p.held ? `has ${p.held}` : "has none"].filter(Boolean).join(" · ")}</span></span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : <p className="rounded-xl border border-dashed border-[#ddd3e2] py-6 text-center text-[12.5px] text-[#4a4d78]">No one matches.</p>}
    </div>
  );
}
