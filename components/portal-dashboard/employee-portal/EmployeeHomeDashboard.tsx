"use client";

import { useState } from "react";
import Link from "next/link";
import MeetingCounter from "@/components/meetings/MeetingCounter";
import { useParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaBolt, FaBriefcase, FaCalendarDays, FaChartColumn, FaCheck,
  FaClipboardList, FaFingerprint, FaGift, FaLink, FaPlane, FaRegCalendarCheck, FaRegCircleCheck, FaRegClock,
  FaRotateRight, FaScaleBalanced, FaTriangleExclamation, FaUser,
} from "react-icons/fa6";
import {
  type AttendanceDay, type DashboardData, MONTHS, fmtDate, fmtDuration, fmtShiftTime, fmtTime, fmtYm, useEmployeePortal,
} from "@/lib/employeePortal";
import { ErrorBlock } from "./ui";
import { HomeCard, HomeEmpty, HomeSkeleton, HomeStat, HomeStatus, ProgressRing } from "./homeUi";
import { MobileHero, MobileLeaveRings, MobileShortcuts } from "./MobileHome";
import { useMediaQuery } from "@/lib/useMediaQuery";
import AttendanceMonthCalendar from "./AttendanceMonthCalendar";
import DayDetailsModal from "./DayDetailsModal";
import RegularizationModal from "./RegularizationModal";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";

