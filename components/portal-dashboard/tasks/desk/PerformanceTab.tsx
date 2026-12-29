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
      <HomeCard icon={<FaChartColumn />} iconClassName="bg-hr-leave-soft text-hr-leave-ink" title="Report" subtitle={`${scope}, tasks due ${rangeText(range)}`}>
        <RangePicker value={range} onChange={setRange} />
        {t ? (
          <div className={`mt-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <HistoryTiles items={[
              { k: "Tasks", v: t.total, icon: <FaLayerGroup />, bg: "bg-hr-leave-soft", fg: "text-hr-leave-ink" },
              { k: "On time", v: t.on_time_rate === null ? "–" : `${t.on_time_rate}%`, icon: <FaClock />, bg: "bg-hr-success-soft", fg: "text-hr-success-ink" },
              { k: "Overdue", v: t.overdue, icon: <FaTriangleExclamation />, bg: "bg-hr-absent-soft", fg: "text-hr-absent-ink" },
            ]} />
            {t.total ? <div className="mt-4 space-y-2.5"><PartsBar score={t} /><PartsKey score={t} /></div> : null}
          </div>
        ) : null}
        <Downloads data={loading ? null : data} org={orgName} scope={scope} />
        <details className="mt-3 rounded-xl bg-hr-subtle px-3.5 py-2.5 text-[12px] leading-[19px] text-hr-ink"><summary className="cursor-pointer font-semibold">How the score works</summary>
          <p className="mt-1.5">Up to 100 points: 50 for handing tasks in, 30 for doing so on time and 20 for work that was not sent back. Tasks that are not due yet do not count.</p></details>
      </HomeCard>

      <HomeCard icon={<FaCircleCheck />} iconClassName="bg-hr-success-soft text-hr-success-ink" title="Employees" subtitle="Best score first. Open a person to see their tasks.">
        {error ? <div className="mb-3"><Problem onRetry={reload}>{error}</Problem></div> : null}
        {!data ? error ? null : <Bars /> : data.people.length ? (
          <>
            <PartsKey />
            <ul className={`mt-3 space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`}>
              {data.people.map((p) => (
                <li key={p.user_id}>
                  <button type="button" onClick={() => setPerson(p.user_id)} aria-haspopup="dialog" className="flex w-full items-center gap-3 rounded-xl border border-hr-line bg-white p-3 text-left transition hover:border-hr-primary/50 hover:bg-hr-subtle active:scale-[0.995]">
                    <UserAvatar name={p.user_name} image={p.user_image} className="h-10 w-10 rounded-full text-[16px]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3"><b className="truncate text-[13px] font-semibold leading-5">{p.user_name}</b><span className="shrink-0 text-[11.5px] tabular-nums text-hr-muted">{count(p.total, "task")}</span></span>
                      <span className="my-1.5 block"><PartsBar score={p} /></span>
                      <span className="block truncate text-[11.5px] leading-4 text-hr-muted">{summary(p)}</span>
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
          <div className="flex items-center gap-4"><ScoreBadge score={one.score} large /><p className="text-[13px] leading-[21px] text-hr-ink">{summary(one)}</p></div>
          <div className="mt-4 space-y-2.5"><PartsBar score={one} /><PartsKey score={one} /></div>
          <Downloads data={{ ...data, people: [one], total: one, tasks: data.tasks.filter((x) => x.employee_id === one.user_id) }} org={orgName} scope={one.user_name} />
          <ul className="mt-4 space-y-2">
            {data.tasks.filter((x) => x.employee_id === one.user_id).map((x) => (
              <li key={x.task_id}><button type="button" onClick={() => { setPerson(null); onOpen(x.task_id); }} className="w-full rounded-xl border border-hr-line bg-white p-3 text-left transition hover:border-hr-primary/50 hover:bg-hr-subtle">
                <span className="block truncate text-[13px] font-semibold leading-5">{x.task_title}</span><span className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]"><StageChip stage={taskStage(x)} /><DueText task={x} now={now} /></span></button></li>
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
        <button type="button" disabled={off} onClick={() => run("xlsx")} className={plainBtn}><FaFileExcel className="text-hr-success-ink" aria-hidden /> {busy === "xlsx" ? "Preparing…" : "Excel"}</button>
        <button type="button" disabled={off} onClick={() => run("pdf")} className={plainBtn}><FaFilePdf className="text-hr-absent-ink" aria-hidden /> {busy === "pdf" ? "Preparing…" : "PDF"}</button>
      </div>
      {failed ? <div className="mt-2"><Problem>The file could not be made. Please try again.</Problem></div> : null}
    </div>
  );
}
