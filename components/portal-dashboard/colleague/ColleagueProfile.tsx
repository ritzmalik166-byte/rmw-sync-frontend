"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  FaBriefcase, FaBuilding, FaCheck, FaChevronRight, FaCommentDots, FaCrown, FaEnvelope, FaIdBadge, FaRegCopy, FaSitemap, FaUsers, FaXmark,
} from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type ColleagueData, useEmployeePortal } from "@/lib/employeePortal";
import { titleCase } from "@/lib/teamMap";
import { getSyncConnectionBase } from "@/lib/syncConnectionPaths";
import { jwtUserId } from "@/services/chatApplication";

/**
 * Social-style profile popup for any colleague. To use it anywhere under the user dashboard:
 *
 *   const openProfile = useColleagueProfile();
 *   <button onClick={() => openProfile({ user_id, user_name, user_image })}>
 *
 * Only user_id is required; the name and photo just show instantly while the rest loads.
 * `stats` adds an optional row of numbers, e.g. tasks shared with that person.
 * Outside the user dashboard, wrap the page in <ColleagueProfileProvider> or render <ColleagueProfileModal>.
 */
export type ColleagueRef = {
  user_id: number; user_name?: string | null; user_image?: string | null; stats?: { label: string; value: ReactNode }[];
};

const OpenProfileContext = createContext<(person: ColleagueRef) => void>(() => {});

export function useColleagueProfile() {
  return useContext(OpenProfileContext);
}

export function ColleagueProfileProvider({ children }: { children: ReactNode }) {
  const params = useParams();
  const [person, setPerson] = useState<ColleagueRef | null>(null);
  const close = useCallback(() => setPerson(null), []);
  return (
    <OpenProfileContext.Provider value={setPerson}>
      {children}
      {person ? <ColleagueProfileModal key={person.user_id} orgId={String(params?.org_id ?? "")} person={person} onClose={close} /> : null}
    </OpenProfileContext.Provider>
  );
}

/** Link that opens the chat with one person. */
export function colleagueChatHref(pathname: string | null, orgId: string, userId: number) {
  return `${getSyncConnectionBase(pathname, orgId)}?user=${userId}`;
}

