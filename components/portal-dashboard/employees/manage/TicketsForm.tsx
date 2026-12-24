"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { FaCheck, FaTicket } from "react-icons/fa6";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { fmtDate } from "@/lib/employeePortal";
import { assignRegularizationTokens, fetchEmployeeRegularizationBalance, updateRegularizationTokens } from "@/services/regularization";
import { useSave } from "./EmployeeForms";
import { FormFooter, FormPanel, PickRow, SearchBox, Spinner, type Person } from "./employeesUi";

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Last day of the month that is `months` calendar months on, counting the starting one. */
const endAfter = (from: string, months: number) => { const [y, m] = from.split("-").map(Number); return ymd(new Date(y, m - 1 + months, 0)); };
const long = (d: string) => fmtDate(d, { day: "numeric", month: "short", year: "numeric" });

type TicketRecord = { used: number; from: string; to: string };

/** Regularization tickets: give them to many people at once, or correct one person's. */
export default function TicketsForm({ orgId, people, onClose, onDone }: { orgId: number; people: Person[]; onClose: () => void; onDone: (message: string) => void }) {
  const [mode, setMode] = useState<"give" | "change">("give");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [count, setCount] = useState("6");
  const [record, setRecord] = useState<TicketRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const { busy, error, setError, save } = useSave();
  const give = mode === "give";
  const [from] = useState(() => ymd(new Date()));
  const to = endAfter(from, 6);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? people.filter((p) => `${p.name} ${p.code} ${p.role} ${p.email}`.toLowerCase().includes(s)) : people;
  }, [people, q]);
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id));
  const one = give ? null : people.find((p) => picked.has(p.id)) ?? null;

  function switchMode(next: "give" | "change") {
    latest.current++;
    setMode(next); setPicked(new Set()); setRecord(null); setLoading(false); setError(null); setCount("6");
  }

  function pick(id: string) {
    if (busy) return;
    if (give) {
      setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n; });
      return;
    }
    const turn = ++latest.current;
    setPicked(new Set([id])); setRecord(null); setError(null); setLoading(true);
    fetchEmployeeRegularizationBalance(localStorage.getItem("token") ?? "", orgId, Number(id))
      .then((r) => {
        if (turn !== latest.current) return;
        const start = r.valid_from ?? `${from.slice(0, 8)}01`;
        setCount(String(r.balance ?? 0));
        setRecord({ used: Number(r.used ?? 0), from: start, to: r.valid_to ?? endAfter(start, 6) });
      })
      .catch((e: unknown) => turn === latest.current && setError(e instanceof Error ? e.message : "Could not load this person's tickets."))
      .finally(() => turn === latest.current && setLoading(false));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(count);
    if (count.trim() === "" || !Number.isInteger(n) || n < 0) return setError("Tickets must be a whole number, 0 or more.");
    if (give) {
      return void save(async (token) => {
        const res = await assignRegularizationTokens(token, orgId, [...picked].map((id) => ({ user_id: Number(id), balance: n, valid_from: from, valid_to: to })));
        onDone(res.message || `Tickets given to ${picked.size} people.`);
      });
    }
    if (!one || !record) return;
    if (n < record.used) return setError(`${one.name} has already used ${record.used}, so the total can't be lower than that.`);
    if (!record.from || !record.to) return setError("Choose both dates.");
    void save(async (token) => {
      const res = await updateRegularizationTokens(token, orgId, { user_id: Number(one.id), balance: n, valid_from: record.from, valid_to: record.to });
      onDone(res.message || `Tickets changed for ${one.name}.`);
    });
  }

  return (
    <FormPanel icon={<FaTicket />} title="Regularization tickets" subtitle="Each ticket lets a person ask for one attendance correction" busy={busy} onClose={onClose}>
      <div role="group" aria-label="What to do" className="grid grid-cols-2 gap-1 rounded-xl bg-[#ece5f5] p-1 sm:max-w-[420px]">
        {([["give", "Give tickets"], ["change", "Change one person"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mode === id} disabled={busy} onClick={() => switchMode(id)} className={`h-9 rounded-lg px-2 text-[12px] font-semibold transition ${mode === id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>{label}</button>
        ))}
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-2xl border border-[#e9e0ee] bg-white/50 p-3">
          <div className="flex gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Search name, code or role" className="min-w-0 flex-1" />
            {give ? <button type="button" className={`${BTN.plain} h-10!`} disabled={busy || !shown.length} onClick={() => setPicked((p) => { const n = new Set(p); shown.forEach((x) => (allShown ? n.delete(x.id) : n.add(x.id))); return n; })}>{allShown ? "Clear" : "Select all"}</button> : null}
          </div>
          <ul role={give ? "group" : "radiogroup"} aria-label="People" className="mt-3 grid max-h-[300px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 2xl:grid-cols-3">
            {shown.map((p) => <PickRow key={p.key} person={p} on={picked.has(p.id)} many={give} onPick={() => pick(p.id)} />)}
          </ul>
          {!shown.length ? <p className="py-8 text-center text-[12.5px] text-[#4a4d78]">No one matches your search.</p> : null}
        </div>

        <div className="flex min-w-0 flex-col rounded-2xl border border-[#e2d8f5] bg-[#f6f2ff] p-4">
          <p className="text-[13.5px] font-bold leading-5">{give ? `${picked.size} ${picked.size === 1 ? "person" : "people"} selected` : one ? one.name : "Choose a person"}</p>
          {!give && !record ? <p className="mt-1 text-[12px] leading-[18px] text-[#4a4d78]">{loading ? "Loading their tickets…" : one ? "" : "Their tickets and dates will show here."}</p> : (
            <div className="mt-3 space-y-3">
              {record ? <p className="rounded-xl bg-white px-3 py-2 text-[12.5px]"><b className="tabular-nums">{record.used}</b> already used</p> : null}
              <label className="block"><span className={LABEL}>{give ? "Tickets for each person" : "Total tickets"}</span><input type="number" min={record?.used ?? 0} step={1} inputMode="numeric" className={FIELD} value={count} disabled={busy} onChange={(e) => setCount(e.target.value)} /></label>
              {give ? <p className="text-[12px] leading-[19px] text-[#4a4d78]">Valid for 6 months:<b className="block font-semibold text-[#0b0b4f]">{long(from)} – {long(to)}</b><span className="mt-2.5 block rounded-xl bg-[#ffe6c4] px-3 py-2 font-medium text-[#7d3c05]">This replaces the tickets they have now and sets used tickets back to 0.</span></p> : record ? (
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-1">
                  <label className="block"><span className={LABEL}>Valid from</span><input type="date" className={FIELD} value={record.from} disabled={busy} onChange={(e) => { const v = e.target.value; setRecord({ ...record, from: v, to: v && (record.to < v || record.to > endAfter(v, 12)) ? endAfter(v, 6) : record.to }); }} /></label>
                  <label className="block"><span className={LABEL}>Valid to</span><input type="date" className={FIELD} min={record.from || undefined} max={record.from ? endAfter(record.from, 12) : undefined} value={record.to} disabled={busy || !record.from} onChange={(e) => setRecord({ ...record, to: e.target.value })} /></label>
                </div>
              ) : null}
            </div>
          )}
          <div className="mt-auto pt-4"><FormFooter>
            <button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Cancel</button>
            <button type="submit" className={BTN.primary} disabled={busy || (give ? !picked.size : !record)}>{busy ? <Spinner /> : <FaCheck aria-hidden />}{give ? "Give tickets" : "Save"}</button>
          </FormFooter></div>
        </div>
      </form>
    </FormPanel>
  );
}
