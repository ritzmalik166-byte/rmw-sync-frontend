"use client";

import { useState } from "react";
import { FaChartColumn, FaCircleCheck, FaClock, FaFileExcel, FaFilePdf, FaLayerGroup, FaTriangleExclamation, FaUserPlus } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryTiles } from "@/components/portal-dashboard/employee-portal/historyUi";
import { Dialog, count, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { StageChip } from "@/components/portal-dashboard/tasks/taskUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeePortal } from "@/lib/employeePortal";
import { taskStage } from "@/lib/myTasks";
import { type PerformanceData, type PersonScore, rangeText } from "@/lib/taskDesk";
import { Bars, Blank, DueText, PartsBar, PartsKey, Problem, RangePicker, ScoreBadge, pickRange } from "./deskUi";

/** How everybody did in a period, with Excel and PDF downloads for all or for one person. */
export default function PerformanceTab({ orgId, orgName, department, scope, version, now, onOpen, onAssign }: {
  orgId: string; orgName: string; department: number | null; /** "Digital" or "All departments" */ scope: string; version: number; now: number; onOpen: (id: number) => void; onAssign?: (userId: number) => void;
}) {
  const [range, setRange] = useState(() => pickRange("month"));
  const [person, setPerson] = useState<number | null>(null);
  const { data, loading, error, reload } = useEmployeePortal<PerformanceData>(orgId, "/task-management/desk/performance", { from: range.from, to: range.to, ...(department ? { department_id: department } : {}), v: version });
  const one = data?.people.find((p) => p.user_id === person);
  const t = data?.total;
  return (
    <div className="grid items-start gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
      <HomeCard icon={<FaChartColumn />} iconClassName="bg-[#eee1fd] text-[#6b2fd0]" title="Report" subtitle={`${scope}, tasks due ${rangeText(range)}`}>
        <RangePicker value={range} onChange={setRange} />
        {t ? (
          <div className={`mt-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <HistoryTiles items={[
              { k: "Tasks", v: t.total, icon: <FaLayerGroup />, bg: "bg-[#eee1fd]", fg: "text-[#6b2fd0]" },
              { k: "On time", v: t.on_time_rate === null ? "–" : `${t.on_time_rate}%`, icon: <FaClock />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
              { k: "Overdue", v: t.overdue, icon: <FaTriangleExclamation />, bg: "bg-[#fde2e6]", fg: "text-[#d3123f]" },
            ]} />
            {t.total ? <div className="mt-4 space-y-2.5"><PartsBar score={t} /><PartsKey score={t} /></div> : null}
          </div>
        ) : null}
        <Downloads data={loading ? null : data} org={orgName} scope={scope} />
        <details className="mt-3 rounded-xl bg-[#f8f5ff] px-3.5 py-2.5 text-[13px] leading-[19px] text-[#23265a]"><summary className="cursor-pointer font-semibold">How the score works</summary>
          <p className="mt-1.5">Up to 100 points: 50 for handing tasks in, 30 for doing so on time and 20 for work that was not sent back. Tasks that are not due yet do not count.</p></details>
      </HomeCard>

      <HomeCard icon={<FaCircleCheck />} iconClassName="bg-[#c9ecd0] text-[#0a7040]" title="Employees" subtitle="Best score first. Open a person to see their tasks.">
        {error ? <div className="mb-3"><Problem onRetry={reload}>{error}</Problem></div> : null}
        {!data ? error ? null : <Bars /> : data.people.length ? (
          <>
            <PartsKey />
            <ul className={`mt-3 space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`}>
              {data.people.map((p) => (
                <li key={p.user_id}>
                  <button type="button" onClick={() => setPerson(p.user_id)} aria-haspopup="dialog" className="flex w-full items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/70 p-3 text-left transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff] active:scale-[0.995]">
                    <UserAvatar name={p.user_name} image={p.user_image} className="h-11 w-11 rounded-full text-[18px]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3"><b className="truncate text-[14.5px] font-semibold leading-5">{p.user_name}</b><span className="shrink-0 text-[12.5px] tabular-nums text-[#4a4d78]">{count(p.total, "task")}</span></span>
                      <span className="my-1.5 block"><PartsBar score={p} /></span>
                      <span className="block truncate text-[12.5px] leading-4 text-[#4a4d78]">{summary(p)}</span>
                    </span>
                    <ScoreBadge score={p.score} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <Blank title="No tasks were due in this period">Choose other dates, or assign tasks with a deadline in this period.</Blank>}
      </HomeCard>

      {data && one ? (
        <Dialog title={one.user_name} subtitle={`${one.department_name ?? "No department"} · ${rangeText(data)}`} onClose={() => setPerson(null)}
          footer={onAssign ? <button type="button" onClick={() => { setPerson(null); onAssign(one.user_id); }} className={primaryBtn}><FaUserPlus aria-hidden /> Assign a task</button> : undefined}>
          <div className="flex items-center gap-4"><ScoreBadge score={one.score} large /><p className="text-[14px] leading-[21px] text-[#23265a]">{summary(one)}</p></div>
          <div className="mt-4 space-y-2.5"><PartsBar score={one} /><PartsKey score={one} /></div>
          <Downloads data={{ ...data, people: [one], total: one, tasks: data.tasks.filter((x) => x.employee_id === one.user_id) }} org={orgName} scope={one.user_name} />
          <ul className="mt-4 space-y-2">
            {data.tasks.filter((x) => x.employee_id === one.user_id).map((x) => (
              <li key={x.task_id}><button type="button" onClick={() => { setPerson(null); onOpen(x.task_id); }} className="w-full rounded-2xl border border-[#ebe2ee] bg-white/70 p-3 text-left transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff]">
                <span className="block truncate text-[14px] font-semibold leading-5">{x.task_title}</span><span className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"><StageChip stage={taskStage(x)} /><DueText task={x} now={now} /></span></button></li>
            ))}
          </ul>
        </Dialog>
      ) : null}
    </div>
  );
}

const summary = (p: PersonScore) => [
  p.on_time_rate === null ? "Nothing due yet" : `${p.on_time_rate}% on time`, p.late ? `${p.late} late` : "", p.overdue ? `${p.overdue} overdue` : "", p.sent_back ? `${p.sent_back} sent back` : "",
].filter(Boolean).join(" · ");

function Downloads({ data, org, scope }: { data: PerformanceData | null; org: string; scope: string }) {
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);
  const [failed, setFailed] = useState(false);
  const run = async (kind: "xlsx" | "pdf") => {
    if (!data) return;
    setBusy(kind);
    setFailed(false);
    try {
      const make = await import("@/lib/exportTaskReport");
      await (kind === "xlsx" ? make.downloadTaskExcel : make.downloadTaskPdf)(data, { org, scope });
    } catch (e) {
      console.error("task report:", e);
      setFailed(true);
    }
    setBusy(null);
  };
  const off = !data?.tasks.length || busy !== null;
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" disabled={off} onClick={() => run("xlsx")} className={plainBtn}><FaFileExcel className="text-[#0a8a4a]" aria-hidden /> {busy === "xlsx" ? "Preparing…" : "Excel"}</button>
        <button type="button" disabled={off} onClick={() => run("pdf")} className={plainBtn}><FaFilePdf className="text-[#d3123f]" aria-hidden /> {busy === "pdf" ? "Preparing…" : "PDF"}</button>
      </div>
      {failed ? <div className="mt-2"><Problem>The file could not be made. Please try again.</Problem></div> : null}
    </div>
  );
}