const PRESENT = { key: "present", name: "Present", color: "#0dbb85" };
const HALF_DAY = { key: "half_day", name: "Half day", color: "#fba806" };
const ABSENT = { key: "absent", name: "Absent", color: "#fb3358" };
const WEEKLY_OFF = { key: "weekly_off", name: "Weekly off", color: "#d3d5e2" };
const TREND_SERIES = [PRESENT, HALF_DAY, ABSENT, WEEKLY_OFF]; // bottom to top
const TREND_LEGEND = [PRESENT, ABSENT, HALF_DAY, WEEKLY_OFF];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function EmployeeHomeDashboard() {
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const base = `/user-dashboard/${orgId}`;
  const { data, loading, error, reload } = useEmployeePortal<DashboardData>(orgId, "dashboard");
  const { image, loading: imageLoading } = useEmployeeProfile();
  const isPhone = useMediaQuery("(max-width: 639px)");
  const [selectedDay, setSelectedDay] = useState<AttendanceDay | null>(null);
  const [regDay, setRegDay] = useState<AttendanceDay | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !data) return <HomeSkeleton />;
  if (error && !data) return <ErrorBlock message={error} onRetry={reload} />;
  if (!data) return null;

  const { profile, today, month, trend, leaves, shift, biometric, holidays, recent_punches } = data;
  const s = month.summary;
  const shiftName = shift.portal?.shift_name ?? shift.essl?.shift_name;
  const shiftFrom = shift.portal?.start_time ?? shift.essl?.begin_time;
  const shiftTo = shift.portal?.end_time ?? shift.essl?.end_time;
  const totalLeft = leaves.reduce((a, l) => a + (Number(l.remaining_leaves) || 0), 0);
  const trendData = trend.map((t) => ({ ...t, label: fmtYm(t.ym), avg_hours: Math.round((t.avg_minutes / 60) * 10) / 10 }));
  const nowLocal = new Date();
  const todayIso = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;

  const checkedIn = Boolean(today?.check_in && !today?.check_out);
  const punchCount = today?.punches?.length ?? 0;
  const shiftLabel = shiftName ? `${fmtShiftTime(shiftFrom)} - ${fmtShiftTime(shiftTo)}` : "Not assigned";
  const todayLabel = fmtDate(todayIso, { weekday: "short", day: "2-digit", month: "short" });
  const checkInLabel = today?.check_in ? fmtTime(today.check_in) : "Not yet";
  const linkCls = "whitespace-nowrap text-[13px] font-semibold text-[#0b7bea] hover:underline";

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <MeetingCounter orgId={orgId} />
      {notice ? (
        <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-[#c9ecd0] px-4 py-2.5 text-[12.5px] font-medium text-[#0a7040]">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="font-semibold underline">Dismiss</button>
        </p>
      ) : null}
      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <MobileHero greeting={greeting()} name={profile.user_name} image={image} imageLoading={imageLoading}
          code={profile.emp_code ?? profile.device_code ?? "—"} role={profile.role_name ?? "Employee"} status={profile.essl_status ?? "Active"}
          checkedIn={checkedIn} shift={shiftLabel} today={todayLabel} checkInTime={checkInLabel} rate={s.attendance_rate} infoHref={`${base}/my-info`} />

        {/* Welcome: paper card with a second sheet peeking out behind it */}
        <div className="relative hidden sm:block lg:px-[11px]">
          <div className="absolute inset-x-0 bottom-2 top-2 hidden rounded-[18px] border border-white bg-[#faf1ee] shadow-[0_6px_18px_rgba(88,70,140,0.12)] lg:block" aria-hidden />
          <section className="relative flex h-full flex-col overflow-hidden rounded-[18px] border border-[#eadfd9] bg-[#fbf0e6] shadow-[0_8px_18px_rgba(88,70,140,0.14),inset_0_1px_0_#fff]">
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 976 214" preserveAspectRatio="none" aria-hidden>
              <path d="M170 60C300 -20 420 0 500 60S640 130 700 90S860 40 976 60V214H170Z" fill="#f5e8df" opacity="0.6" />
              <path d="M560 214C660 150 700 70 800 60S920 120 976 90V214Z" fill="#f2e4de" opacity="0.6" />
            </svg>
            <div className="relative flex flex-1 flex-col gap-4 px-4 pb-4 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-4 sm:gap-7">
                <div className="relative shrink-0">
                  <UserAvatar name={profile.user_name} image={image} loading={imageLoading} className="h-[65px] w-[65px] rounded-[14px] text-[28.5px] ring-2 ring-white/80" />
                  <span
                    className={`absolute -bottom-1 -right-1 h-[18px] w-[18px] rounded-full border-2 border-white ${checkedIn ? "bg-[#0ba968]" : "bg-slate-300"}`}
                    title={checkedIn ? "Checked in" : "Not checked in"}
                  />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-lg bg-[#c9ecd0] px-2 text-[12px] font-medium text-[#0a7040]">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0b8f50] text-[8px] text-white"><FaCheck aria-hidden /></span>
                    {greeting()}
                  </span>
                  <h2 className="mt-1 truncate text-[22.5px] font-bold leading-8 tracking-[-0.03em]">{profile.user_name}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                    <span>{profile.emp_code ?? profile.device_code ?? "—"}</span>
                    <span className="h-4 w-px bg-[#c9bfc4]" aria-hidden />
                    <span className="capitalize">{profile.role_name ?? "Employee"}</span>
                    {profile.department_name && profile.department_name !== "Default" ? (
                      <><span className="h-4 w-px bg-[#c9bfc4]" aria-hidden /><span>{profile.department_name}</span></>
                    ) : null}
                    <span className="h-4 w-px bg-[#c9bfc4]" aria-hidden />
                    <span className="rounded-lg bg-[#c9ecd0] px-2.5 py-0.5 font-semibold text-[#0a7f45]">{profile.essl_status ?? "Active"}</span>
                  </p>
                </div>
              </div>
              <Link href={`${base}/my-info`}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2.5 rounded-xl border border-[#ded8e6] bg-[#fbf7f8] px-4 text-[13px] font-semibold shadow-[0_2px_5px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb] sm:mt-2.5">
                <FaUser aria-hidden /> View my info
              </Link>
            </div>
            <dl className="relative mx-4 grid grid-cols-2 gap-y-4 border-t border-[#d9cfd2] py-3.5 sm:mx-6 md:grid-cols-[1.12fr_1.03fr_0.94fr_1.1fr]">
              {[
                { k: "Shift", v: shiftLabel, icon: <FaRegClock /> },
                { k: "Today", v: todayLabel, icon: <FaCalendarDays /> },
                { k: "Checked in", v: checkInLabel, icon: <FaRegCircleCheck /> },
                { k: "Attendance this month", v: `${s.attendance_rate}%`, icon: <FaChartColumn />, ring: true },
              ].map((x, idx) => (
                <div key={x.k} className={`flex min-w-0 items-center justify-between gap-1 ${idx % 2 ? "border-l border-[#d9cfd2] pl-3 md:pl-6" : ""} ${idx === 2 ? "md:border-l md:border-[#d9cfd2] md:pl-6" : ""}`}>
                  <div className="min-w-0">
                    <dt className="text-[11px] uppercase leading-4 text-[#4a4d78] min-[1500px]:text-[11.5px]">{x.k}</dt>
                    <dd className="mt-2 flex items-center gap-2 whitespace-nowrap text-[13px] font-bold leading-6 tracking-[-0.02em] tabular-nums min-[1500px]:text-[14.5px]">
                      <span className="hidden shrink-0 text-[16.5px] sm:block md:max-[1499px]:hidden" aria-hidden>{x.icon}</span>
                      {x.v}
                    </dd>
                  </div>
                  {x.ring ? <span className="hidden shrink-0 sm:block md:max-lg:hidden xl:max-[1499px]:hidden"><ProgressRing value={s.attendance_rate} /></span> : null}
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="relative">
          <svg className="pointer-events-none absolute -right-2 -top-3 z-10 h-8 w-8" viewBox="0 0 32 32" aria-hidden>
            <g stroke="#fbb917" strokeWidth="5" strokeLinecap="round"><path d="M7 5L5 14M22 7L14 16M27 23L18 26" /></g>
          </svg>
          <HomeCard
            className="flex h-full flex-col"
            icon={<FaCalendarDays />}
            iconClassName="bg-[#ffc9cd]"
            title="Today's attendance"
            subtitle={today?.check_in ? "Recorded by biometric machine" : "No punch recorded yet today"}
            action={
              <button type="button" onClick={reload} aria-label="Refresh attendance"
                className="inline-flex h-[38px] items-center gap-3 rounded-xl border border-[#e0dae6] bg-[#fcf8f8] px-3.5 text-[13px] font-medium shadow-[0_2px_4px_rgba(88,70,140,0.1)] transition hover:border-[#5a34cb] hover:text-[#5a34cb]">
                <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /> <span className="hidden sm:inline xl:max-[1499px]:hidden">Refresh</span>
              </button>
            }
          >
            <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
              {[
                { k: "Check-in", v: fmtTime(today?.check_in), icon: <FaArrowRightToBracket />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
                { k: "Check-out", v: fmtTime(today?.check_out), icon: <FaArrowRightFromBracket />, bg: "bg-[#fdd9de]", fg: "text-[#f3184a]" },
                { k: "Worked", v: fmtDuration(today?.duration_min), icon: <FaBriefcase />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
              ].map((t) => (
                <div key={t.k} className={`rounded-xl px-1 pb-2 pt-3 ${t.bg}`}>
                  <span className={`flex justify-center text-[19.5px] ${t.fg}`} aria-hidden>{t.icon}</span>
                  <p className="mt-1.5 text-[11.5px] uppercase leading-5 text-[#3b3f6b]">{t.k}</p>
                  <p className="text-[14px] font-bold leading-5 tracking-[-0.02em] tabular-nums">{t.v}</p>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[12.5px]">
              {today ? <HomeStatus status={today.check_in && today.status === "pending" ? "present" : today.status} /> : <span />}
              <span className="text-[#4a4d78]">{punchCount} punch{punchCount === 1 ? "" : "es"} today</span>
            </div>
          </HomeCard>
        </div>
      </div>

      <MobileShortcuts base={base} />

      <div className="grid grid-cols-2 gap-3 sm:gap-[14px] xl:grid-cols-4">
        <HomeStat tone="green" icon={<FaCheck />} art="/portal/employee/art-calendar-green.webp"
          label={<><span className="font-semibold text-[#0a7f45]">Present</span> · {MONTHS[month.month - 1]}</>}
          value={s.present + s.half_day * 0.5} hint={`${s.half_day} half day${s.half_day === 1 ? "" : "s"} · ${s.absent} absent`} />
        <HomeStat tone="orange" icon={<FaTriangleExclamation />} art="/portal/employee/art-clock.webp" artFloating
          label="Late marks" value={s.late} hint={`${Math.floor(s.late / 3)} leave(s) from lates · ${s.early_exit} early exit`} />
        <HomeStat tone="blue" icon={<FaRegClock />} art="/portal/employee/art-hourglass.webp"
          label="Avg. working hours" value={fmtDuration(s.avg_minutes)} hint={`${fmtDuration(s.total_minutes)} this month`} />
        <HomeStat tone="purple" icon={<FaPlane />} art="/portal/employee/art-calendar-purple.webp"
          label="Leave balance" value={totalLeft} hint={leaves.map((l) => `${l.short_name ?? l.leave_type_name} ${l.remaining_leaves}`).join(" · ") || "No leave types"} />
      </div>

      <div className="grid items-start gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* stays pinned while the taller right column scrolls, then releases at its end */}
        <div className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <HomeCard icon={<FaChartColumn />} iconClassName="bg-[#e9e5f1]" title="Attendance trend" subtitle={<>Last 6 months<span className="hidden sm:inline"> · from biometric attendance (eSSL)</span></>}
            action={<Link href={`${base}/attendance-history/analytics`} className={linkCls}><span className="sm:hidden">Details →</span><span className="hidden sm:inline">Full analytics →</span></Link>}>
            {trendData.length ? (
              <>
                <div className="h-[200px] sm:h-[186px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendData} margin={isPhone ? { top: 8, right: 0, left: 0, bottom: 0 } : { top: 8, right: 10, left: -22, bottom: 0 }} barCategoryGap={isPhone ? "14%" : "10%"}>
                      <CartesianGrid vertical={false} stroke="#ebe5ec" />
                      <XAxis dataKey="label" tickFormatter={(label: string) => (isPhone ? label.slice(0, 3) : label)} tick={{ fontSize: 12.5, fill: "#3b3f6b" }} axisLine={false} tickLine={false} />
                      <YAxis hide={isPhone} allowDecimals={false} domain={[0, 32]} ticks={[0, 8, 16, 24, 32]} tick={{ fontSize: 13, fill: "#3b3f6b" }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "rgba(107,66,224,0.06)" }} contentStyle={{ borderRadius: 12, border: "1px solid #e4dcea", fontSize: 12 }} />
                      {TREND_SERIES.map((t) => (
                        <Bar key={t.key} dataKey={t.key} name={t.name} stackId="a" fill={t.color} radius={isPhone && t === WEEKLY_OFF ? [8, 8, 0, 0] : 0}>
                          {isPhone && t === PRESENT ? <LabelList dataKey="present" position="center" fill="#fff" fontSize={14} fontWeight={700} /> : null}
                        </Bar>
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px] text-[#23265a]">
                  {TREND_LEGEND.map((t) => (
                    <li key={t.key} className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-full" style={{ background: t.color }} />{t.name}</li>
                  ))}
                </ul>
              </>
            ) : <HomeEmpty>No biometric attendance found for your employee code yet.</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaCalendarDays />} title={`${MONTHS[month.month - 1]} ${month.year} calendar`} subtitle={<><span className="sm:hidden">Tap a date for details</span><span className="hidden sm:inline">Attendance rate {s.attendance_rate}% · {s.present_credit} present-day credit · click a date for details</span></>}
            action={<Link href={`${base}/attendance-history`} className={linkCls}><span className="sm:hidden">View all →</span><span className="hidden sm:inline">View calendar →</span></Link>}>
            <div className="sm:overflow-hidden sm:rounded-xl">
              <AttendanceMonthCalendar compact appStyle allowFuture onSelect={setSelectedDay} year={month.year} month={month.month} days={month.days} />
            </div>
          </HomeCard>
        </div>

        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1">
          <HomeCard icon={<FaBriefcase />} title="Leave balance" subtitle={<>Company leave types<span className="hidden sm:inline"> from biometric (eSSL)</span></>}
            action={<Link href={`${base}/my-leaves?apply=1`} className="inline-flex h-[38px] items-center whitespace-nowrap rounded-lg bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-3.5 text-[13px] font-semibold text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)] transition hover:brightness-110">Apply leave</Link>}>
            {leaves.length ? (
              <>
              <MobileLeaveRings leaves={leaves} />
              <ul className="hidden space-y-3 sm:block">
                {leaves.map((l) => {
                  const pct = l.total_leaves ? Math.min(100, Math.max(0, Math.round((l.remaining_leaves / l.total_leaves) * 100))) : 0;
                  return (
                    <li key={l.leave_type_id}>
                      <div className="flex items-center justify-between text-[13px] leading-5">
                        <span className="font-semibold">{l.leave_type_name} {l.short_name ? <span className="font-normal text-[#4a4d78]">({l.short_name})</span> : null}</span>
                        <span className="tabular-nums text-[#4a4d78]"><b className="text-[#0b0b4f]">{l.remaining_leaves}</b> / {l.total_leaves}</span>
                      </div>
                      <div className="mt-1.5 h-[7px] overflow-hidden rounded-full bg-[#e3e6f2]">
                        <div className="h-full rounded-full bg-[#1487f5]" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-[11.5px] text-[#4a4d78]">{l.used_leaves} used{Number(l.carry_forward_limit) ? ` · carry forward up to ${Number(l.carry_forward_limit)}` : ""}</p>
                    </li>
                  );
                })}
              </ul>
              </>
            ) : <HomeEmpty>No leave balance assigned.</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaClipboardList />} title="Recent punches" subtitle="Biometric machine log"
            action={<Link href={`${base}/attendance-history/punches`} className={linkCls}>All →</Link>}>
            {recent_punches.length ? (
              <ul className="-my-2 divide-y divide-[#eee6ec]">
                {recent_punches.map((p) => (
                  <li key={p.punch_at} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#deecfd] text-[#0b70e0]"><FaFingerprint aria-hidden /></span>
                      <span><span className="font-semibold">{fmtTime(p.punch_at)}</span><span className="block text-[11.5px] text-[#4a4d78]">{fmtDate(p.punch_at, { weekday: "short", day: "2-digit", month: "short" })}</span></span>
                    </span>
                    <span className="text-right text-[11.5px] text-[#4a4d78]">{p.device_name ?? `Device ${p.essl_device_id ?? "—"}`}</span>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No punches found.</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaFingerprint />} title="Biometric enrollment">
            <div className="flex items-center gap-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dcf1de] text-2xl text-[#0a9f55]"><FaFingerprint aria-hidden /></span>
              <div className="text-[12.5px] text-[#4a4d78]">
                <p>Machine code <b className="text-[#0b0b4f]">{biometric.device_code ?? "—"}</b></p>
                <p className="mt-0.5">{biometric.enrolled.length ? biometric.enrolled.map((b) => `${b.templates} ${b.type.toLowerCase()} template${b.templates === 1 ? "" : "s"}`).join(" · ") : "Not enrolled on any device"}</p>
              </div>
            </div>
          </HomeCard>

          <HomeCard icon={<FaGift />} title="Upcoming holidays">
            {holidays.length ? (
              <ul className="space-y-3">
                {holidays.map((h) => (
                  <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center gap-3 text-[12.5px]">
                    <span className="flex h-10 w-10 flex-col items-center justify-center rounded-xl bg-[#eee1fd] text-[#6b2fd0]">
                      <span className="text-[10px] font-semibold uppercase leading-none">{fmtDate(h.holiday_date, { month: "short" })}</span>
                      <span className="text-sm font-bold leading-tight">{h.holiday_date.slice(8)}</span>
                    </span>
                    <span className="font-semibold">{h.holiday_name}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[12.5px] text-[#4a4d78]">No upcoming holidays published.</p>}
          </HomeCard>

          <HomeCard icon={<FaLink />} title="Quick links" className="md:col-span-2 xl:col-span-1" bodyClassName="grid grid-cols-2 gap-2.5 md:grid-cols-4 xl:grid-cols-2">
            {[
              { href: `${base}/attendance-history`, label: "Daily records", icon: <FaRegCalendarCheck /> },
              { href: `${base}/attendance-history/analytics`, label: "Analytics", icon: <FaChartColumn /> },
              { href: `${base}/attendance-history`, label: "Regularize", icon: <FaBolt /> },
              { href: `${base}/attendance-history/rules`, label: "Rules & policy", icon: <FaScaleBalanced /> },
            ].map((q) => (
              <Link key={q.label} href={q.href} className="flex items-center gap-2.5 rounded-xl border border-[#e4dcea] bg-white/60 px-3 py-2.5 text-[12.5px] font-medium transition hover:border-[#5a34cb]/50 hover:bg-[#f1ecff]">
                <span className="text-[#5a34cb]" aria-hidden>{q.icon}</span>{q.label}
              </Link>
            ))}
          </HomeCard>
        </div>
      </div>
      {data.last_sync ? <p className="text-right text-[11.5px] text-[#5c5f82]">Biometric data last synced {new Date(data.last_sync).toLocaleString("en-IN")}</p> : null}

      {selectedDay ? (
        <DayDetailsModal orgId={orgId} day={selectedDay} onClose={() => setSelectedDay(null)}
          onRegularize={(day) => { setSelectedDay(null); setRegDay(day); }} />
      ) : null}
      {regDay ? (
        <RegularizationModal orgId={Number(orgId)} day={regDay} maxDate={todayIso} onClose={() => setRegDay(null)}
          onSubmitted={(message) => { setRegDay(null); setNotice(message); reload(); }} />
      ) : null}
    </div>
  );
}
