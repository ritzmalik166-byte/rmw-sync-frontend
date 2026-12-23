"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FaArrowRight, FaCalendarCheck, FaCalendarDays, FaChevronRight, FaCircleCheck, FaCircleXmark, FaClipboardCheck, FaCommentDots, FaCrown, FaEnvelope,
  FaHourglassHalf, FaLeaf, FaMagnifyingGlass, FaPen, FaRotateRight, FaSitemap, FaUserPlus, FaUsers, FaUsersRectangle,
} from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryStatGroup, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import CorrectionModal from "@/components/portal-dashboard/my-team/CorrectionModal";
import { ghostBtn, headIcon } from "@/components/portal-dashboard/tasks/taskUi";
import { colleagueChatHref, useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { clearMyOrgTeamCache, readMyOrgTeamCache, shouldRefreshMyOrgTeamCache, writeMyOrgTeamCache } from "@/lib/employeeManagementCache";
import { useEmployeePortal } from "@/lib/employeePortal";
import { localDate } from "@/lib/myTasks";
import { type TeamMapData, personNote } from "@/lib/teamMap";
import type { ApiError } from "@/services/auth";
import { type AttendanceQueryRow, attendanceCategoryLabel } from "@/services/attendanceQueries";
import { jwtUserId } from "@/services/chatApplication";
import { type OrgTeamDetail, type TeamAttendanceQueryRow, fetchMyOrgTeam } from "@/services/orgTeams";

type View = "team" | "leave" | "corrections";
type Member = { user_id: number; user_name: string; user_email: string; user_image?: string | null; joined?: string | null; lead?: boolean };

const FIRST_PEOPLE = 9;
const DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
const COVERS = ["from-[#d9ccfb] to-[#b9a3f1]", "from-[#cfe4fd] to-[#92c1f6]", "from-[#cdeed6] to-[#90d3a6]", "from-[#fee0c0] to-[#f8bd84]", "from-[#fbd3de] to-[#f1a5bd]"];
const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-4 text-[14px] font-semibold text-white shadow-[0_4px_12px_rgba(90,52,203,0.35)] transition hover:brightness-110 active:scale-[0.98]";
const STATUS: Record<string, { label: string; cls: string; icon: ReactNode }> = {
  pending: { label: "Pending", cls: "bg-[#fdedbd] text-[#855400]", icon: <FaHourglassHalf /> },
  approved: { label: "Approved", cls: "bg-[#c9ecd0] text-[#0a7f45]", icon: <FaCircleCheck /> },
  rejected: { label: "Rejected", cls: "bg-[#fdd9de] text-[#b80f36]", icon: <FaCircleXmark /> },
};
const statusOf = (v: unknown) => { const s = String(v ?? "pending").toLowerCase(); return STATUS[s] ? s : "pending"; };

function StatusChip({ status }: { status: unknown }) {
  const s = STATUS[statusOf(status)];
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-semibold ${s.cls}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{s.label}</span>;
}

function MemberCard({ member, note, isMe, chatHref, onOpen }: { member: Member; note: string; isMe: boolean; chatHref: string; onOpen: () => void }) {
  const cover = COVERS[[...member.user_name].reduce((s, c) => s + c.charCodeAt(0), 0) % COVERS.length];
  return (
    <li className={`group relative flex min-w-0 overflow-hidden rounded-2xl border bg-white/65 transition hover:border-[#cdbff5] hover:bg-white hover:shadow-[0_8px_20px_rgba(88,70,140,0.14)] max-sm:items-center max-sm:gap-3 max-sm:p-2.5 sm:flex-col ${isMe ? "border-[#8b66ee] ring-1 ring-[#8b66ee]" : "border-[#e9e0e6]"}`}>
      <div className={`h-14 shrink-0 bg-gradient-to-br max-sm:hidden ${cover}`} aria-hidden />
      <UserAvatar name={member.user_name} image={member.user_image} className="h-12 w-12 rounded-full text-[20px] sm:mx-auto sm:-mt-8 sm:h-16 sm:w-16 sm:border-[3px] sm:border-white sm:text-[26px]" />
      <div className="min-w-0 flex-1 sm:px-3 sm:pb-3 sm:pt-2 sm:text-center">
        <h3 className="text-[15px] font-bold leading-5 tracking-[-0.02em]">
          <button type="button" onClick={onOpen} aria-haspopup="dialog" className="max-w-full truncate align-bottom after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[#5a34cb]">{member.user_name}</button>
        </h3>
        <p className="truncate text-[13px] leading-[18px] text-[#4a4d78]">{note}</p>
        <p className="mt-1.5 hidden items-center justify-center gap-1.5 text-[12.5px] leading-[18px] text-[#4a4d78] sm:flex"><FaEnvelope className="shrink-0 text-[11px] text-[#5a34cb]" aria-hidden /><span className="truncate">{member.user_email}</span></p>
        {member.joined ? <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] leading-[18px] text-[#4a4d78] whitespace-nowrap sm:justify-center"><FaCalendarCheck className="shrink-0 text-[11px] text-[#5a34cb]" aria-hidden />Joined {localDate(member.joined, DATE)}</p> : null}
      </div>
      {isMe || member.lead ? <span className={`rounded-lg px-2 text-[12px] font-semibold leading-6 sm:absolute sm:left-2 sm:top-2 ${isMe ? "bg-[#5a34cb] text-white" : "bg-[#fdedbd] text-[#855400]"}`}>{isMe ? "You" : <><span className="max-sm:hidden">Team </span><span className="max-sm:capitalize">lead</span></>}</span> : null}
      {isMe ? null : (
        <Link href={chatHref} aria-label={`Message ${member.user_name}`} title={`Message ${member.user_name}`}
          className="relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[15px] text-[#5a34cb] transition hover:bg-[#5a34cb] hover:text-white sm:absolute sm:right-2 sm:top-2 sm:h-9 sm:w-9 sm:bg-white/90">
          <FaCommentDots aria-hidden />
        </Link>
      )}
    </li>
  );
}

function Nothing({ icon, title, note }: { icon: ReactNode; title: string; note: string }) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-dashed border-[#ddd3e2] bg-white/40 p-3.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] text-[18px] text-[#5a34cb]" aria-hidden>{icon}</span>
      <div><p className="text-[14px] font-semibold leading-5">{title}</p><p className="text-[13px] leading-[18px] text-[#4a4d78]">{note}</p></div>
    </div>
  );
}

export default function MyTeamPage() {
  return <Suspense fallback={null}><MyTeamContent /></Suspense>;
}

function MyTeamContent() {
  const orgParam = String(useParams()?.org_id ?? "");
  const orgId = Number(orgParam);
  const teamId = useSearchParams().get("team_id");
  const router = useRouter();
  const pathname = usePathname();
  const openProfile = useColleagueProfile();
  const company = useEmployeePortal<TeamMapData>(orgParam, "team-map");
  const meId = typeof window === "undefined" ? null : jwtUserId(localStorage.getItem("token"));

  const cached = orgId ? readMyOrgTeamCache(orgId, teamId) : null;
  const [team, setTeam] = useState<OrgTeamDetail | null>(cached?.team ?? null);
  const [noTeam, setNoTeam] = useState(cached?.noTeam ?? false);
  const [busy, setBusy] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("team"); // phone and tablet show one at a time
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [correction, setCorrection] = useState<{ row: AttendanceQueryRow | null } | null>(null);
  const closeCorrection = useCallback(() => setCorrection(null), []);

  const load = useCallback(async (force: boolean) => {
    const token = localStorage.getItem("token");
    if (!orgId || !token) {
      setBusy(false);
      return setError(token ? "This organization link is not valid." : "You are not signed in.");
    }
    if (force) clearMyOrgTeamCache(orgId, teamId);
    else if (!shouldRefreshMyOrgTeamCache(orgId, teamId)) return;
    setBusy(true);
    setError(null);
    let next: { team: OrgTeamDetail | null; noTeam: boolean } | null = null;
    try {
      next = { team: await fetchMyOrgTeam(token, orgId, teamId ?? undefined), noTeam: false };
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 404) next = { team: null, noTeam: true }; // not added to a team yet
      else setError(err.message || "Could not load your team.");
    }
    if (next) {
      setTeam(next.team);
      setNoTeam(next.noTeam);
      writeMyOrgTeamCache(orgId, teamId, next);
    }
    setBusy(false);
  }, [orgId, teamId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the API; the cached copy is already on screen
    void load(false);
  }, [load]);

  const refresh = () => { void load(true); company.reload(); };
  const leaves = team?.my_leave_queries ?? [];
  const corrections = team?.my_attendance_related_queries ?? [];
  const count = (rows: unknown[], status: string) => rows.filter((r) => statusOf((r as { status?: string }).status ?? (r as { query_status?: string }).query_status) === status).length;
  const applyLeave = () => router.push(`/user-dashboard/${orgParam}/my-leaves?apply=1${team ? `&team_id=${team.team_id}` : ""}`);
  const mapHref = `/user-dashboard/${orgParam}/my-team/map`;

  const info = useMemo(() => new Map((company.data?.people ?? []).map((p) => [p.user_id, p])), [company.data]);
  const noteOf = (id: number) => { const p = info.get(id); return p ? personNote(p) : "Team member"; };
  // The lead first, then you, then everyone else. Without a team, the whole company is listed instead.
  const everyone: Member[] = team
    ? team.members.map((m) => ({ user_id: Number(m.user_id), user_name: m.user_name, user_email: m.user_email, user_image: m.user_image, joined: m.joined_date, lead: Number(m.user_id) === Number(team.admin_id) }))
    : noTeam ? (company.data?.people ?? []) : [];
  const members = [...everyone].sort((a, b) => Number(b.lead ?? false) - Number(a.lead ?? false) || Number(b.user_id === meId) - Number(a.user_id === meId) || a.user_name.localeCompare(b.user_name));
  const q = query.trim().toLowerCase();
  const found = members.filter((m) => !q || `${m.user_name} ${m.user_email} ${noteOf(m.user_id)}`.toLowerCase().includes(q));
  const leadId = team ? Number(team.admin_id) : null;
  const lead = leadId ? { user_id: leadId, user_name: team?.admin_name ?? "Team lead", user_image: members.find((m) => m.user_id === leadId)?.user_image } : null;
  const inTeams = new Set(company.data?.memberships.map((m) => m.user_id));
  const withoutTeam = company.data ? company.data.people.filter((p) => !inTeams.has(p.user_id)).length : "–";
  const mine = members.find((m) => m.user_id === meId);
  const ready = team != null || noTeam;
  const show = (v: View) => (view === v ? "" : "max-lg:hidden");
  const search = (
    <label className="relative block">
      <span className="sr-only">Search people</span>
      <FaMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#5a34cb]" aria-hidden />
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="h-10 w-full rounded-xl border border-[#ded8e6] bg-white/80 pl-9 pr-3 text-[13.5px] font-medium outline-none transition focus:border-[#5a34cb] focus:ring-2 focus:ring-[#5a34cb]/20" />
    </label>
  );

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      {/* Row 1: header, split like the home page into a wide card and a side card */}
      <div className="grid grid-cols-1 gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero art="/portal/employee/art-people.svg" title={team?.team_name ?? "My team"}
          subtitle={team ? team.team_info?.trim() || "Your team and your requests" : noTeam ? "You are not in a team yet" : error ? "Could not load your team" : "Loading your team"}
          actions={
            <div className="flex gap-2 max-md:w-full">
              <button type="button" onClick={refresh} aria-label="Refresh" className={`${ghostBtn} w-10 shrink-0 px-0!`}><FaRotateRight className={busy ? "animate-spin" : ""} aria-hidden /></button>
              <button type="button" onClick={() => setCorrection({ row: null })} className={`${ghostBtn} max-md:flex-1`}><FaClipboardCheck className="text-[#5a34cb]" aria-hidden /> Correction</button>
              <button type="button" onClick={applyLeave} className={`${primaryBtn} max-md:flex-1 max-sm:px-2.5!`}><FaLeaf aria-hidden /> Apply leave</button>
            </div>
          }>
          {ready ? (
            <div className="relative grid gap-3 sm:grid-cols-2">
              <HistoryStatGroup title="My leave requests" note={`${leaves.length} total`} items={[
                { kind: "half_day", label: "Pending", value: count(leaves, "pending"), icon: <FaHourglassHalf /> },
                { kind: "present", label: "Approved", value: count(leaves, "approved") },
                { kind: "absent", label: "Rejected", value: count(leaves, "rejected") },
              ]} />
              <HistoryStatGroup title="My corrections" note={`${corrections.length} total`} items={[
                { kind: "half_day", label: "Pending", value: count(corrections, "pending"), icon: <FaHourglassHalf /> },
                { kind: "present", label: "Approved", value: count(corrections, "approved") },
                { kind: "absent", label: "Rejected", value: count(corrections, "rejected") },
              ]} />
            </div>
          ) : <div className="h-[142px]" />}
        </HistoryHero>

        <HomeCard className="flex h-full min-w-0 flex-col" bodyClassName="flex flex-1 flex-col justify-between gap-3 md:max-xl:grid md:max-xl:grid-cols-2 md:max-xl:items-center md:max-xl:gap-5"
          icon={team ? <FaCrown /> : <FaUsersRectangle />} iconClassName={`${headIcon} bg-[#fdedbd] text-[#a86a00]`} title={team ? "Team lead" : "Your company"} subtitle={team ? "Runs this team" : "Everyone you work with"}>
          {lead ? (
            <button type="button" onClick={() => openProfile(lead)} aria-haspopup="dialog" className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-[#e9e0e6] bg-white/60 p-2.5 text-left transition hover:border-[#cdbff5] hover:bg-white">
              <UserAvatar name={lead.user_name} image={lead.user_image} className="h-12 w-12 rounded-full text-[20px]" />
              <span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-bold leading-5 tracking-[-0.02em] group-hover:text-[#5a34cb]">{lead.user_name}{leadId === meId ? " (you)" : ""}</span><span className="block truncate text-[13px] leading-[18px] text-[#4a4d78]">{noteOf(lead.user_id)}</span></span>
              <FaChevronRight className="shrink-0 text-[11px] text-[#8a86a8]" aria-hidden />
            </button>
          ) : noTeam ? (
            <p className="flex items-start gap-3 rounded-xl bg-[#ece5ff] p-3 text-[13.5px] leading-[19px] text-[#23265a]"><FaUserPlus className="mt-0.5 shrink-0 text-[16px] text-[#5a34cb]" aria-hidden />HR adds people to teams. Your team will appear here once you are added.</p>
          ) : <div className="h-[70px]" />}
          {team ? (
            <HistoryTiles items={[
              { k: "Members", v: members.length, icon: <FaUsers />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
              { k: "You joined", v: localDate(mine?.joined, { month: "short", year: "numeric" }), icon: <FaCalendarCheck />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
              { k: "Created", v: localDate(team.created_at, { month: "short", year: "numeric" }), icon: <FaCalendarDays />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
            ]} />
          ) : (
            <HistoryTiles items={[
              { k: "People", v: company.data?.people.length ?? "–", icon: <FaUsers />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
              { k: company.data?.teams.length === 1 ? "Team" : "Teams", v: company.data?.teams.length ?? "–", icon: <FaUsersRectangle />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
              { k: "No team yet", v: withoutTeam, icon: <FaUserPlus />, bg: "bg-[#fee0c0]", fg: "text-[#c25700]" },
            ]} />
          )}
        </HomeCard>
      </div>

      {error ? <ErrorBlock message={error} onRetry={() => void load(true)} /> : null}
      {!ready && busy ? (
        <div className="grid gap-[14px] sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading your team">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[190px] animate-pulse rounded-[18px] bg-white/70" />)}</div>
      ) : null}

      {ready ? (
        <>
          <HistoryViewSwitch value={view} onChange={setView} options={[
            { id: "team", label: team ? "Team" : "People", icon: <FaUsers /> },
            { id: "leave", label: "Leave", icon: <FaLeaf /> },
            { id: "corrections", label: "Corrections", icon: <FaClipboardCheck /> },
          ]} />

          {/* Row 2: people, then the employee's own requests (beside from xl, below on small laptops) */}
          <div className="grid grid-cols-1 items-start gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <HomeCard className={`min-w-0 ${show("team")}`} icon={<FaUsers />} iconClassName={`${headIcon} bg-[#ffc9cd]`} title={team ? "Team members" : "People in your company"}
              subtitle={q ? `${found.length} of ${members.length} match` : "Tap a card to open the profile"} action={<div className="w-[230px] max-lg:hidden">{search}</div>}>
              <div className="mb-3 lg:hidden">{search}</div>
              {found.length ? (
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-3">
                  {(showAll || q ? found : found.slice(0, FIRST_PEOPLE)).map((m) => (
                    <MemberCard key={m.user_id} member={m} note={noteOf(m.user_id)} isMe={m.user_id === meId} chatHref={colleagueChatHref(pathname, orgParam, m.user_id)} onOpen={() => openProfile(m)} />
                  ))}
                </ul>
              ) : company.loading && !members.length ? <div className="h-40 animate-pulse rounded-xl bg-[#ece5f5]" aria-busy="true" /> : (
                <Nothing icon={<FaUsers />} title={q ? "No one matches" : company.error && !team ? "Could not load people" : "No one here yet"} note={q ? "Try another name or role." : company.error && !team ? company.error : "New members will appear here."} />
              )}
              {!q && found.length > FIRST_PEOPLE ? (
                <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 h-11 w-full rounded-xl bg-[#ece5ff] text-[14px] font-semibold text-[#5a34cb] transition hover:bg-[#dfd4ff] active:scale-[0.99]">{showAll ? "Show fewer people" : `Show all ${found.length} people`}</button>
              ) : null}
            </HomeCard>

            <div className={`grid min-w-0 grid-cols-1 gap-x-[14px] gap-y-4 lg:max-xl:grid-cols-2 ${view === "team" ? "max-lg:hidden" : ""}`}>
              <Link href={mapHref} className="group relative flex min-h-[112px] items-center overflow-hidden rounded-[18px] bg-gradient-to-br from-[#2a1f6b] to-[#6b42e0] p-4 text-white shadow-[0_8px_18px_rgba(88,70,140,0.25)] sm:px-5 lg:max-xl:col-span-2 max-lg:hidden">
                <img src="/portal/employee/art-people.svg" alt="" className="pointer-events-none absolute -bottom-3 right-4 h-[108px] w-auto transition group-hover:scale-105" />
                <span className="relative pr-28"><span className="flex items-center gap-2 text-[17px] font-bold tracking-[-0.03em]"><FaSitemap aria-hidden /> Team map</span><span className="mt-0.5 block text-[13px] leading-[18px] text-[#ddd5ff]">See who works with whom</span><span className="mt-2 inline-flex items-center gap-2 text-[13.5px] font-semibold">Open the map <FaArrowRight className="text-[11px] transition group-hover:translate-x-1" aria-hidden /></span></span>
              </Link>

              <HomeCard className={`min-w-0 ${show("leave")}`} icon={<FaLeaf />} iconClassName={`${headIcon} bg-[#dcf1de] text-[#0a9f55]`} title="My leave requests" subtitle={team ? "Sent for this team" : "Sent through a team"}
                action={<Link href={`/user-dashboard/${orgParam}/my-leaves`} className="text-[13.5px] font-semibold text-[#5a34cb] hover:underline">All leaves</Link>}>
                {leaves.length ? (
                  <ul className="grid xl:max-h-[272px] gap-2 overflow-y-auto sm:max-lg:grid-cols-2">
                    {leaves.map((r) => (
                      <li key={r.id} className="rounded-xl border border-[#e9e0e6] bg-white/60 p-3">
                        <div className="flex items-center justify-between gap-2"><p className="truncate text-[14px] font-semibold capitalize">{(r.leave_type_name || r.leave_type || "Leave").replace(/_/g, " ")}</p><StatusChip status={r.status} /></div>
                        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#4a4d78]"><FaCalendarDays className="text-[#5a34cb]" aria-hidden />{localDate(r.start_date, DATE)}{r.end_date && r.end_date !== r.start_date ? ` – ${localDate(r.end_date, DATE)}` : ""}</p>
                        {r.reason ? <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-[#4a4d78]">{r.reason}</p> : null}
                        {/* the API returns the reviewer's name in approved_by */}
                        {r.approved_by_name || (r.approved_by && Number.isNaN(Number(r.approved_by))) ? <p className="mt-1 text-[12.5px] text-[#4a4d78]">Reviewed by {r.approved_by_name || String(r.approved_by)}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : <Nothing icon={<FaLeaf />} title="No leave requests" note={team ? "Leave you request for this team shows here." : "Your leave history is in My Leaves."} />}
              </HomeCard>

              <HomeCard className={`min-w-0 ${show("corrections")}`} icon={<FaClipboardCheck />} iconClassName={`${headIcon} bg-[#deecfd] text-[#0b70e0]`} title="My corrections" subtitle="Missed or late punches"
                action={<button type="button" onClick={() => setCorrection({ row: null })} className="text-[13.5px] font-semibold text-[#5a34cb] hover:underline">New</button>}>
                {corrections.length ? (
                  <ul className="grid xl:max-h-[272px] gap-2 overflow-y-auto sm:max-lg:grid-cols-2">
                    {corrections.map((r: TeamAttendanceQueryRow) => (
                      <li key={r.id} className="rounded-xl border border-[#e9e0e6] bg-white/60 p-3">
                        <div className="flex items-center justify-between gap-2"><p className="truncate text-[14px] font-semibold">{attendanceCategoryLabel(r.category)}</p><StatusChip status={r.query_status} /></div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[13px] text-[#4a4d78]">
                          <span className="flex items-center gap-1.5"><FaCalendarDays className="text-[#5a34cb]" aria-hidden />{localDate(r.attendance_date, DATE)}</span>
                          {statusOf(r.query_status) === "pending" ? <button type="button" onClick={() => setCorrection({ row: r as AttendanceQueryRow })} className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 font-semibold text-[#5a34cb] hover:bg-[#ece5ff]"><FaPen className="text-[11px]" aria-hidden /> Edit</button> : null}
                        </div>
                        <p className="mt-0.5 line-clamp-3 text-[13px] leading-[18px] text-[#4a4d78]">{r.query_message}</p>
                        {r.admin_response ? <p className="mt-2 rounded-lg bg-[#f1ecff] px-2.5 py-2 text-[13px] leading-[18px]"><b className="font-semibold">Reply: </b>{r.admin_response}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : <Nothing icon={<FaClipboardCheck />} title="No corrections" note="Missed a punch? Send a correction." />}
              </HomeCard>
            </div>
          </div>
        </>
      ) : null}

      {correction ? <CorrectionModal orgId={orgId} row={correction.row} onClose={closeCorrection} onSaved={() => void load(true)} /> : null}
    </div>
  );
}
