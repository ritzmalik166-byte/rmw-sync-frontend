"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import {
  MdAccessTime, MdArrowBack, MdBadge, MdBeachAccess, MdChevronRight, MdDevices, MdEventBusy, MdFace, MdFingerprint,
  MdHistory, MdPercent, MdRefresh, MdSchedule, MdTaskAlt, MdTimelapse, MdTouchApp, MdWork,
} from "react-icons/md";
import { type ProfileData, fmtDate, fmtShiftTime, useEmployeePortal } from "@/lib/employeePortal";
import { ErrorBlock, LoadingBlock } from "@/components/portal-dashboard/employee-portal/ui";

type Icon = ComponentType<{ className?: string }>;
type Tone = "sky" | "emerald" | "amber" | "rose" | "violet" | "orange" | "slate";

const TONE: Record<Tone, { icon: string; tile: string; value: string; bar: string }> = {
  sky: { icon: "bg-sky-100 text-sky-700", tile: "bg-sky-50 border-sky-200", value: "text-sky-800", bar: "bg-sky-500" },
  emerald: { icon: "bg-emerald-100 text-emerald-700", tile: "bg-emerald-50 border-emerald-200", value: "text-emerald-800", bar: "bg-emerald-500" },
  amber: { icon: "bg-amber-100 text-amber-700", tile: "bg-amber-50 border-amber-200", value: "text-amber-800", bar: "bg-amber-500" },
  rose: { icon: "bg-rose-100 text-rose-700", tile: "bg-rose-50 border-rose-200", value: "text-rose-800", bar: "bg-rose-500" },
  violet: { icon: "bg-violet-100 text-violet-700", tile: "bg-violet-50 border-violet-200", value: "text-violet-800", bar: "bg-violet-500" },
  orange: { icon: "bg-orange-100 text-orange-700", tile: "bg-orange-50 border-orange-200", value: "text-orange-800", bar: "bg-orange-500" },
  slate: { icon: "bg-slate-100 text-slate-700", tile: "bg-slate-50 border-slate-200", value: "text-slate-800", bar: "bg-slate-500" },
};
const LEAVE_TONES: Tone[] = ["sky", "violet", "emerald", "amber"];

