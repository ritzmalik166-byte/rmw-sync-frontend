"use client";

import { EmptyIcon } from "@/components/portal-dashboard/kit";
import { UsersRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { FaArrowRight, FaCrown, FaPen, FaPlus, FaStar, FaTrash, FaUserPlus, FaUsers } from "react-icons/fa6";
import { FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type Department, type Structure, type Team, toneOf } from "@/lib/orgStructure";
import type { MapPerson } from "@/lib/teamMap";
import { type Popup, askDelete } from "./StructurePopups";
import { Faces, SearchBox, count, iconBtn, plainBtn, primaryBtn } from "./structureUi";

type Props = { s: Structure; open: (p: Popup) => void };

/** The manager of a department or the lead of a team; tapping it changes who that is. */
function Head({ person, role, missing, onClick, icon }: { person?: MapPerson; role: string; missing: string; onClick?: () => void; icon: ReactNode }) {
  const inner = (
    <>
      {person ? <UserAvatar name={person.user_name} image={person.user_image} className="h-10 w-10 rounded-full text-[16px]" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-hr-line text-[13px] text-hr-primary" aria-hidden>{onClick ? <FaPlus /> : icon}</span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-5">{person?.user_name ?? (onClick ? missing : `No ${role.toLowerCase()} yet`)}</span><span className="block truncate text-[11.5px] leading-4 text-hr-muted">{role}</span></span>
      {person ? <span className="shrink-0 pr-1 text-[13.5px] text-hr-late-ink" aria-hidden>{icon}</span> : null}
    </>
  );
  const box = "flex w-full items-center gap-3 rounded-xl border border-hr-line bg-white p-2 text-left";
  return onClick ? <button type="button" onClick={onClick} aria-haspopup="dialog" title={person ? `Change the ${role.toLowerCase()}` : undefined} className={`${box} transition hover:border-hr-line hover:bg-white`}>{inner}</button> : <div className={box}>{inner}</div>;
}

export function Empty({ title, note, action }: { title: string; note: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-hr-leave/25 bg-white px-5 py-14 text-center">
      <EmptyIcon icon={UsersRound} />
      <h3 className="mt-4 text-[16px] font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-5 text-hr-muted">{note}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function DepartmentsTab({ s, open }: Props) {
  if (!s.departments.length) {
    return <Empty title="No departments yet" note="Create Digital, Creative, Accounts and so on, and give each one a manager." action={<button type="button" onClick={() => open({ kind: "department" })} className={primaryBtn}><FaPlus aria-hidden /> New department</button>} />;
  }
  return <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">{s.departments.map((d) => <DepartmentCard key={d.id} d={d} s={s} open={open} />)}</div>;
}

function DepartmentCard({ d, s, open }: Props & { d: Department }) {
  const tone = toneOf(d.id), people = s.departmentPeople.get(d.id)!, teams = s.teamsIn(d.id), loose = s.looseIn(d), mine = s.canManage(d.id);
  const unit = { unit: "department", id: d.id } as const;
  return (
    <article className="hrms-card overflow-hidden" aria-labelledby={`department-${d.id}`}>
      <div className={`h-1.5 ${tone.solid}`} aria-hidden />
      <div className="p-4 sm:p-5">
        <header className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 id={`department-${d.id}`} className="text-[16px] font-semibold leading-6 [overflow-wrap:anywhere]">{d.department_name}</h3>
            {d.department_info ? <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-[19px] text-hr-muted">{d.department_info}</p> : null}
          </div>
          {mine ? <button type="button" onClick={() => open({ kind: "department", id: d.id })} aria-label={`Edit ${d.department_name}`} title="Edit" className={`${iconBtn} -mt-2`}><FaPen aria-hidden /></button> : null}
          {s.me.full ? <button type="button" onClick={() => open(askDelete(s, unit))} aria-label={`Delete ${d.department_name}`} title="Delete" className={`${iconBtn} -mr-2 -mt-2 hover:bg-hr-absent-soft hover:text-hr-absent-ink`}><FaTrash aria-hidden /></button> : null}
        </header>

        <div className="mt-3.5"><Head person={s.person.get(d.manager_id ?? 0)} role="Manager" missing="Choose a manager" icon={<FaCrown />} onClick={s.me.full ? () => open({ kind: "head", ...unit }) : undefined} /></div>

        <button type="button" onClick={() => open({ kind: "members", ...unit })} aria-haspopup="dialog" className="mt-3 flex w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left transition hover:bg-white">
          <Faces people={people} /><span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{count(people.length, "person", "people")}</span><FaArrowRight className="mr-1 shrink-0 text-[11.5px] text-hr-primary" aria-hidden />
        </button>

        <ul className="mt-2 space-y-1.5 border-t border-hr-line pt-3">
          {teams.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => open({ kind: "members", unit: "team", id: t.id })} aria-haspopup="dialog" className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left transition hover:brightness-[0.97] ${tone.soft}`}>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[18px]">{t.team_name}</span><span className="block truncate text-[11.5px] leading-4 text-hr-muted">{t.lead_id ? `Led by ${s.person.get(t.lead_id)?.user_name ?? "someone who left"}` : "No lead yet"}</span></span>
                <span className={`shrink-0 text-[12px] font-semibold tabular-nums ${tone.ink}`}><FaUsers className="mr-1.5 inline text-[11.5px]" aria-hidden />{s.teamPeople.get(t.id)!.length}<span className="sr-only"> people</span></span>
              </button>
            </li>
          ))}
          {!teams.length ? <li className="px-1 text-[12.5px] leading-5 text-hr-muted">No teams yet</li> : null}
        </ul>
        {teams.length && loose.length ? <p className="mt-2 px-1 text-[12px] leading-[18px] text-hr-late-ink">{count(loose.length, "person is", "people are")} not in a team yet</p> : null}

        {mine ? (
          <div className="mt-4 flex gap-2.5 [&>*]:flex-1 [&>*]:px-2">
            {s.me.full ? <button type="button" onClick={() => open({ kind: "add", ...unit })} className={plainBtn}><FaUserPlus aria-hidden /> Add people</button> : null}
            <button type="button" onClick={() => open({ kind: "team", departmentId: d.id })} className={plainBtn}><FaPlus aria-hidden /> New team</button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function TeamsTab({ s, open, teamHref }: Props & { teamHref?: (id: number) => string }) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const q = query.trim().toLowerCase();
  const shown = s.teams.filter((t) => (!department || String(t.department_id ?? "none") === department)
    && (!q || [t.team_name, t.team_info, s.department.get(t.department_id ?? 0)?.department_name, ...s.teamPeople.get(t.id)!.map((p) => p.user_name)].join(" ").toLowerCase().includes(q)));
  const create = <button type="button" onClick={() => open({ kind: "team", departmentId: Number(department) || null })} className={primaryBtn}><FaPlus aria-hidden /> New team</button>;
  if (!s.teams.length) return <Empty title="No teams yet" note="Teams live inside a department, for example Graphic designers and Video editors in Creative." action={create} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="min-w-0 flex-1"><SearchBox value={query} onChange={setQuery} label="Search teams or people" /></div>
        <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department" className={`${FIELD} sm:w-56!`}>
          <option value="">All departments</option>
          {s.departments.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
          {s.teamsIn(null).length ? <option value="none">No department</option> : null}
        </select>
        {create}
      </div>
      {shown.length ? <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">{shown.map((t) => <TeamCard key={t.id} t={t} s={s} open={open} href={teamHref?.(t.id)} />)}</div> : <Empty title="No teams found" note="Try another name or department." />}
    </div>
  );
}

function TeamCard({ t, s, open, href }: Props & { t: Team; href?: string }) {
  const tone = toneOf(t.department_id), people = s.teamPeople.get(t.id)!, mine = s.canManage(t.department_id);
  const unit = { unit: "team", id: t.id } as const;
  return (
    <article className="hrms-card p-4 sm:p-5" aria-labelledby={`team-${t.id}`}>
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 id={`team-${t.id}`} className="text-[15px] font-semibold leading-6 [overflow-wrap:anywhere]">{t.team_name}</h3>
          <span className={`mt-1 inline-block max-w-full truncate rounded-lg px-2 text-[11.5px] font-semibold leading-6 ${tone.soft} ${tone.ink}`}>{s.department.get(t.department_id ?? 0)?.department_name ?? "No department"}</span>
        </div>
        {mine ? (
          <>
            <button type="button" onClick={() => open({ kind: "team", id: t.id })} aria-label={`Edit ${t.team_name}`} title="Edit" className={`${iconBtn} -mt-2`}><FaPen aria-hidden /></button>
            <button type="button" onClick={() => open(askDelete(s, unit))} aria-label={`Delete ${t.team_name}`} title="Delete" className={`${iconBtn} -mr-2 -mt-2 hover:bg-hr-absent-soft hover:text-hr-absent-ink`}><FaTrash aria-hidden /></button>
          </>
        ) : null}
      </header>
      {t.team_info ? <p className="mt-2 line-clamp-2 text-[12.5px] leading-[19px] text-hr-muted">{t.team_info}</p> : null}
      <div className="mt-3.5"><Head person={s.person.get(t.lead_id ?? 0)} role="Team lead" missing="Choose a team lead" icon={<FaStar />} onClick={mine ? () => open({ kind: "head", ...unit }) : undefined} /></div>
      <button type="button" onClick={() => open({ kind: "members", ...unit })} aria-haspopup="dialog" className="mt-3 flex w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left transition hover:bg-white">
        <Faces people={people} /><span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{count(people.length, "person", "people")}</span><FaArrowRight className="mr-1 shrink-0 text-[11.5px] text-hr-primary" aria-hidden />
      </button>
      {mine || href ? (
        <div className="mt-3 flex gap-2.5 [&>*]:flex-1 [&>*]:px-2">
          {mine ? <button type="button" onClick={() => open({ kind: "add", ...unit })} className={plainBtn}><FaUserPlus aria-hidden /> Add people</button> : null}
          {href ? <Link href={href} className={plainBtn}>Team page</Link> : null}
        </div>
      ) : null}
    </article>
  );
}
