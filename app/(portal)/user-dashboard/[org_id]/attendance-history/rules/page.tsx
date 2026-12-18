"use client";

import { useParams } from "next/navigation";
import { MdBeachAccess, MdCelebration, MdDevices, MdFingerprint, MdRule, MdSchedule } from "react-icons/md";
import { ATTENDANCE_RULE_LABELS } from "@/lib/attendanceRules";
import { type RulesData, fmtDate, fmtDuration, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/portal-dashboard/employee-portal/ui";

const yesNo = (v: number | null | undefined) => (v ? "Yes" : "No");

export default function AttendanceRulesPage() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const { data, loading, error, reload } = useEmployeePortal<RulesData>(orgId, "rules");

  const myShift = data?.shift.portal
    ? { name: data.shift.portal.shift_name, from: data.shift.portal.start_time, to: data.shift.portal.end_time, source: "Portal shift" }
    : data?.shift.essl
      ? { name: data.shift.essl.shift_name, from: data.shift.essl.begin_time, to: data.shift.essl.end_time, source: "Biometric (eSSL) shift" }
      : null;

  return (
    <div>
      <PageHeader title="Rules & policy" description="The attendance rules, your shift and the company leave policy that apply to you." />
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingBlock rows={4} /> : null}

      {data ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card title={<span className="flex items-center gap-2"><MdRule className="text-[#008CD3]" />Company attendance rules</span>}
              subtitle="How check-in / check-out times turn into present, late, half day and short leave.">
              <dl className="grid gap-px overflow-hidden border border-slate-200 bg-slate-200 sm:grid-cols-2">
                {ATTENDANCE_RULE_LABELS.map((r) => (
                  <div key={r.label} className="bg-white px-4 py-3">
                    <dt className="text-[12px] font-medium uppercase tracking-wide text-slate-500">{r.label}</dt>
                    <dd className="mt-0.5 text-[13.5px] font-medium text-slate-900">{r.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
                <b>Late-to-leave:</b> every 3 late marks in a month are counted as 1 leave. Late marks are counted from your first punch of the day.
                {data.checkout_after ? <> Punches after <b>{fmtTime(`2000-01-01 ${data.checkout_after}`)}</b> are treated as check-out by the sync.</> : null}
              </p>
            </Card>

            <Card title={<span className="flex items-center gap-2"><MdBeachAccess className="text-[#008CD3]" />Leave policy</span>}
              subtitle={data.leave_year ? `Leave year ${fmtDate(data.leave_year.year_from)} – ${fmtDate(data.leave_year.year_to)} (from biometric eSSL settings)` : "From biometric eSSL leave setup"}
              bodyClassName="p-0">
              {data.leave_types.length ? (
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
              ) : <div className="p-5"><EmptyState>No leave types configured.</EmptyState></div>}
            </Card>

            <Card title="Attendance status codes" subtitle="Codes used by the biometric system on your daily records">
              <div className="flex flex-wrap gap-2">
                {data.status_codes.map((s) => (
                  <span key={`${s.code}${s.label}`} className="inline-flex items-center gap-2 border border-slate-200 px-3 py-2 text-[13px]">
                    <b className="bg-slate-900 px-1.5 py-0.5 text-[11.5px] text-white">{s.code}</b>{s.label}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card title={<span className="flex items-center gap-2"><MdSchedule className="text-[#008CD3]" />Your shift</span>}>
              {myShift ? (
                <div>
                  <p className="text-lg font-semibold text-slate-900">{myShift.name}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0077B6]">{fmtShiftTime(myShift.from)} – {fmtShiftTime(myShift.to)}</p>
                  <p className="mt-2 text-[12px] text-slate-500">{myShift.source}</p>
                  {data.weekly_off_days?.length ? (
                    <p className="mt-3 border-t border-slate-100 pt-3 text-[13px] text-slate-700">
                      Weekly off: <b className="text-slate-900">{data.weekly_off_days.join(" & ")}</b>
                    </p>
                  ) : null}
                </div>
              ) : <EmptyState>No shift assigned yet. Contact HR.</EmptyState>}
              {data.essl_shifts.length ? (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-slate-500">Company shifts</p>
                  <ul className="space-y-2 text-[13px]">
                    {data.essl_shifts.map((s) => (
                      <li key={s.short_name} className="flex justify-between">
                        <span className="text-slate-700">{s.shift_name} <span className="text-slate-400">({s.short_name})</span></span>
                        <span className="tabular-nums text-slate-900">{fmtShiftTime(s.begin_time)} – {fmtShiftTime(s.end_time)}{s.duration_min ? <span className="text-slate-400"> · {fmtDuration(s.duration_min)}</span> : null}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Card>

            <Card title={<span className="flex items-center gap-2"><MdDevices className="text-[#008CD3]" />Biometric machines</span>}>
              <ul className="space-y-2.5 text-[13px]">
                {data.devices.map((d) => (
                  <li key={d.device_name} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center bg-emerald-50 text-emerald-600"><MdFingerprint /></span>
                    <span className="flex-1 font-medium capitalize text-slate-800">{d.device_name}</span>
                    <span className="text-[12px] text-slate-500">{d.direction === "altinout" ? "Alternate in/out" : d.direction ?? "—"}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title={<span className="flex items-center gap-2"><MdCelebration className="text-[#008CD3]" />Holidays</span>}>
              {data.holidays.length ? (
                <ul className="divide-y divide-slate-100 text-[13px]">
                  {data.holidays.map((h) => (
                    <li key={`${h.holiday_date}${h.holiday_name}`} className="flex justify-between py-2">
                      <span className="font-medium text-slate-800">{h.holiday_name}</span>
                      <span className="text-slate-500">{fmtDate(h.holiday_date)}{h.end_date && h.end_date !== h.holiday_date ? ` – ${fmtDate(h.end_date)}` : ""}</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState>No holidays published for this year.</EmptyState>}
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