export function ColleagueProfileModal({ orgId, person, onClose }: { orgId: string; person: ColleagueRef; onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const openProfile = useColleagueProfile();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const { data, loading, error, reload } = useEmployeePortal<ColleagueData>(orgId, "colleague", { colleague_id: person.user_id });
  const isMe = jwtUserId(localStorage.getItem("token")) === Number(person.user_id);
  const name = data?.user_name ?? person.user_name ?? "Colleague";
  const pending = loading && !data;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      // keep keyboard focus inside the popup
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]")];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copyEmail = () => {
    if (!data) return;
    navigator.clipboard?.writeText(data.user_email).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };
  const message = () => {
    onClose();
    router.push(colleagueChatHref(pathname, orgId, person.user_id));
  };

  const title = data?.designation || (data?.role_name ? titleCase(data.role_name) : null);
  const tiles = data ? [
    { k: "Department", v: data.department_name, icon: <FaBuilding />, tint: "bg-[#eaf3fe] border-[#c9e0fa]", chip: "bg-[#0b70e0]" },
    { k: "Position", v: data.designation, icon: <FaBriefcase />, tint: "bg-[#fff1e0] border-[#f8d9b6]", chip: "bg-[#fb7a0a]" },
    { k: "Role", v: data.role_name && titleCase(data.role_name), icon: <FaIdBadge />, tint: "bg-[#f3eafe] border-[#dfccf5]", chip: "bg-[#6b2fd0]" },
  ] : [];
  // the map belongs to the employee dashboard, so the link is offered only there
  const mapHref = pathname?.startsWith("/user-dashboard/") ? `/user-dashboard/${orgId}/my-team/map?user=${person.user_id}` : null;
  const boss = data?.reports_to;

  return createPortal(
    <div
      className="drawer-backdrop-enter fixed inset-0 z-[100000] flex items-end justify-center bg-[#140d40]/55 backdrop-blur-[3px] [font-family:var(--font-inter),system-ui,sans-serif] sm:items-center sm:p-4"
      role="dialog" aria-modal="true" aria-labelledby="colleague-name"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={panelRef} className="hrms-popup success-banner-enter relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[480px] flex-col text-[#0b0b4f] max-sm:max-w-none max-sm:rounded-b-none!">
        <span className="absolute left-1/2 top-2.5 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-white/60 sm:hidden" aria-hidden />
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#140d40]/45 text-white backdrop-blur-sm transition hover:bg-[#140d40]/70">
          <FaXmark aria-hidden />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="h-[120px] bg-[#5a34cb] bg-cover bg-bottom sm:h-[146px]" style={{ backgroundImage: "url(/portal/employee/art-profile-cover.svg)" }} aria-hidden />

          {/* photo beside the name, overlapping the cover */}
          <div className="relative flex items-end gap-3.5 px-4 sm:gap-4 sm:px-6">
            <span className="-mt-11 shrink-0 rounded-full bg-[conic-gradient(from_210deg,#fba806,#fb7a0a,#f3184a,#a336d0,#5a34cb,#fba806)] p-[3.5px] shadow-[0_8px_20px_rgba(40,24,110,0.28)]">
              <UserAvatar name={name} image={data?.user_image ?? person.user_image} className="h-[77px] w-[77px] rounded-full border-4 border-[#fffbfa] text-[30px] sm:h-[88px] sm:w-[88px] sm:text-[34.5px]" />
            </span>
            <div className="min-w-0 flex-1 pb-1 pt-3">
              <h2 id="colleague-name" className="text-[17px] font-bold leading-[25px] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[19.5px] sm:leading-7">{name}</h2>
              {pending ? <span className="mt-1.5 block h-4 w-32 animate-pulse rounded-full bg-[#ece5f5]" /> : <p className="text-[13px] leading-5 text-[#4a4d78]">{title ?? "Team member"}</p>}
            </div>
          </div>
          {isMe || data?.is_owner ? (
            <div className="flex flex-wrap gap-2 px-4 pt-3 sm:px-6">
              {isMe ? <span className="rounded-lg bg-[#5a34cb] px-2.5 text-[11.5px] font-semibold leading-7 text-white">This is you</span> : null}
              {data?.is_owner ? <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#fdedbd] px-2.5 text-[11.5px] font-semibold leading-7 text-[#855400]"><FaCrown aria-hidden /> Organization owner</span> : null}
            </div>
          ) : null}

          {person.stats?.length ? (
            <dl className="mx-4 mt-4 grid auto-cols-fr grid-flow-col divide-x divide-[#e4d8dc] rounded-2xl border border-[#eadfd9] bg-[#fbf0e6] py-3 text-center sm:mx-6">
              {person.stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse px-1"><dt className="text-[11.5px] leading-4 text-[#4a4d78]">{s.label}</dt><dd className="text-[17.5px] font-bold leading-7 tabular-nums">{s.value}</dd></div>
              ))}
            </dl>
          ) : null}

          <div className="space-y-2.5 px-4 pb-5 pt-4 sm:px-6">
            {error && !data ? (
              <p className="rounded-xl bg-[#fdd9de] px-4 py-3 text-[12px] text-[#a50e30]" role="alert">
                {error} <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
              </p>
            ) : pending ? (
              <div className="grid grid-cols-3 gap-2.5" aria-busy="true" aria-label="Loading profile">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[100px] animate-pulse rounded-2xl bg-[#ece5f5] last:col-span-3 last:h-[62px]" />)}</div>
            ) : data ? (
              <>
                <dl className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {tiles.map((r) => (
                    <div key={r.k} className={`flex min-w-0 flex-col rounded-2xl border p-2.5 sm:p-3 ${r.tint}`}>
                      <span className={`flex h-8 w-8 items-center justify-center rounded-[10px] text-[13px] text-white sm:h-8 sm:w-8 sm:text-[13.5px] ${r.chip}`} aria-hidden>{r.icon}</span>
                      <dt className="mt-2 text-[11.5px] leading-4 text-[#4a4d78]">{r.k}</dt>
                      <dd className={`text-[12.5px] leading-[18px] [overflow-wrap:anywhere] sm:text-[13px] sm:leading-5 ${r.v ? "font-bold" : "text-[#5c5f82]"}`}>{r.v || "Not added"}</dd>
                    </div>
                  ))}
                </dl>

                <div className={`grid gap-2.5 ${boss && data.teams.length ? "min-[400px]:grid-cols-2" : ""}`}>
                  {boss ? (
                    <button type="button" onClick={() => openProfile(boss)} className="group flex min-w-0 items-center gap-2.5 rounded-2xl border border-[#e9e0ee] bg-white/75 p-2.5 text-left transition hover:border-[#cdbff5] hover:bg-white">
                      <UserAvatar name={boss.user_name} image={boss.user_image} className="h-9 w-9 rounded-full text-[15px]" />
                      <span className="min-w-0 flex-1"><span className="block text-[11.5px] leading-4 text-[#4a4d78]">Reports to</span><span className="block truncate text-[13px] font-bold leading-5 group-hover:text-[#5a34cb]">{boss.user_name}</span></span>
                      <FaChevronRight className="shrink-0 text-[11px] text-[#8a86a8]" aria-hidden />
                    </button>
                  ) : null}
                  {data.teams.length ? (
                    <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-[#e9e0ee] bg-white/75 p-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcf1de] text-[14px] text-[#0a9f55]" aria-hidden><FaUsers /></span>
                      <span className="min-w-0"><span className="block text-[11.5px] leading-4 text-[#4a4d78]">{data.teams.length === 1 ? "Team" : "Teams"}</span><span className="block text-[13px] font-bold leading-5 [overflow-wrap:anywhere]">{data.teams.join(", ")}</span></span>
                    </div>
                  ) : null}
                </div>

                <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-[#e9e0ee] bg-white/75 p-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fde2e6] text-[13.5px] text-[#d3123f]" aria-hidden><FaEnvelope /></span>
                  <div className="min-w-0 flex-1"><span className="block text-[11.5px] leading-4 text-[#4a4d78]">Email</span><a href={`mailto:${data.user_email}`} className="block text-[13px] font-bold leading-[18px] [overflow-wrap:anywhere] hover:text-[#5a34cb] hover:underline">{data.user_email}</a></div>
                  <button type="button" onClick={copyEmail} aria-label={copied ? "Email copied" : "Copy email"} title={copied ? "Copied" : "Copy email"}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${copied ? "bg-[#dcf1de] text-[#0a7f45]" : "bg-[#ece5ff] text-[#5a34cb] hover:bg-[#dfd4ff]"}`}>
                    {copied ? <FaCheck aria-hidden /> : <FaRegCopy aria-hidden />}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {!isMe || mapHref ? (
          <footer className="flex shrink-0 gap-2.5 border-t border-[#e9e0e6] bg-[#fbf6fb] px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
            {mapHref ? (
              <button type="button" onClick={() => { onClose(); router.push(mapHref); }}
                className="flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl border border-[#d5c8f3] bg-white text-[13px] font-semibold text-[#5a34cb] transition hover:bg-[#f1ecff] active:scale-[0.98]">
                <FaSitemap aria-hidden /> Show on map
              </button>
            ) : null}
            {!isMe ? (
              <button type="button" onClick={message}
                className="flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-[13px] font-semibold text-white shadow-[0_4px_12px_rgba(90,52,203,0.35)] transition hover:brightness-110 active:scale-[0.98]">
                <FaCommentDots aria-hidden /> Message
              </button>
            ) : null}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