const clean = (v: string | null | undefined) => (v && v !== "Default" ? v : null);
const longDate = (v: string | null | undefined) => (v ? fmtDate(v.slice(0, 10), { day: "2-digit", month: "short", year: "numeric" }) : null);
function dateTime(v: string | null | undefined) {
  if (!v) return null;
  const d = new Date(v.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Panel({ title, icon: I, tone, action, className = "", children }: {
  title: string; icon: Icon; tone: Tone; action?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section className={`flex flex-col border border-slate-200 bg-white ${className}`}>
      <header className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
        <span className={`flex h-7 w-7 items-center justify-center text-[15px] ${TONE[tone].icon}`}><I /></span>
        <h2 className="flex-1 text-[13.5px] font-semibold text-slate-900">{title}</h2>
        {action}
      </header>
      <div className="flex-1 px-4 py-3">{children}</div>
    </section>
  );
}

/** Compact label/value rows; empty values are dropped and listed in one line. */
function Rows({ items }: { items: { label: string; value: ReactNode; mono?: boolean }[] }) {
  const filled = items.filter((i) => i.value !== null && i.value !== undefined && i.value !== "");
  const missing = items.filter((i) => !filled.includes(i)).map((i) => i.label.toLowerCase());
  return (
    <>
      <dl className="divide-y divide-slate-100">
        {filled.map((i) => (
          <div key={i.label} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="shrink-0 text-[12.5px] text-slate-500">{i.label}</dt>
            <dd className={`truncate text-right text-[13px] font-medium text-slate-900 ${i.mono ? "font-mono text-[12.5px]" : ""}`}>{i.value}</dd>
          </div>
        ))}
      </dl>
      {missing.length ? <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">Not recorded: {missing.join(", ")}</p> : null}
    </>
  );
}

export default function MyInfoPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = String(params?.org_id ?? "");
  const { data, loading, error, reload } = useEmployeePortal<ProfileData>(orgId, "profile");

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(`/user-dashboard/${orgId}/home`);
  };

  const topBar = (
    <div className="mb-4 flex items-center gap-3">
      <button type="button" onClick={goBack}
        className="inline-flex h-9 items-center gap-1.5 border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:border-[#008CD3] hover:text-[#008CD3]">
        <MdArrowBack className="text-base" /> Back
      </button>
      <nav className="flex items-center gap-1 text-[13px] text-slate-400">
        <Link href={`/user-dashboard/${orgId}/home`} className="hover:text-slate-700">Dashboard</Link>
        <MdChevronRight />
        <span className="font-medium text-slate-800">My info</span>
      </nav>
      <button type="button" onClick={reload} disabled={loading} title="Refresh"
        className="ml-auto inline-flex h-9 w-9 items-center justify-center border border-slate-300 bg-white text-slate-600 transition hover:text-[#008CD3] disabled:opacity-50">
        <MdRefresh className={`text-lg ${loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );

  if (loading && !data) return <div>{topBar}<LoadingBlock rows={4} /></div>;
  if (error && !data) return <div>{topBar}<ErrorBlock message={error} onRetry={reload} /></div>;
  if (!data) return null;

  const { profile: p, organization, teams, shift, weekly_off_days, leaves, biometric, lifetime } = data;
  const code = p.emp_code ?? p.device_code;
  const company = organization?.org_name ?? clean(p.company_name);
  const shiftName = shift.portal?.shift_name ?? shift.essl?.shift_name;
  const shiftTime = shiftName ? `${fmtShiftTime(shift.portal?.start_time ?? shift.essl?.begin_time)} – ${fmtShiftTime(shift.portal?.end_time ?? shift.essl?.end_time)}` : null;
  const face = biometric.enrolled.find((b) => /face/i.test(b.type))?.templates ?? 0;
  const finger = biometric.enrolled.find((b) => /finger/i.test(b.type))?.templates ?? 0;
  const attended = lifetime.present + lifetime.half_day * 0.5;
  const rate = attended + lifetime.absent ? Math.round((attended / (attended + lifetime.absent)) * 1000) / 10 : 0;
  const working = !p.essl_status || p.essl_status === "Working";

  const stats: { label: string; value: ReactNode; tone: Tone; icon: Icon }[] = [
    { label: "Present days", value: lifetime.present, tone: "emerald", icon: MdTaskAlt },
    { label: "Half days", value: lifetime.half_day, tone: "orange", icon: MdTimelapse },
    { label: "Late marks", value: lifetime.late, tone: "amber", icon: MdAccessTime },
    { label: "Absent days", value: lifetime.absent, tone: "rose", icon: MdEventBusy },
    { label: "Attendance rate", value: `${rate}%`, tone: "sky", icon: MdPercent },
    { label: "Punches synced", value: lifetime.punches, tone: "violet", icon: MdTouchApp },
  ];

  return (
    <div>
      {topBar}

      {/* Identity */}
      <section className="mb-4 flex flex-col border border-slate-200 bg-white xl:flex-row">
        <div className="flex items-center gap-4 border-l-4 border-[#008CD3] p-5 xl:w-[38%] xl:shrink-0">
          <div className="relative shrink-0">
            <div className="flex h-16 w-16 items-center justify-center bg-[#008CD3] text-2xl font-semibold text-white">
              {p.user_name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <span className={`absolute -bottom-1 -right-1 h-4 w-4 border-2 border-white ${working ? "bg-emerald-500" : "bg-slate-400"}`} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-semibold tracking-tight text-slate-900">{p.user_name}</h1>
            <p className="truncate text-[13px] text-slate-500">{[clean(p.designation), clean(p.department_name), company].filter(Boolean).join(" · ") || "Employee"}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
              <span className="bg-sky-50 px-2 py-0.5 font-mono text-sky-800 ring-1 ring-inset ring-sky-200">{code ?? "—"}</span>
              <span className="bg-violet-50 px-2 py-0.5 capitalize text-violet-800 ring-1 ring-inset ring-violet-200">{p.role_name ?? "employee"}</span>
              <span className={`px-2 py-0.5 ring-1 ring-inset ${working ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>{p.essl_status ?? "Active"}</span>
            </div>
          </div>
        </div>
        <dl className="grid flex-1 grid-cols-2 border-t border-slate-200 sm:grid-cols-4 xl:border-l xl:border-t-0">
          {[
            { k: "Employment", v: p.employment_type ?? "—", icon: MdWork },
            { k: "Shift", v: shiftTime ?? "Not assigned", icon: MdSchedule },
            { k: "Weekly off", v: weekly_off_days.join(" & ") || "—", icon: MdEventBusy },
            { k: "Login", v: p.user_email, icon: MdBadge },
          ].map((x, idx) => (
            <div key={x.k} className={`flex min-w-0 flex-col justify-center px-5 py-4 ${idx % 2 ? "border-l border-slate-200" : ""} ${idx >= 2 ? "border-t border-slate-200 sm:border-t-0" : ""} ${idx === 2 ? "sm:border-l" : ""}`}>
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400"><x.icon className="text-[13px]" />{x.k}</dt>
              <dd className="mt-1 truncate text-[14px] font-semibold text-slate-900" title={String(x.v)}>{x.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Attendance stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className={`flex items-center gap-3 border px-4 py-3 ${TONE[s.tone].tile}`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center text-lg ${TONE[s.tone].icon}`}><s.icon /></span>
            <div className="min-w-0">
              <p className={`text-[20px] font-semibold leading-tight tabular-nums ${TONE[s.tone].value}`}>{s.value}</p>
              <p className="truncate text-[11.5px] text-slate-600">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Details */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Employment" icon={MdWork} tone="sky">
          <Rows items={[
            { label: "Employee code", value: code, mono: true },
            { label: "Machine user ID", value: p.device_code, mono: true },
            { label: "Employment type", value: p.employment_type },
            { label: "Company", value: company },
            { label: "Department", value: clean(p.department_name) },
            { label: "Gender", value: p.gender },
            { label: "Teams", value: teams.length ? teams.map((t) => t.team_name).join(", ") : null },
            { label: "Designation", value: clean(p.designation) },
            { label: "Date of joining", value: longDate(p.date_of_joining) },
            { label: "Blood group", value: p.blood_group },
          ]} />
        </Panel>

        <Panel title="Portal account" icon={MdBadge} tone="violet">
          <Rows items={[
            { label: "Login email", value: p.user_email },
            { label: "Phone", value: p.user_phone },
            { label: "Role", value: <span className="capitalize">{p.role_name ?? "employee"}</span> },
            { label: "Account", value: p.is_active ? <span className="text-emerald-700">Active</span> : <span className="text-rose-700">Inactive</span> },
            { label: "Created", value: longDate(p.account_created) },
            { label: "Biometric link", value: p.biometric_linked ? <span className="text-emerald-700">Linked</span> : <span className="text-rose-700">Not linked</span> },
          ]} />
        </Panel>

        <Panel title="Attendance on record" icon={MdHistory} tone="emerald"
          action={<Link href={`/user-dashboard/${orgId}/attendance-history`} className="text-[12px] font-semibold text-[#008CD3] hover:underline">History</Link>}>
          <Rows items={[
            { label: "Shift", value: shiftName ? `${shiftName}, ${shiftTime}` : null },
            { label: "Weekly off", value: weekly_off_days.join(" & ") || null },
            { label: "Records from", value: longDate(lifetime.first_day) },
            { label: "Records to", value: longDate(lifetime.last_day) },
            { label: "First punch synced", value: dateTime(lifetime.first_punch) },
            { label: "Last punch", value: dateTime(lifetime.last_punch) },
          ]} />
          <div className="mt-3">
            <div className="flex justify-between text-[11.5px] text-slate-500"><span>Attendance rate</span><span className="font-semibold text-slate-800">{rate}%</span></div>
            <div className="mt-1 flex h-2 bg-slate-100">
              <div className="h-full bg-emerald-500" style={{ width: `${rate}%` }} />
            </div>
          </div>
        </Panel>

        <Panel title="Leave balance" icon={MdBeachAccess} tone="amber"
          action={<Link href={`/user-dashboard/${orgId}/my-leaves`} className="text-[12px] font-semibold text-[#008CD3] hover:underline">Apply</Link>}>
          {leaves.length ? (
            <ul className="space-y-3 py-1">
              {leaves.map((l, i) => {
                const t = TONE[LEAVE_TONES[i % LEAVE_TONES.length]];
                const pct = l.total_leaves ? (l.remaining_leaves / l.total_leaves) * 100 : 0;
                return (
                  <li key={l.leave_type_name}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[13px] text-slate-700">
                        {l.short_name ? <b className={`mr-1.5 ${t.value}`}>{l.short_name}</b> : null}{l.leave_type_name}
                      </span>
                      <span className="tabular-nums"><b className="text-[15px] text-slate-900">{l.remaining_leaves}</b><span className="text-[11.5px] text-slate-400">/{l.total_leaves}</span></span>
                    </div>
                    <div className="mt-1 h-1.5 bg-slate-100"><div className={`h-full ${t.bar}`} style={{ width: `${pct}%` }} /></div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{l.used_leaves} used</p>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-[13px] text-slate-400">No leave balance assigned.</p>}
        </Panel>

        <Panel title="Biometric enrollment" icon={MdFingerprint} tone="rose" className="md:col-span-2">
          <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
            <div className="grid grid-cols-2 gap-2 sm:w-56">
              <div className="border border-rose-200 bg-rose-50 px-3 py-2.5">
                <MdFace className="text-lg text-rose-600" />
                <p className="text-[20px] font-semibold tabular-nums text-rose-800">{face}</p>
                <p className="text-[11px] text-slate-600">Face templates</p>
              </div>
              <div className="border border-sky-200 bg-sky-50 px-3 py-2.5">
                <MdFingerprint className="text-lg text-sky-600" />
                <p className="text-[20px] font-semibold tabular-nums text-sky-800">{finger}</p>
                <p className="text-[11px] text-slate-600">Fingerprints</p>
              </div>
            </div>
            <Rows items={[
              { label: "Enrolled on", value: dateTime(p.enrolled_date) },
              { label: "Enrolled at", value: p.enrolled_device_name },
              { label: "Machine user ID", value: p.device_code, mono: true },
              { label: "Record synced", value: dateTime(p.essl_synced_at) },
            ]} />
          </div>
        </Panel>

        <Panel title={`Registered machines (${biometric.machines.length})`} icon={MdDevices} tone="slate" className="md:col-span-2">
          {biometric.machines.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {biometric.machines.map((m) => (
                <li key={m.essl_device_id} className="flex items-center gap-3 border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-white text-slate-600 ring-1 ring-slate-200"><MdDevices /></span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium capitalize text-slate-900">{m.device_name ?? `Device ${m.essl_device_id}`}</p>
                    <p className="font-mono text-[11px] text-slate-500">{m.serial_number ?? "—"}{m.direction ? ` · ${m.direction === "altinout" ? "in/out" : m.direction}` : ""}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-[13px] text-slate-400">Not registered on any machine.</p>}
          <p className="mt-3 text-[11.5px] text-slate-400">Details come from the company biometric system. To correct anything, contact HR.</p>
        </Panel>
      </div>
    </div>
  );
}
