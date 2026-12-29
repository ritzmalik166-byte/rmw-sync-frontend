"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { type ReactNode, useCallback, useState } from "react";
import { FaAddressCard, FaArrowRotateRight, FaBriefcase, FaBuilding, FaCalendarCheck, FaCalendarDay, FaCamera, FaCheck, FaChevronRight, FaClock, FaClockRotateLeft, FaDroplet, FaEnvelope, FaFaceSmile, FaFingerprint, FaHouse, FaIdBadge, FaKey, FaLayerGroup, FaLocationDot, FaMobileScreenButton, FaMugHot, FaPen, FaPlane, FaRegClock, FaServer, FaShieldHalved, FaUserGroup, FaVenusMars } from "react-icons/fa6";
import { type ProfileData, fmtDate, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { type EditableField, type MyProfile, addressLine } from "@/lib/myProfile";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty, HomeSkeleton, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import EditDetailModal from "@/components/portal-dashboard/my-info/EditDetailModal";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";

// the avatar drawings are large, so they load only when somebody changes their picture
const PhotoStudio = dynamic(() => import("@/components/portal-dashboard/photo/PhotoStudio"), { ssr: false });

const clean = (v: string | null | undefined) => (v && v !== "Default" ? v : null);
const CHANGE: Record<MyProfile["changes"][number]["field"], { label: string; icon: ReactNode; tone: string }> = {
  photo: { label: "Profile photo", icon: <FaCamera />, tone: "bg-hr-half-soft text-hr-primary" },
  email: { label: "Email address", icon: <FaEnvelope />, tone: "bg-hr-absent-soft text-hr-absent-ink" },
  phone: { label: "Phone number", icon: <FaMobileScreenButton />, tone: "bg-hr-half-soft text-hr-primary" },
  password: { label: "Password", icon: <FaKey />, tone: "bg-hr-late-soft text-hr-late-ink" },
  current_address: { label: "Current address", icon: <FaLocationDot />, tone: "bg-hr-success-soft text-hr-success-ink" },
  permanent_address: { label: "Permanent address", icon: <FaHouse />, tone: "bg-hr-late-soft text-hr-late-ink" },
};
const LEAVE_BARS = ["bg-hr-success", "bg-hr-late", "bg-hr-primary", "bg-hr-primary"];
const quietBtn = "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-hr-line bg-white px-3.5 text-[13px] font-semibold text-hr-ink transition hover:bg-white hover:text-hr-primary disabled:opacity-60";

type View = "contact" | "work" | "activity";

/** One fact with a small tinted icon. */
function Fact({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-hr-line bg-white px-3 py-2.5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${tone}`} aria-hidden>{icon}</span>
      <div className="min-w-0">
        <dt className="text-[11.5px] leading-4 text-hr-muted">{label}</dt>
        <dd className="mt-0.5 text-[13px] font-semibold leading-5 [overflow-wrap:anywhere]">{value}</dd>
      </div>
    </div>
  );
}

export default function MyInfoPage() {
  const orgId = String(useParams()?.org_id ?? "");
  // also shown on the management dashboard, which has its own attendance and leave pages
  const management = (usePathname() ?? "").startsWith("/dashboard/");
  const attendanceHref = management ? `/dashboard/${orgId}/my-attendance-history` : `/user-dashboard/${orgId}/attendance-history`;
  const leavesHref = `/${management ? "dashboard" : "user-dashboard"}/${orgId}/my-leaves`;
  const record = useEmployeePortal<ProfileData>(orgId, "profile");
  const mine = useEmployeePortal<MyProfile>(orgId, "/my-profile");
  const { reload: reloadHeader } = useEmployeeProfile();
  const [edit, setEdit] = useState<EditableField | null>(null);
  const [view, setView] = useState<View>("contact");
  const [photo, setPhoto] = useState<string | null>(null);
  const [studio, setStudio] = useState(false);
  const closeStudio = useCallback(() => setStudio(false), []);
  const closeEdit = useCallback(() => setEdit(null), []);

  const reload = () => { record.reload(); mine.reload(); };

  const { data } = record;
  if (!data) return record.error ? <ErrorBlock message={record.error} onRetry={reload} /> : <HomeSkeleton />;

  const { profile: p, organization, teams, shift, weekly_off_days, leaves, biometric, lifetime } = data;
  const me = mine.data;
  const image = photo ?? p.user_image;
  const code = p.emp_code ?? p.device_code;
  const shiftName = shift.portal?.shift_name ?? shift.essl?.shift_name;
  const shiftTime = shiftName ? `${fmtShiftTime(shift.portal?.start_time ?? shift.essl?.begin_time)} – ${fmtShiftTime(shift.portal?.end_time ?? shift.essl?.end_time)}` : null;
  const templates = (kind: RegExp) => biometric.enrolled.find((b) => kind.test(b.type))?.templates ?? 0;
  const attended = Number(lifetime.present) + Number(lifetime.half_day) * 0.5;
  const rate = attended + Number(lifetime.absent) ? Math.round((attended / (attended + Number(lifetime.absent))) * 100) : 0;
  const role = p.role_name ? p.role_name.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bHr\b/, "HR") : "Employee";
  const subtitle = [clean(p.designation) ?? role, clean(p.department_name), organization?.org_name ?? clean(p.company_name)].filter(Boolean).join(" · ");

  const facts = [
    { label: "Employee code", value: code, icon: <FaIdBadge />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Shift", value: shiftTime, icon: <FaClock />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Weekly off", value: weekly_off_days.join(" & ") || null, icon: <FaMugHot />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: p.date_of_joining ? "Joined" : "Account since", value: p.date_of_joining || p.account_created ? fmtDate(p.date_of_joining ?? p.account_created) : null, icon: <FaCalendarDay />, tone: "bg-hr-success-soft text-hr-success-ink" },
  ];
  const work = [
    { label: "Company", value: organization?.org_name ?? clean(p.company_name), icon: <FaBuilding />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Department", value: clean(p.department_name), icon: <FaLayerGroup />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Position", value: clean(p.designation), icon: <FaBriefcase />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: "Role", value: role, icon: <FaAddressCard />, tone: "bg-hr-absent-soft text-hr-absent-ink" },
    { label: teams.length > 1 ? "Teams" : "Team", value: teams.map((t) => t.team_name).join(", ") || null, icon: <FaUserGroup />, tone: "bg-hr-success-soft text-hr-success-ink" },
    { label: "Employment type", value: p.employment_type, icon: <FaIdBadge />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Shift name", value: shiftName, icon: <FaClock />, tone: "bg-hr-half-soft text-hr-primary" },
    { label: "Machine user ID", value: p.device_code, icon: <FaFingerprint />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: "Gender", value: p.gender, icon: <FaVenusMars />, tone: "bg-hr-late-soft text-hr-late-ink" },
    { label: "Blood group", value: p.blood_group, icon: <FaDroplet />, tone: "bg-hr-absent-soft text-hr-absent-ink" },
    { label: "First attendance", value: lifetime.first_day ? fmtDate(lifetime.first_day) : null, icon: <FaCalendarCheck />, tone: "bg-hr-success-soft text-hr-success-ink" },
    { label: "Last punch", value: lifetime.last_punch ? `${fmtDate(lifetime.last_punch)}, ${fmtTime(lifetime.last_punch)}` : null, icon: <FaClockRotateLeft />, tone: "bg-hr-half-soft text-hr-primary" },
  ];
  const filled = work.filter((w) => w.value);
  const missing = work.filter((w) => !w.value).map((w) => w.label.toLowerCase());

  const contact: { id: EditableField; value: string | null; hint?: string; warn?: boolean }[] = me ? [
    { id: "email", value: me.email, warn: !me.email_is_real, hint: me.email_is_real ? "Used to sign in" : "Placeholder. Add your real email to receive codes" },
    { id: "phone", value: me.phone },
    { id: "password", value: "••••••••", hint: "Used to confirm every change" },
    { id: "current_address", value: addressLine(me.current_address) },
    { id: "permanent_address", value: addressLine(me.permanent_address) },
  ] : [];
  const photoTile = (
    <button type="button" onClick={() => setStudio(true)} aria-haspopup="dialog"
      className="group flex h-full min-h-[76px] w-full sm:min-h-[92px] items-center gap-3 rounded-xl border border-dashed border-hr-line bg-hr-subtle p-3.5 text-left transition hover:border-hr-primary active:scale-[0.99]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary text-[15px] text-white" aria-hidden><FaCamera /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-5">{image ? "Change profile picture" : "Add a profile picture"}</span>
        <span className="block text-[11.5px] leading-[18px] text-hr-muted">A photo or your own avatar. No password needed</span>
      </span>
    </button>
  );
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");

  return (
    <div className="space-y-4 text-hr-ink [font-family:var(--font-inter),system-ui,sans-serif]">
      {studio ? (
        <PhotoStudio orgId={orgId} userId={p.user_id} name={p.user_name} image={image ?? null} onClose={closeStudio}
          onSaved={(url) => { setPhoto(url); setStudio(false); mine.reload(); reloadHeader(); }} />
      ) : null}

      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title={p.user_name} subtitle={subtitle}
          art={(
            <button type="button" onClick={() => setStudio(true)} aria-haspopup="dialog" aria-label="Change profile picture"
              className="relative shrink-0 rounded-full bg-hr-gold p-[2px] transition active:scale-95">
              <UserAvatar view={false} name={p.user_name} image={image} className="h-[62px] w-[62px] rounded-full border-[3px] border-white text-[25px] sm:h-[81px] sm:w-[81px] sm:text-[33.5px]" />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-hr-primary text-[11.5px] text-white" aria-hidden><FaCamera /></span>
            </button>
          )}
          actions={(
            <>
              <button type="button" onClick={reload} disabled={record.loading || mine.loading} aria-label="Refresh" className={`${quietBtn} w-10 px-0!`}><FaArrowRotateRight className={record.loading || mine.loading ? "animate-spin" : ""} aria-hidden /></button>
              <button type="button" onClick={() => setEdit("password")} disabled={!me}
                className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-hr-primary px-4 text-[13px] font-semibold text-white transition disabled:opacity-60 max-md:flex-1"><FaKey aria-hidden /> Change password</button>
            </>
          )}>
          <div className="relative">
            {photo ? <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-hr-success-soft px-3.5 py-2 text-[12px] text-hr-success-ink"><FaCheck className="shrink-0" aria-hidden />Your new picture is saved.</p> : null}
            <dl className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-4 xl:max-[1399px]:grid-cols-2">
              {facts.map((f) => <Fact key={f.label} {...f} value={f.value ?? <span className="font-medium text-hr-muted">Not added</span>} />)}
            </dl>
          </div>
        </HistoryHero>

        <HomeCard icon={<FaCalendarCheck />} iconClassName="bg-hr-success-soft text-hr-success-ink" title="Attendance so far" subtitle={lifetime.first_day ? `Since ${fmtDate(lifetime.first_day)}` : "No records yet"} className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col pt-3.5"
          action={<Link href={attendanceHref} className="text-[12.5px] font-semibold text-hr-primary hover:underline">History</Link>}>
          <HistoryTiles items={[
            { k: "Present", v: lifetime.present ?? 0, icon: <FaCheck />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
            { k: "Late", v: lifetime.late ?? 0, icon: <FaRegClock />, bg: "bg-hr-late-soft", fg: "text-hr-late-ink" },
            { k: "Punches", v: Number(lifetime.punches ?? 0).toLocaleString("en-IN"), icon: <FaFingerprint />, bg: "bg-hr-leave-soft", fg: "text-hr-primary" },
          ]} />
          <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-hr-success/25 bg-hr-success-soft px-3.5 py-2">
            <ProgressRing value={rate} label={`${rate}% attendance on record`} />
            <div>
              <p className="text-[17px] font-semibold leading-6 tabular-nums">{rate}%</p>
              <p className="text-[12px] leading-5 text-hr-text">Attendance, {lifetime.absent ?? 0} days absent</p>
            </div>
          </div>
        </HomeCard>
      </div>

      <HistoryViewSwitch<View> value={view} onChange={setView} options={[
        { id: "contact", label: "Contact", icon: <FaShieldHalved /> }, { id: "work", label: "Work", icon: <FaBriefcase /> }, { id: "activity", label: "Activity", icon: <FaClockRotateLeft /> },
      ]} />

      <div className="grid items-start gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className={`grid gap-[14px] ${view === "activity" ? "max-lg:hidden" : ""}`}>
          <HomeCard icon={<FaShieldHalved />} iconClassName="bg-hr-half-soft text-hr-primary" title="Contact and security" subtitle="Tap a detail to change it" className={show("contact")} bodyClassName="pt-3.5">
            {me ? (
              <>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {contact.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setEdit(c.id)}
                        className={`group flex h-full min-h-[76px] w-full sm:min-h-[92px] items-center gap-3 rounded-xl border p-3.5 text-left transition hover:border-hr-primary/50 active:scale-[0.99] ${c.warn ? "border-hr-late/25 bg-hr-late-soft" : "border-hr-line bg-white"}`}>
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px] ${CHANGE[c.id].tone}`} aria-hidden>{CHANGE[c.id].icon}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11.5px] leading-[18px] text-hr-muted">{CHANGE[c.id].label}</span>
                          <span className={`line-clamp-2 text-[13px] font-semibold leading-5 [overflow-wrap:anywhere] ${c.value ? "" : "text-hr-muted"}`}>{c.value ?? "Not added yet"}</span>
                          {c.hint ? <span className={`mt-0.5 block text-[11.5px] leading-4 ${c.warn ? "text-hr-late-ink" : "text-hr-muted"}`}>{c.hint}</span> : null}
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft text-[12px] text-hr-primary transition group-hover:bg-hr-primary group-hover:text-white" aria-hidden><FaPen /></span>
                      </button>
                    </li>
                  ))}
                  <li>{photoTile}</li>
                </ul>
                {me.informed.length ? (
                  <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-hr-half-soft px-3.5 py-2.5 text-[12px] leading-5 text-hr-primary">
                    <FaUserGroup className="mt-[3px] shrink-0 text-hr-primary" aria-hidden />
                    <span>Every change is recorded and sent to {me.informed.map((w, i) => <span key={w.user_id}>{i ? (i === me.informed.length - 1 ? " and " : ", ") : ""}<b className="font-semibold">{w.user_name}</b> ({w.is_manager ? "your manager" : "HR"})</span>)}.</span>
                  </p>
                ) : null}
              </>
            ) : mine.error ? <ErrorBlock message={mine.error} onRetry={mine.reload} /> : (
              <div className="grid gap-2.5 sm:grid-cols-2" aria-busy="true" aria-label="Loading your details">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-xl bg-hr-fill" />)}</div>
            )}
          </HomeCard>

          <HomeCard icon={<FaBriefcase />} iconClassName="bg-hr-half-soft text-hr-primary" title="Work details" subtitle="Kept by HR" className={show("work")} bodyClassName="pt-3.5">
            <dl className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3">
              {filled.map((w) => <Fact key={w.label} {...w} />)}
            </dl>
            {missing.length ? <p className="mt-3 text-[11.5px] leading-5 text-hr-muted">Not added yet: {missing.join(", ")}. HR can add these.</p> : null}
          </HomeCard>
        </div>

        <div className={`grid gap-[14px] md:max-xl:grid-cols-2 ${view === "contact" ? "max-lg:hidden" : ""}`}>
          <HomeCard icon={<FaClockRotateLeft />} iconClassName="bg-hr-late-soft text-hr-late-ink" title="Recent changes" subtitle="What you updated" className={`md:max-xl:col-span-2 ${show("activity")}`} bodyClassName="pt-3.5">
            {me?.changes.length ? (
              <ul className="max-h-[272px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                {me.changes.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border border-hr-line bg-white px-3 py-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13px] ${CHANGE[c.field].tone}`} aria-hidden>{CHANGE[c.field].icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold leading-5">{CHANGE[c.field].label}</span>
                      <span className="block text-[11.5px] leading-4 text-hr-muted">{fmtDate(c.changed_at)}, {fmtTime(c.changed_at)}</span>
                    </span>
                    {c.confirmed_by ? <span className="shrink-0 rounded-lg bg-hr-success-soft px-2 py-0.5 text-[11px] font-semibold text-hr-success-ink">{c.confirmed_by === "code" ? "Email code" : "Password"}</span> : null}
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>{me ? "You have not changed anything yet." : mine.error ? "Could not load your changes." : "Loading…"}</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaPlane />} iconClassName="bg-hr-success-soft text-hr-success-ink" title="Leave balance" subtitle="Days left" className={show("work")} bodyClassName="pt-3.5"
            action={<Link href={leavesHref} className="text-[12.5px] font-semibold text-hr-primary hover:underline">Apply</Link>}>
            {leaves.length ? (
              <ul className="space-y-3">
                {leaves.map((l, i) => (
                  <li key={l.leave_type_name}>
                    <div className="flex items-baseline justify-between gap-3 text-[12.5px] leading-5">
                      <span className="truncate text-hr-ink">{l.leave_type_name}</span>
                      <span className="shrink-0 tabular-nums text-hr-muted"><b className="text-[13.5px] font-semibold text-hr-ink">{l.remaining_leaves}</b> of {l.total_leaves}</span>
                    </div>
                    <div className="mt-1 h-[7px] overflow-hidden rounded-full bg-hr-fill"><div className={`h-full rounded-full ${LEAVE_BARS[i % LEAVE_BARS.length]}`} style={{ width: `${l.total_leaves ? Math.min(100, Math.max(0, (l.remaining_leaves / l.total_leaves) * 100)) : 0}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No leave balance yet.</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaFingerprint />} iconClassName="bg-hr-absent-soft text-hr-absent-ink" title="Biometric" subtitle="Registered on the machines" className={show("work")} bodyClassName="pt-3.5">
            <dl className="grid grid-cols-2 gap-2.5">
              <Fact label="Face" value={templates(/face/i) ? "Added" : "Not added"} icon={<FaFaceSmile />} tone="bg-hr-absent-soft text-hr-absent-ink" />
              <Fact label="Fingers" value={templates(/finger/i)} icon={<FaFingerprint />} tone="bg-hr-half-soft text-hr-primary" />
            </dl>
            {biometric.machines.length ? (
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {biometric.machines.map((m) => (
                  <li key={m.essl_device_id} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-hr-fill px-2.5 py-1.5 text-[11.5px] font-semibold capitalize leading-4 text-hr-ink"><FaServer className="shrink-0 text-hr-primary" aria-hidden /><span className="truncate">{m.device_name ?? `Machine ${m.essl_device_id}`}</span></li>
                ))}
              </ul>
            ) : <p className="mt-2.5 text-[12px] text-hr-muted">Not registered on any machine.</p>}
            <Link href={`${attendanceHref}/punches`} className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-hr-primary hover:underline">See my punches <FaChevronRight className="text-[11px]" aria-hidden /></Link>
          </HomeCard>
        </div>
      </div>

      {edit && me ? <EditDetailModal key={edit} orgId={orgId} name={p.user_name.split(/\s+/)[0]} edit={edit} profile={me} onClose={closeEdit} onSaved={mine.reload} /> : null}
    </div>
  );
}
