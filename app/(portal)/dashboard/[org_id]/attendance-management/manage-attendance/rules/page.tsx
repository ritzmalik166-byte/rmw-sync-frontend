"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  MdArrowBack, MdBeachAccess, MdCelebration, MdDevices, MdFingerprint, MdRule, MdSchedule,
} from "react-icons/md";
import { ATTENDANCE_RULE_LABELS } from "@/lib/attendanceRules";
import { type RulesData, fmtDate, fmtDuration, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { Card, EmptyState, ErrorBlock, LoadingBlock, RefreshButton } from "@/components/portal-dashboard/employee-portal/ui";

const yesNo = (v: number | null | undefined) => (v ? "Yes" : "No");

const STATUS_KEY: { code: string; label: string; meaning: string; cls: string }[] = [
  { code: "Present", label: "Present", meaning: "Full working day", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { code: "Late", label: "Late", meaning: "Checked in on or after 9:45 AM", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  { code: "Half day", label: "Half day", meaning: "Short hours, late arrival or early exit", cls: "bg-sky-50 text-sky-700 ring-sky-200" },
  { code: "Leave", label: "Leave", meaning: "Approved leave", cls: "bg-violet-50 text-violet-700 ring-violet-200" },
  { code: "Absent", label: "Absent", meaning: "No attendance, or under 4 hours", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
];

/** Management: company-wide attendance rules & policy (own page, linked from Manage attendance). */
export default function ManageAttendanceRulesPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const { data, loading, error, reload } = useEmployeePortal<RulesData>(orgId, "rules");

  return (
    <div className="min-h-full space-y-6 pb-6">
      <Link
        href={`/dashboard/${orgId}/attendance-management/manage-attendance`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 transition hover:text-[#0077B6]"
      >
        <MdArrowBack /> Manage attendance
      </Link>

      <section className="flex flex-col gap-4 border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-slate-900 text-2xl text-white"><MdRule /></span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Attendance management</p>
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">Rules &amp; policy</h1>
            <p className="mt-0.5 text-[13px] text-slate-500">How attendance is calculated, company shifts, leave policy and holidays.</p>
          </div>
        </div>
        <RefreshButton onClick={reload} loading={loading} />
      </section>

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title={<span className="flex items-center gap-2"><MdRule className="text-[#008CD3]" />Company attendance rules</span>}
            subtitle="How check-in and check-out times turn into present, late, half day and short leave.">
            <dl className="grid gap-px overflow-hidden border border-slate-200 bg-slate-200 sm:grid-cols-2">
              {ATTENDANCE_RULE_LABELS.map((r) => (
                <div key={r.label} className="bg-white px-4 py-3">
                  <dt className="text-[12px] font-medium uppercase tracking-wide text-slate-500">{r.label}</dt>
                  <dd className="mt-0.5 text-[13.5px] font-medium text-slate-900">{r.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
              <b>Late-to-leave:</b> every 3 late marks in a month count as 1 leave. Late is counted from the first punch of the day.
              {data?.checkout_after ? <> Punches after <b>{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}
            </p>
          </Card>

          <Card title={<span className="flex items-center gap-2"><MdBeachAccess className="text-[#008CD3]" />Leave policy</span>}
            subtitle={data?.leave_year ? `Leave year ${fmtDate(data.leave_year.year_from)} – ${fmtDate(data.leave_year.year_to)} (from eSSL settings)` : "From the eSSL leave setup"}
            bodyClassName="p-0">
            {loading && !data ? <div className="p-5"><LoadingBlock rows={2} /></div> : null}
            {data ? (
              data.leave_types.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-slate-50 text-[11.5px] uppercase tracking-wide text-slate-500">
                      <tr>{["Leave type", "Code", "Per year", "Carry forward", "Applies to", "Counts weekly off", "Counts holiday", "Negative balance"].map((h) => <th key={h} className="whitespace-nowrap px-5 py-3 font-semibold">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.leave_types.map((l) => (
                        <tr key={l.id}>
                          <td className="px-5 py-3 font-medium text-slate-900">{l.leave_type_name}</td>
                          <td className="px-5 py-3"><span className="bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">{l.short_name ?? "—"}</span></td>
                          <td className="px-5 py-3 tabular-nums">{l.yearly_limit != null ? Number(l.yearly_limit) : "—"}</td>
                          <td className="px-5 py-3 tabular-nums">{l.carry_forward_limit != null ? Number(l.carry_forward_limit) : "—"}</td>
                          <td className="px-5 py-3">{l.gender ?? "All"}</td>
                          <td className="px-5 py-3">{yesNo(l.consider_weekly_off)}</td>
                          <td className="px-5 py-3">{yesNo(l.consider_holiday)}</td>
                          <td className="px-5 py-3">{l.allow_negative_balance ? "Allowed" : "Not allowed"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="p-5"><EmptyState>No leave types configured.</EmptyState></div>
            ) : null}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Status colours" subtitle="Used on Manage attendance and employee pages">
              <ul className="space-y-2.5 text-[13px]">
                {STATUS_KEY.map((s) => (
                  <li key={s.code} className="flex items-center gap-2.5">
                    <span className={`inline-flex min-w-[4.75rem] justify-center px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}>{s.label}</span>
                    <span className="text-slate-600">{s.meaning}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="eSSL status codes" subtitle="Codes the biometric system writes on daily records">
              {data?.status_codes.length ? (
                <div className="flex flex-wrap gap-2">
                  {data.status_codes.map((s) => (
                    <span key={`${s.code}${s.label}`} className="inline-flex items-center gap-2 border border-slate-200 px-3 py-2 text-[13px]">
                      <b className="bg-slate-900 px-1.5 py-0.5 text-[11.5px] text-white">{s.code}</b>{s.label}
                    </span>
                  ))}
                </div>
              ) : <EmptyState>{loading ? "Loading…" : "No status codes found."}</EmptyState>}
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card title={<span className="flex items-center gap-2"><MdSchedule className="text-[#008CD3]" />Company shifts</span>}>
            {data?.essl_shifts.length ? (
              <ul className="divide-y divide-slate-100 text-[13px]">
                {data.essl_shifts.map((s) => (
                  <li key={s.short_name} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-slate-700">{s.shift_name} <span className="text-slate-400">({s.short_name})</span></span>
                    <span className="text-right tabular-nums text-slate-900">
                      {fmtShiftTime(s.begin_time)} – {fmtShiftTime(s.end_time)}
                      {s.duration_min ? <span className="block text-[11.5px] text-slate-400">{fmtDuration(s.duration_min)}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>{loading ? "Loading…" : "No shifts configured."}</EmptyState>}
            {data?.weekly_off_days?.length ? (
              <p className="mt-3 border-t border-slate-100 pt-3 text-[13px] text-slate-700">
                Weekly off: <b className="text-slate-900">{data.weekly_off_days.join(" & ")}</b> — absence is not counted.
              </p>
            ) : null}
          </Card>

          <Card title={<span className="flex items-center gap-2"><MdDevices className="text-[#008CD3]" />Biometric machines</span>}>
            {data?.devices.length ? (
              <ul className="space-y-2.5 text-[13px]">
                {data.devices.map((d) => (
                  <li key={d.device_name} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center bg-emerald-50 text-emerald-600"><MdFingerprint /></span>
                    <span className="flex-1 font-medium capitalize text-slate-800">{d.device_name}</span>
                    <span className="text-[12px] text-slate-500">{d.direction === "altinout" ? "Alternate in/out" : d.direction ?? "—"}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>{loading ? "Loading…" : "No machines found."}</EmptyState>}
          </Card>

          <Card title={<span className="flex items-center gap-2"><MdCelebration className="text-[#008CD3]" />Holidays</span>}>
            {data?.holidays.length ? (
              <ul className="divide-y divide-slate-100 text-[13px]">
                {data.holidays.map((h) => (
                  <li key={`${h.holiday_date}${h.holiday_name}`} className="flex justify-between py-2">
                    <span className="font-medium text-slate-800">{h.holiday_name}</span>
                    <span className="text-slate-500">{fmtDate(h.holiday_date)}{h.end_date && h.end_date !== h.holiday_date ? ` – ${fmtDate(h.end_date)}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>{loading ? "Loading…" : "No holidays published for this year."}</EmptyState>}
          </Card>
        </div>
      </div>
    </div>
  );
}
