/* Coded product "screenshots". Crisp at any size, no image files needed. */

import type { ReactNode } from "react";

const avatarColors = ["#6E2BF2", "#C026D3", "#2EE6A8", "#FF7A59", "#F5B941", "#E879F9"];

function Avatar({ name, i = 0, size = 28 }: { name: string; i?: number; size?: number }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38, background: avatarColors[i % avatarColors.length] }}
    >
      {initials}
    </span>
  );
}

function WindowChrome({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-30px_rgba(16,12,60,0.45)] ${className}`}>
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
        <span className="ml-3 truncate rounded-md bg-white px-3 py-0.5 text-[10px] text-slate-400 ring-1 ring-slate-200">
          app.rmwsync.com/{title}
        </span>
      </div>
      {children}
    </div>
  );
}

const statusStyle: Record<string, string> = {
  Present: "bg-emerald-50 text-emerald-600",
  Late: "bg-amber-50 text-amber-600",
  "Half Day": "bg-orange-50 text-orange-600",
  "Short Leave": "bg-sky-50 text-sky-600",
  Absent: "bg-rose-50 text-rose-600",
  Approved: "bg-emerald-50 text-emerald-600",
  Pending: "bg-amber-50 text-amber-600",
  Rejected: "bg-rose-50 text-rose-600",
};

function Pill({ label }: { label: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyle[label] ?? "bg-slate-100 text-slate-600"}`}>{label}</span>;
}

/* ---------------- Dashboard (hero) ---------------- */

