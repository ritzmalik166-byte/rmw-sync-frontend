"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { type ReactNode, useCallback, useRef, useState } from "react";
import {
  FaAddressCard, FaArrowRotateRight, FaBriefcase, FaBuilding, FaCalendarCheck, FaCalendarDay, FaCamera, FaCheck, FaChevronRight, FaClock,
  FaClockRotateLeft, FaDroplet, FaEnvelope, FaFaceSmile, FaFingerprint, FaHouse, FaIdBadge, FaKey, FaLayerGroup, FaLocationDot,
  FaMobileScreenButton, FaMugHot, FaPen, FaPlane, FaRegClock, FaServer, FaShieldHalved, FaTriangleExclamation, FaUserGroup, FaVenusMars,
} from "react-icons/fa6";
import { type ProfileData, fmtDate, fmtShiftTime, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { type EditableField, type MyProfile, addressLine, uploadMyPhoto } from "@/lib/myProfile";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard, HomeEmpty, HomeSkeleton, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import EditDetailModal from "@/components/portal-dashboard/my-info/EditDetailModal";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";

const clean = (v: string | null | undefined) => (v && v !== "Default" ? v : null);
const CHANGE: Record<MyProfile["changes"][number]["field"], { label: string; icon: ReactNode; tone: string }> = {
  photo: { label: "Profile photo", icon: <FaCamera />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
  email: { label: "Email address", icon: <FaEnvelope />, tone: "bg-[#fdd9de] text-[#c4123b]" },
  phone: { label: "Phone number", icon: <FaMobileScreenButton />, tone: "bg-[#deecfd] text-[#0b70e0]" },
  password: { label: "Password", icon: <FaKey />, tone: "bg-[#fdedbd] text-[#855400]" },
  current_address: { label: "Current address", icon: <FaLocationDot />, tone: "bg-[#d9f3e0] text-[#0a7f45]" },
  permanent_address: { label: "Permanent address", icon: <FaHouse />, tone: "bg-[#fee0c0] text-[#a84a00]" },
};
const LEAVE_BARS = ["bg-[#0b9a55]", "bg-[#fb7a0a]", "bg-[#1487f5]", "bg-[#6b42e0]"];
const quietBtn = "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#e0d6ea] bg-white/80 px-3.5 text-[13px] font-semibold text-[#23265a] transition hover:bg-white hover:text-[#5a34cb] disabled:opacity-60";

type View = "contact" | "work" | "activity";

/** One fact with a small tinted icon. */
function Fact({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2.5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13.5px] ${tone}`} aria-hidden>{icon}</span>
      <div className="min-w-0">
        <dt className="text-[11.5px] leading-4 text-[#4a4d78]">{label}</dt>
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
  const [photo, setPhoto] = useState<{ busy: boolean; error: string | null; url: string | null; done: boolean }>({ busy: false, error: null, url: null, done: false });
  const fileRef = useRef<HTMLInputElement>(null);
  const closeEdit = useCallback(() => setEdit(null), []);

  const reload = () => { record.reload(); mine.reload(); };

  async function changePhoto(file: File | undefined) {
    if (!file) return;
    setPhoto((p) => ({ ...p, busy: true, error: null, done: false }));
    try {
      const { user_image } = await uploadMyPhoto(orgId, file);
      setPhoto({ busy: false, error: null, url: user_image, done: true });
      mine.reload();
      reloadHeader();
    } catch (err) {
      setPhoto((p) => ({ ...p, busy: false, error: err instanceof Error ? err.message : "The photo could not be uploaded." }));
    }
  }

  const { data } = record;
  if (!data) return record.error ? <ErrorBlock message={record.error} onRetry={reload} /> : <HomeSkeleton />;

  const { profile: p, organization, teams, shift, weekly_off_days, leaves, biometric, lifetime } = data;
  const me = mine.data;
  const image = photo.url ?? p.user_image;
  const code = p.emp_code ?? p.device_code;
  const shiftName = shift.portal?.shift_name ?? shift.essl?.shift_name;
  const shiftTime = shiftName ? `${fmtShiftTime(shift.portal?.start_time ?? shift.essl?.begin_time)} – ${fmtShiftTime(shift.portal?.end_time ?? shift.essl?.end_time)}` : null;
  const templates = (kind: RegExp) => biometric.enrolled.find((b) => kind.test(b.type))?.templates ?? 0;
  const attended = Number(lifetime.present) + Number(lifetime.half_day) * 0.5;
  const rate = attended + Number(lifetime.absent) ? Math.round((attended / (attended + Number(lifetime.absent))) * 100) : 0;
  const role = p.role_name ? p.role_name.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bHr\b/, "HR") : "Employee";
  const subtitle = [clean(p.designation) ?? role, clean(p.department_name), organization?.org_name ?? clean(p.company_name)].filter(Boolean).join(" · ");

  const facts = [
    { label: "Employee code", value: code, icon: <FaIdBadge />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
    { label: "Shift", value: shiftTime, icon: <FaClock />, tone: "bg-[#deecfd] text-[#0b70e0]" },
    { label: "Weekly off", value: weekly_off_days.join(" & ") || null, icon: <FaMugHot />, tone: "bg-[#fdedbd] text-[#855400]" },
    { label: p.date_of_joining ? "Joined" : "Account since", value: p.date_of_joining || p.account_created ? fmtDate(p.date_of_joining ?? p.account_created) : null, icon: <FaCalendarDay />, tone: "bg-[#d9f3e0] text-[#0a7f45]" },
  ];
  const work = [
    { label: "Company", value: organization?.org_name ?? clean(p.company_name), icon: <FaBuilding />, tone: "bg-[#deecfd] text-[#0b70e0]" },
    { label: "Department", value: clean(p.department_name), icon: <FaLayerGroup />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
    { label: "Position", value: clean(p.designation), icon: <FaBriefcase />, tone: "bg-[#fee0c0] text-[#a84a00]" },
    { label: "Role", value: role, icon: <FaAddressCard />, tone: "bg-[#fdd9de] text-[#c4123b]" },
    { label: teams.length > 1 ? "Teams" : "Team", value: teams.map((t) => t.team_name).join(", ") || null, icon: <FaUserGroup />, tone: "bg-[#d9f3e0] text-[#0a7f45]" },
    { label: "Employment type", value: p.employment_type, icon: <FaIdBadge />, tone: "bg-[#ece5ff] text-[#5a34cb]" },
    { label: "Shift name", value: shiftName, icon: <FaClock />, tone: "bg-[#deecfd] text-[#0b70e0]" },
    { label: "Machine user ID", value: p.device_code, icon: <FaFingerprint />, tone: "bg-[#fdedbd] text-[#855400]" },
    { label: "Gender", value: p.gender, icon: <FaVenusMars />, tone: "bg-[#fee0c0] text-[#a84a00]" },
    { label: "Blood group", value: p.blood_group, icon: <FaDroplet />, tone: "bg-[#fdd9de] text-[#c4123b]" },
    { label: "First attendance", value: lifetime.first_day ? fmtDate(lifetime.first_day) : null, icon: <FaCalendarCheck />, tone: "bg-[#d9f3e0] text-[#0a7f45]" },
    { label: "Last punch", value: lifetime.last_punch ? `${fmtDate(lifetime.last_punch)}, ${fmtTime(lifetime.last_punch)}` : null, icon: <FaClockRotateLeft />, tone: "bg-[#deecfd] text-[#0b70e0]" },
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
    <button type="button" onClick={() => fileRef.current?.click()} disabled={photo.busy}
      className="group flex h-full min-h-[76px] w-full sm:min-h-[92px] items-center gap-3 rounded-2xl border border-dashed border-[#cdbff5] bg-[#f6f2ff] p-3.5 text-left transition hover:border-[#5a34cb] active:scale-[0.99] disabled:opacity-70">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#5a34cb] text-[15px] text-white" aria-hidden><FaCamera /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-5">{photo.busy ? "Uploading photo…" : image ? "Change profile photo" : "Add a profile photo"}</span>
        <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">JPG, PNG or WebP. No password needed</span>
      </span>
    </button>
  );
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");

  return (
    <div className="space-y-4 text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif]">
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Choose a profile photo"
        onChange={(e) => { void changePhoto(e.target.files?.[0]); e.target.value = ""; }} />

      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title={p.user_name} subtitle={subtitle}
          art={(
            <button type="button" onClick={() => fileRef.current?.click()} disabled={photo.busy} aria-label="Change profile photo"
              className="relative shrink-0 rounded-full bg-gradient-to-br from-[#fba806] via-[#f3184a] to-[#6b42e0] p-[3px] shadow-[0_6px_14px_rgba(90,52,203,0.28)] transition active:scale-95">
              <UserAvatar name={p.user_name} image={image} className={`h-[62px] w-[62px] rounded-full border-[3px] border-[#fbf0e6] text-[25px] sm:h-[81px] sm:w-[81px] sm:text-[33.5px] ${photo.busy ? "opacity-50" : ""}`} />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#fbf0e6] bg-[#5a34cb] text-[11.5px] text-white" aria-hidden><FaCamera /></span>
            </button>
          )}
          actions={(
            <>
              <button type="button" onClick={reload} disabled={record.loading || mine.loading} aria-label="Refresh" className={`${quietBtn} w-10 px-0!`}><FaArrowRotateRight className={record.loading || mine.loading ? "animate-spin" : ""} aria-hidden /></button>
              <button type="button" onClick={() => setEdit("password")} disabled={!me}
                className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-4 text-[13px] font-semibold text-white shadow-[0_4px_10px_rgba(90,52,203,0.3)] transition hover:brightness-110 disabled:opacity-60 max-md:flex-1"><FaKey aria-hidden /> Change password</button>
            </>
          )}>
          <div className="relative">
            {photo.error || photo.done ? (
              <p role={photo.error ? "alert" : "status"} className={`mb-3 flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12px] ${photo.error ? "bg-[#fdd9de] text-[#a50e30]" : "bg-[#d9f3e0] text-[#0a6b3b]"}`}>
                {photo.error ? <FaTriangleExclamation className="shrink-0" aria-hidden /> : <FaCheck className="shrink-0" aria-hidden />}{photo.error ?? "Your new photo is saved."}
              </p>
            ) : null}
            <dl className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-4 xl:max-[1399px]:grid-cols-2">
              {facts.map((f) => <Fact key={f.label} {...f} value={f.value ?? <span className="font-medium text-[#5c5f82]">Not added</span>} />)}
            </dl>
          </div>
        </HistoryHero>

        <HomeCard icon={<FaCalendarCheck />} iconClassName="bg-[#d9f3e0] text-[#0a9f55]" title="Attendance so far" subtitle={lifetime.first_day ? `Since ${fmtDate(lifetime.first_day)}` : "No records yet"} className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col pt-3.5"
          action={<Link href={attendanceHref} className="text-[12.5px] font-semibold text-[#5a34cb] hover:underline">History</Link>}>
          <HistoryTiles items={[
            { k: "Present", v: lifetime.present ?? 0, icon: <FaCheck />, bg: "bg-[#d9f3e0]", fg: "text-[#0a9f55]" },
            { k: "Late", v: lifetime.late ?? 0, icon: <FaRegClock />, bg: "bg-[#fee0c0]", fg: "text-[#c25700]" },
            { k: "Punches", v: Number(lifetime.punches ?? 0).toLocaleString("en-IN"), icon: <FaFingerprint />, bg: "bg-[#ece2fd]", fg: "text-[#5a34cb]" },
          ]} />
          <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-[#d3ebdb] bg-[#eef9f0] px-3.5 py-2">
            <ProgressRing value={rate} label={`${rate}% attendance on record`} />
            <div>
              <p className="text-[17px] font-bold leading-6 tracking-[-0.03em] tabular-nums">{rate}%</p>
              <p className="text-[12px] leading-5 text-[#3b3f6b]">Attendance, {lifetime.absent ?? 0} days absent</p>
            </div>
          </div>
        </HomeCard>
      </div>

      <HistoryViewSwitch<View> value={view} onChange={setView} options={[
        { id: "contact", label: "Contact", icon: <FaShieldHalved /> }, { id: "work", label: "Work", icon: <FaBriefcase /> }, { id: "activity", label: "Activity", icon: <FaClockRotateLeft /> },
      ]} />

      <div className="grid items-start gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className={`grid gap-[14px] ${view === "activity" ? "max-lg:hidden" : ""}`}>
          <HomeCard icon={<FaShieldHalved />} iconClassName="bg-[#ece5ff] text-[#5a34cb]" title="Contact and security" subtitle="Tap a detail to change it" className={show("contact")} bodyClassName="pt-3.5">
            {me ? (
              <>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {contact.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setEdit(c.id)}
                        className={`group flex h-full min-h-[76px] w-full sm:min-h-[92px] items-center gap-3 rounded-2xl border p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#5a34cb]/50 hover:shadow-[0_6px_14px_rgba(88,70,140,0.14)] active:scale-[0.99] ${c.warn ? "border-[#f8d3ab] bg-[#fff6ea]" : "border-[#e9e0ee] bg-white/70"}`}>
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[15px] ${CHANGE[c.id].tone}`} aria-hidden>{CHANGE[c.id].icon}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11.5px] leading-[18px] text-[#4a4d78]">{CHANGE[c.id].label}</span>
                          <span className={`line-clamp-2 text-[13px] font-semibold leading-5 [overflow-wrap:anywhere] ${c.value ? "" : "text-[#5c5f82]"}`}>{c.value ?? "Not added yet"}</span>
                          {c.hint ? <span className={`mt-0.5 block text-[11.5px] leading-4 ${c.warn ? "text-[#a84a00]" : "text-[#5c5f82]"}`}>{c.hint}</span> : null}
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[12px] text-[#5a34cb] transition group-hover:bg-[#5a34cb] group-hover:text-white" aria-hidden><FaPen /></span>
                      </button>
                    </li>
                  ))}
                  <li>{photoTile}</li>
                </ul>
                {me.informed.length ? (
                  <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#ece5ff] px-3.5 py-2.5 text-[12px] leading-5 text-[#3b2f86]">
                    <FaUserGroup className="mt-[3px] shrink-0 text-[#5a34cb]" aria-hidden />
                    <span>Every change is recorded and sent to {me.informed.map((w, i) => <span key={w.user_id}>{i ? (i === me.informed.length - 1 ? " and " : ", ") : ""}<b className="font-semibold">{w.user_name}</b> ({w.is_manager ? "your manager" : "HR"})</span>)}.</span>
                  </p>
                ) : null}
              </>
            ) : mine.error ? <ErrorBlock message={mine.error} onRetry={mine.reload} /> : (
              <div className="grid gap-2.5 sm:grid-cols-2" aria-busy="true" aria-label="Loading your details">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-2xl bg-[#efe8f3]" />)}</div>
            )}
          </HomeCard>

          <HomeCard icon={<FaBriefcase />} iconClassName="bg-[#deecfd] text-[#0b70e0]" title="Work details" subtitle="Kept by HR" className={show("work")} bodyClassName="pt-3.5">
            <dl className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3">
              {filled.map((w) => <Fact key={w.label} {...w} />)}
            </dl>
            {missing.length ? <p className="mt-3 text-[11.5px] leading-5 text-[#4a4d78]">Not added yet: {missing.join(", ")}. HR can add these.</p> : null}
          </HomeCard>
        </div>

        <div className={`grid gap-[14px] md:max-xl:grid-cols-2 ${view === "contact" ? "max-lg:hidden" : ""}`}>
          <HomeCard icon={<FaClockRotateLeft />} iconClassName="bg-[#fdedbd] text-[#855400]" title="Recent changes" subtitle="What you updated" className={`md:max-xl:col-span-2 ${show("activity")}`} bodyClassName="pt-3.5">
            {me?.changes.length ? (
              <ul className="max-h-[272px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                {me.changes.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border border-[#e9e0ee] bg-white/60 px-3 py-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[13px] ${CHANGE[c.field].tone}`} aria-hidden>{CHANGE[c.field].icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold leading-5">{CHANGE[c.field].label}</span>
                      <span className="block text-[11.5px] leading-4 text-[#4a4d78]">{fmtDate(c.changed_at)}, {fmtTime(c.changed_at)}</span>
                    </span>
                    {c.confirmed_by ? <span className="shrink-0 rounded-lg bg-[#d9f3e0] px-2 py-0.5 text-[11px] font-semibold text-[#0a6b3b]">{c.confirmed_by === "code" ? "Email code" : "Password"}</span> : null}
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>{me ? "You have not changed anything yet." : mine.error ? "Could not load your changes." : "Loading…"}</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaPlane />} iconClassName="bg-[#d9f3e0] text-[#0a9f55]" title="Leave balance" subtitle="Days left" className={show("work")} bodyClassName="pt-3.5"
            action={<Link href={leavesHref} className="text-[12.5px] font-semibold text-[#5a34cb] hover:underline">Apply</Link>}>
            {leaves.length ? (
              <ul className="space-y-3">
                {leaves.map((l, i) => (
                  <li key={l.leave_type_name}>
                    <div className="flex items-baseline justify-between gap-3 text-[12.5px] leading-5">
                      <span className="truncate text-[#23265a]">{l.leave_type_name}</span>
                      <span className="shrink-0 tabular-nums text-[#4a4d78]"><b className="text-[13.5px] font-bold text-[#0b0b4f]">{l.remaining_leaves}</b> of {l.total_leaves}</span>
                    </div>
                    <div className="mt-1 h-[7px] overflow-hidden rounded-full bg-[#e6e2ee]"><div className={`h-full rounded-full ${LEAVE_BARS[i % LEAVE_BARS.length]}`} style={{ width: `${l.total_leaves ? Math.min(100, Math.max(0, (l.remaining_leaves / l.total_leaves) * 100)) : 0}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : <HomeEmpty>No leave balance yet.</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaFingerprint />} iconClassName="bg-[#ffd9dc] text-[#c4123b]" title="Biometric" subtitle="Registered on the machines" className={show("work")} bodyClassName="pt-3.5">
            <dl className="grid grid-cols-2 gap-2.5">
              <Fact label="Face" value={templates(/face/i) ? "Added" : "Not added"} icon={<FaFaceSmile />} tone="bg-[#fdd9de] text-[#c4123b]" />
              <Fact label="Fingers" value={templates(/finger/i)} icon={<FaFingerprint />} tone="bg-[#ece5ff] text-[#5a34cb]" />
            </dl>
            {biometric.machines.length ? (
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {biometric.machines.map((m) => (
                  <li key={m.essl_device_id} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-[#efe8f8] px-2.5 py-1.5 text-[11.5px] font-semibold capitalize leading-4 text-[#23265a]"><FaServer className="shrink-0 text-[#5a34cb]" aria-hidden /><span className="truncate">{m.device_name ?? `Machine ${m.essl_device_id}`}</span></li>
                ))}
              </ul>
            ) : <p className="mt-2.5 text-[12px] text-[#4a4d78]">Not registered on any machine.</p>}
            <Link href={`${attendanceHref}/punches`} className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5a34cb] hover:underline">See my punches <FaChevronRight className="text-[10px]" aria-hidden /></Link>
          </HomeCard>
        </div>
      </div>

      {edit && me ? <EditDetailModal key={edit} orgId={orgId} name={p.user_name.split(/\s+/)[0]} edit={edit} profile={me} onClose={closeEdit} onSaved={mine.reload} /> : null}
    </div>
  );
}