export function DashboardMock() {
  const bars = [62, 78, 70, 88, 92, 74, 96, 84, 90, 80, 94, 88];
  return (
    <WindowChrome title="dashboard/home">
      <div className="grid grid-cols-[52px_1fr] sm:grid-cols-[150px_1fr]">
        <aside className="hidden min-h-full flex-col gap-1 bg-ink p-3 text-[11px] text-slate-400 sm:flex">
          <div className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-white">
            <span className="h-5 w-5 rounded-md bg-gradient-to-br from-brand to-brand-2" /> RMWSync
          </div>
          {["Home", "Attendance", "Leaves", "Employees", "Teams", "Tasks", "Payroll", "Settings"].map((item, i) => (
            <div key={item} className={`rounded-lg px-2.5 py-1.5 ${i === 1 ? "bg-white/10 text-white" : ""}`}>
              {item}
            </div>
          ))}
        </aside>
        <aside className="flex flex-col items-center gap-2 bg-ink py-3 sm:hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className={`h-6 w-6 rounded-lg ${i === 1 ? "bg-brand" : "bg-white/10"}`} />
          ))}
        </aside>
        <div className="space-y-3 bg-slate-50/60 p-3 sm:p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400">Today · Thu, 04 Dec</p>
              <p className="font-display text-sm font-semibold text-ink">Attendance overview</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-600">
              <span className="lp-ping relative h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live sync
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { l: "Present", v: "86", c: "text-emerald-600" },
              { l: "Late", v: "7", c: "text-amber-600" },
              { l: "On leave", v: "4", c: "text-sky-600" },
              { l: "Absent", v: "3", c: "text-rose-600" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-white p-2.5 ring-1 ring-slate-100">
                <p className="text-[10px] text-slate-400">{s.l}</p>
                <p className={`font-display text-lg font-semibold ${s.c}`}>{s.v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-white p-3 ring-1 ring-slate-100">
            <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400">
              <span className="font-semibold text-ink">Monthly presence</span>
              <span>Jan – Dec</span>
            </div>
            <div className="flex h-20 items-end gap-1.5">
              {bars.map((h, i) => (
                <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-brand to-brand-2 lp-bar" style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-white ring-1 ring-slate-100">
            {[
              { n: "Aarav Mehta", t: "09:12", s: "Present" },
              { n: "Diya Sharma", t: "09:51", s: "Late" },
              { n: "Kabir Singh", t: "10:42", s: "Half Day" },
            ].map((r, i) => (
              <div key={r.n} className="flex items-center gap-2 border-b border-slate-50 px-3 py-2 text-[11px] last:border-0">
                <Avatar name={r.n} i={i} size={22} />
                <span className="flex-1 font-medium text-ink">{r.n}</span>
                <span className="text-slate-400">{r.t}</span>
                <Pill label={r.s} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </WindowChrome>
  );
}

/* ---------------- Slider screens ---------------- */

export function AttendanceMock() {
  const days = Array.from({ length: 28 }, (_, i) => {
    if (i % 7 === 6) return "off";
    if ([3, 11, 19].includes(i)) return "late";
    if (i === 15) return "half";
    if (i === 23) return "leave";
    return "ok";
  });
  const color: Record<string, string> = {
    ok: "bg-emerald-400",
    late: "bg-amber-400",
    half: "bg-orange-400",
    leave: "bg-sky-400",
    off: "bg-slate-200",
  };
  return (
    <WindowChrome title="attendance/aarav-mehta">
      <div className="grid gap-3 p-4 sm:grid-cols-[1fr_1.2fr]">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2">
            <Avatar name="Aarav Mehta" size={34} />
            <div>
              <p className="text-xs font-semibold text-ink">Aarav Mehta</p>
              <p className="text-[10px] text-slate-400">Design · General Shift 09:30–18:30</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {days.map((d, i) => (
              <span key={i} className={`aspect-square rounded-md ${color[d]} lp-pop`} style={{ animationDelay: `${i * 25}ms` }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[9px] text-slate-500">
            {[
              ["bg-emerald-400", "Present"],
              ["bg-amber-400", "Late"],
              ["bg-orange-400", "Half day"],
              ["bg-sky-400", "Leave"],
            ].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-sm ${c}`} />
                {l}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Worked", "176h"],
              ["Avg in", "09:24"],
              ["Lates", "3 → 1 leave"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-white p-2 ring-1 ring-slate-100">
                <p className="text-[9px] text-slate-400">{l}</p>
                <p className="text-xs font-semibold text-ink">{v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-white p-3 ring-1 ring-slate-100">
            <p className="mb-2 text-[10px] font-semibold text-ink">Daily hours</p>
            <svg viewBox="0 0 200 70" className="h-20 w-full">
              <defs>
                <linearGradient id="lp-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#6E2BF2" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6E2BF2" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 40 L20 30 L40 34 L60 22 L80 28 L100 18 L120 26 L140 14 L160 22 L180 12 L200 18 L200 70 L0 70 Z" fill="url(#lp-area)" />
              <path className="lp-draw" d="M0 40 L20 30 L40 34 L60 22 L80 28 L100 18 L120 26 L140 14 L160 22 L180 12 L200 18" fill="none" stroke="#6E2BF2" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="rounded-xl bg-white ring-1 ring-slate-100">
            {[
              ["01 Dec", "09:18", "18:41", "Present"],
              ["02 Dec", "09:52", "18:35", "Late"],
              ["03 Dec", "09:20", "17:55", "Short Leave"],
            ].map(([d, i, o, s]) => (
              <div key={d} className="flex items-center justify-between border-b border-slate-50 px-3 py-1.5 text-[10px] last:border-0">
                <span className="w-12 font-medium text-ink">{d}</span>
                <span className="text-slate-400">{i}</span>
                <span className="text-slate-400">{o}</span>
                <Pill label={s} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </WindowChrome>
  );
}

export function LeaveMock() {
  return (
    <WindowChrome title="leaves/requests">
      <div className="grid gap-3 p-4 sm:grid-cols-[1fr_1.3fr]">
        <div className="space-y-2">
          {[
            ["Casual", 6, 12, "from-brand to-brand-2"],
            ["Sick", 4, 8, "from-mint to-brand-2"],
            ["Comp-off", 2, 3, "from-coral to-amber-400"],
            ["Regularization", 1, 2, "from-fuchsia-500 to-brand"],
          ].map(([l, used, total, g]) => (
            <div key={l as string} className="rounded-xl bg-slate-50 p-3">
              <div className="flex justify-between text-[10px]">
                <span className="font-semibold text-ink">{l}</span>
                <span className="text-slate-400">
                  {(total as number) - (used as number)} of {total} left
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className={`lp-grow h-full rounded-full bg-gradient-to-r ${g}`} style={{ width: `${((total as number) - (used as number)) / (total as number) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-white ring-1 ring-slate-100">
          <div className="border-b border-slate-100 px-3 py-2 text-[11px] font-semibold text-ink">Awaiting your review</div>
          {[
            { n: "Diya Sharma", t: "Casual · 08–09 Dec", s: "Pending" },
            { n: "Rohan Gupta", t: "Comp-off · 13 Dec", s: "Approved" },
            { n: "Meera Iyer", t: "Regularization · 02 Dec", s: "Pending" },
            { n: "Kabir Singh", t: "Sick · 01 Dec", s: "Rejected" },
          ].map((r, i) => (
            <div key={r.n} className="flex items-center gap-2 border-b border-slate-50 px-3 py-2 last:border-0">
              <Avatar name={r.n} i={i + 1} size={24} />
              <div className="flex-1">
                <p className="text-[11px] font-medium text-ink">{r.n}</p>
                <p className="text-[9px] text-slate-400">{r.t}</p>
              </div>
              {r.s === "Pending" ? (
                <div className="flex gap-1">
                  <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-[9px] font-semibold text-white">Approve</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">Reject</span>
                </div>
              ) : (
                <Pill label={r.s} />
              )}
            </div>
          ))}
        </div>
      </div>
    </WindowChrome>
  );
}

export function ChatMock() {
  return (
    <WindowChrome title="sync-connection">
      <div className="grid grid-cols-[1fr] sm:grid-cols-[150px_1fr]">
        <div className="hidden border-r border-slate-100 bg-slate-50/60 p-2 sm:block">
          {[
            ["Design Team", "Kabir: shipped 🎉", true],
            ["Aarav Mehta", "See you at 10", false],
            ["HR Desk", "Policy updated", false],
            ["Sales Pod", "Target hit!", false],
          ].map(([n, m, a], i) => (
            <div key={n as string} className={`flex items-center gap-2 rounded-lg p-2 ${a ? "bg-white shadow-sm" : ""}`}>
              <span className="relative">
                <Avatar name={n as string} i={i} size={24} />
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-400" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold text-ink">{n}</p>
                <p className="truncate text-[9px] text-slate-400">{m}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Avatar name="Design Team" size={26} />
            <div>
              <p className="text-[11px] font-semibold text-ink">Design Team</p>
              <p className="text-[9px] text-emerald-500">6 online</p>
            </div>
          </div>
          <div className="max-w-[75%] rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-[10px] text-slate-700">Landing page is live on staging 🚀</div>
          <div className="ml-auto max-w-[75%] rounded-2xl rounded-tr-sm bg-gradient-to-r from-brand to-brand-2 px-3 py-2 text-[10px] text-white">
            Looks premium! Sharing with the client now.
            <span className="ml-1 text-[8px] opacity-80">✓✓ Seen</span>
          </div>
          <div className="max-w-[75%] rounded-2xl rounded-tl-sm bg-slate-100 p-1.5">
            <div className="h-16 w-40 rounded-xl bg-gradient-to-br from-brand-2/60 via-brand/50 to-coral/60" />
            <p className="px-1.5 pt-1 text-[9px] text-slate-500">hero-v3.png</p>
          </div>
          <div className="flex items-center gap-1 text-[9px] text-slate-400">
            <span className="lp-typing flex gap-0.5">
              <span className="h-1 w-1 rounded-full bg-slate-400" />
              <span className="h-1 w-1 rounded-full bg-slate-400" />
              <span className="h-1 w-1 rounded-full bg-slate-400" />
            </span>
            Kabir is typing…
          </div>
        </div>
      </div>
    </WindowChrome>
  );
}

export function BiometricMock() {
  return (
    <WindowChrome title="biometric/live-feed">
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-ink p-3 text-white">
          <div className="flex items-center gap-2 text-[10px]">
            <span className="rounded-lg bg-white/10 px-2 py-1">eSSL Device</span>
            <span className="lp-flow h-0.5 w-10 rounded-full sm:w-16" />
            <span className="rounded-lg bg-white/10 px-2 py-1">Sync Agent</span>
            <span className="lp-flow h-0.5 w-10 rounded-full sm:w-16" />
            <span className="rounded-lg bg-gradient-to-r from-brand to-brand-2 px-2 py-1">Cloud</span>
          </div>
          <span className="hidden text-[10px] text-emerald-300 sm:block">● 5s interval</span>
        </div>
        <div className="rounded-xl bg-white ring-1 ring-slate-100">
          {[
            ["EMP-104", "Aarav Mehta", "IN", "09:12:08"],
            ["EMP-221", "Diya Sharma", "IN", "09:51:44"],
            ["EMP-087", "Rohan Gupta", "OUT", "13:02:10"],
            ["EMP-087", "Rohan Gupta", "IN", "13:41:56"],
            ["EMP-145", "Meera Iyer", "OUT", "18:36:21"],
          ].map(([c, n, d, t], i) => (
            <div key={t} className="lp-slide-in flex items-center gap-2 border-b border-slate-50 px-3 py-2 text-[10px] last:border-0" style={{ animationDelay: `${i * 140}ms` }}>
              <span className="w-14 font-mono text-slate-400">{c}</span>
              <Avatar name={n} i={i} size={20} />
              <span className="flex-1 font-medium text-ink">{n}</span>
              <span className={`rounded px-1.5 py-0.5 font-semibold ${d === "IN" ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"}`}>{d}</span>
              <span className="font-mono text-slate-500">{t}</span>
            </div>
          ))}
        </div>
      </div>
    </WindowChrome>
  );
}

export function ExitMock() {
  const steps = ["Initiated", "Handover", "Assets", "Completed"];
  return (
    <WindowChrome title="exit-management">
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Avatar name="Rohan Gupta" i={2} size={32} />
          <div className="flex-1">
            <p className="text-xs font-semibold text-ink">Rohan Gupta · Sales</p>
            <p className="text-[10px] text-slate-400">Last working day 31 Dec · Handover manager: Meera Iyer</p>
          </div>
          <Pill label="Pending" />
        </div>
        <div className="flex items-center">
          {steps.map((s, i) => (
            <div key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${i < 3 ? "bg-gradient-to-br from-brand to-brand-2 text-white" : "bg-slate-100 text-slate-400"}`}>
                  {i < 2 ? "✓" : i + 1}
                </span>
                <span className="text-[9px] text-slate-500">{s}</span>
              </div>
              {i < steps.length - 1 ? <span className={`mx-1 mb-4 h-0.5 flex-1 ${i < 2 ? "bg-brand" : "bg-slate-200"}`} /> : null}
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-white ring-1 ring-slate-100">
          {[
            ["MacBook Air M3", "Returned"],
            ["Access card #2231", "Returned"],
            ["iPhone 15 (company)", "Pending"],
          ].map(([a, s]) => (
            <div key={a} className="flex items-center justify-between border-b border-slate-50 px-3 py-2 text-[10px] last:border-0">
              <span className="font-medium text-ink">{a}</span>
              <Pill label={s === "Returned" ? "Approved" : "Pending"} />
            </div>
          ))}
        </div>
      </div>
    </WindowChrome>
  );
}

export function PayrollMock() {
  return (
    <WindowChrome title="payroll/attendance-sheet">
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold text-ink">November 2026 · Attendance sheet</p>
          <span className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[10px] font-semibold text-white">⬇ Export .xlsx</span>
        </div>
        <div className="overflow-hidden rounded-xl ring-1 ring-slate-100">
          <div className="grid grid-cols-6 bg-slate-50 px-3 py-2 text-[9px] font-semibold uppercase tracking-wide text-slate-400">
            <span className="col-span-2">Employee</span>
            <span>Present</span>
            <span>Lates</span>
            <span>Leaves</span>
            <span>Paid days</span>
          </div>
          {[
            ["Aarav Mehta", 24, 2, 1, "26.0"],
            ["Diya Sharma", 22, 4, 2, "24.5"],
            ["Kabir Singh", 23, 1, 2, "25.5"],
            ["Meera Iyer", 25, 0, 0, "26.0"],
            ["Rohan Gupta", 21, 3, 3, "23.0"],
          ].map(([n, p, l, lv, pd], i) => (
            <div key={n as string} className="grid grid-cols-6 items-center border-t border-slate-50 px-3 py-1.5 text-[10px]">
              <span className="col-span-2 flex items-center gap-1.5 font-medium text-ink">
                <Avatar name={n as string} i={i} size={18} />
                <span className="truncate">{n}</span>
              </span>
              <span className="text-slate-600">{p}</span>
              <span className={(l as number) >= 3 ? "font-semibold text-amber-600" : "text-slate-600"}>{l}</span>
              <span className="text-slate-600">{lv}</span>
              <span className="font-semibold text-ink">{pd}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[9px] text-slate-400">Rule applied: every 3 lates = 1 derived leave · payroll exceptions honoured</p>
      </div>
    </WindowChrome>
  );
}

/* Small floating cards for the hero */
export function FloatCard({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-2xl border border-white/60 bg-white/90 p-3 shadow-[0_20px_50px_-20px_rgba(16,12,60,0.5)] backdrop-blur ${className}`}>{children}</div>
  );
}

export { Avatar };
