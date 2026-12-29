"use client";

import { useState, type FormEvent } from "react";
import { FaCheck, FaPen, FaRotateLeft, FaTrash } from "react-icons/fa6";
import { AREA, Choice, ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { type Choice as PersonChoice, Dialog, PeopleField, dangerBtn, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { PriorityFlag, StageChip, TrackSteps } from "@/components/portal-dashboard/tasks/taskUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeePortal } from "@/lib/employeePortal";
import { localDate, taskStage } from "@/lib/myTasks";
import { type DeskData, type DeskTask, type TaskEvent, type TaskInput, ymd } from "@/lib/taskDesk";
import { personNote } from "@/lib/teamMap";
import { Bars, DueText, EVENT, Problem } from "./deskUi";

/** Sends one change. Resolves to an error message, or null when it was saved. */
export type Send = (method: string, path: string, body: object | undefined, done: string) => Promise<string | null>;

const PRIORITIES = [{ id: "high", label: "High" }, { id: "medium", label: "Medium" }, { id: "low", label: "Low" }];
const FORM = "task-desk-form";
const clock = (v: string) => new Date(v).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const stamp = (v: string) => localDate(v, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Assigns a new task, or changes an existing one. */
export function TaskForm({ desk, task, person, department, send, onClose, onDone }: {
  desk: DeskData; task?: DeskTask; /** Chosen beforehand, e.g. on the map. */ person?: number; department: number | null; send: Send; onClose: () => void; onDone: () => void;
}) {
  const today = ymd(new Date());
  const [people, setPeople] = useState<number[]>(task ? [task.employee_id] : person ? [person] : []);
  const [v, setV] = useState({
    title: task?.task_title ?? "", description: task?.task_description ?? "", priority: task?.task_priority ?? "medium",
    start_date: task ? ymd(new Date(task.task_start_date)) : today, deadline: task ? ymd(new Date(task.task_deadline)) : "", deadline_time: task ? clock(task.task_deadline) : "18:00",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));
  const team = new Map(desk.teams.map((t) => [t.id, t.team_name]));
  const choices: PersonChoice[] = desk.people
    .filter((p) => !p.is_owner && (department === null || p.department_id === department || people.includes(p.user_id)))
    .map((p) => ({ person: p, note: [personNote(p), team.get(p.team_id ?? 0) ?? (desk.me.full ? p.department_name : null)].filter(Boolean).join(" · ") }));
  // work given by this person to somebody of another department keeps its owner unless changed
  if (task && !choices.some((c) => c.person.user_id === task.employee_id)) {
    choices.unshift({ person: { user_id: task.employee_id, user_name: task.employee_name, user_email: "", user_image: task.employee_image, is_owner: false, role_name: null, designation: null, department_name: task.department_name }, note: task.department_name ?? "" });
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!people.length) return setError("Choose who should do this task.");
    if (v.deadline < v.start_date) return setError("The deadline must be after the start date.");
    setBusy(true);
    setError(null);
    const names = people.length === 1 ? choices.find((c) => c.person.user_id === people[0])?.person.user_name : `${people.length} people`;
    // an untouched deadline is left out, so a task that is already late can still be corrected
    const sameDeadline = task && v.deadline === ymd(new Date(task.task_deadline)) && v.deadline_time === clock(task.task_deadline);
    const { deadline, deadline_time, ...rest } = v;
    const body: Partial<TaskInput> = sameDeadline ? rest : { ...rest, deadline, deadline_time };
    const problem = task
      ? await send("PATCH", `/tasks/${task.task_id}`, { ...body, employee_id: people[0] }, "Task saved")
      : await send("POST", "/tasks", { ...body, employee_ids: people }, `Task assigned to ${names}`);
    setBusy(false);
    if (problem) setError(problem); else onDone();
  };

  return (
    <Dialog title={task ? "Edit task" : "Assign a task"} subtitle={task ? `Task #${task.task_id}` : "Everyone you choose gets their own copy"} onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={plainBtn}>Cancel</button><button type="submit" form={FORM} disabled={busy} className={primaryBtn}>{busy ? "Saving…" : task ? "Save" : people.length > 1 ? `Assign to ${people.length} people` : "Assign task"}</button></>}>
      <form id={FORM} onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <label className="block"><span className={LABEL}>Task</span><input value={v.title} onChange={set("title")} required maxLength={255} data-autofocus placeholder="Prepare the monthly report" className={FIELD} /></label>
        <PeopleField label={task ? "Assigned to" : "Assign to"} choices={choices} value={people} onChange={setPeople} single={Boolean(task)} empty="No one chosen yet" />
        {task && people[0] !== task.employee_id ? <p className="-mt-2 text-[12px] text-hr-late-ink">The new person starts this task from the beginning.</p> : null}
        <label className="block"><span className={LABEL}>Details <span className="font-normal text-hr-muted">(optional)</span></span><textarea value={v.description} onChange={set("description")} maxLength={5000} rows={3} placeholder="What should be done, and what should the result look like?" className={AREA} /></label>
        <div><span className={LABEL}>Priority</span><Choice label="Priority" options={PRIORITIES} value={v.priority} onChange={(priority) => setV((now) => ({ ...now, priority }))} /></div>
        <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-[1fr_1fr_auto]">
          <label className="block max-[479px]:col-span-2"><span className={LABEL}>Start</span><input type="date" value={v.start_date} onChange={set("start_date")} required className={FIELD} /></label>
          <label className="block"><span className={LABEL}>Deadline</span><input type="date" value={v.deadline} min={task ? undefined : v.start_date > today ? v.start_date : today} onChange={set("deadline")} required className={FIELD} /></label>
          <label className="block"><span className={LABEL}>Time</span><input type="time" value={v.deadline_time} onChange={set("deadline_time")} required className={FIELD} /></label>
        </div>
      </form>
    </Dialog>
  );
}

/** One task: status, review, history, and the ways to change it. */
export function TaskSheet({ orgId, id, version, send, onClose, onEdit }: { orgId: string; id: number; version: number; send: Send; onClose: () => void; onEdit: (t: DeskTask) => void }) {
  const { data, error, reload } = useEmployeePortal<{ task: DeskTask; events: TaskEvent[] }>(orgId, `/task-management/desk/tasks/${id}`, { v: version });
  const [remarks, setRemarks] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const t = data?.task;
  const act = async (method: string, path: string, body: object | undefined, done: string) => {
    setBusy(true);
    setProblem(null);
    const failed = await send(method, path, body, done);
    setBusy(false);
    if (failed) setProblem(failed); else onClose();
  };
  const review = (decision: "approve" | "send_back") => {
    if (decision === "send_back" && !remarks.trim()) return setProblem("Write what should be changed before you send it back.");
    void act("POST", `/tasks/${id}/review`, { decision, remarks }, decision === "approve" ? "Task approved" : "Task sent back");
  };
  const footer = !t ? undefined : asking ? (
    <><button type="button" onClick={() => setAsking(false)} className={plainBtn}>Keep task</button><button type="button" disabled={busy} onClick={() => act("DELETE", `/tasks/${id}`, undefined, "Task deleted")} className={dangerBtn}>{busy ? "Deleting…" : "Delete for good"}</button></>
  ) : t.can_review ? (
    <><button type="button" disabled={busy} onClick={() => review("send_back")} className={plainBtn}><FaRotateLeft aria-hidden /> Send back</button><button type="button" disabled={busy} onClick={() => review("approve")} className={primaryBtn}><FaCheck aria-hidden /> Approve</button></>
  ) : t.can_edit || t.can_delete ? (
    <>{t.can_delete ? <button type="button" onClick={() => setAsking(true)} className={plainBtn}><FaTrash aria-hidden /> Delete</button> : null}{t.can_edit ? <button type="button" onClick={() => onEdit(t)} className={primaryBtn}><FaPen aria-hidden /> Edit</button> : null}</>
  ) : undefined;

  return (
    <Dialog title={t?.task_title ?? "Task"} subtitle={`Task #${id}`} onClose={onClose} footer={footer}>
      {!t ? error ? <Problem onRetry={reload}>{error}</Problem> : <Bars /> : (
        <div className="space-y-5">
          {problem ? <ErrorNote>{problem}</ErrorNote> : null}
          {asking ? <ErrorNote>Delete this task? {t.employee_name} will be told, and it cannot be undone. The history keeps a note.</ErrorNote> : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]"><StageChip stage={taskStage(t)} /><PriorityFlag priority={t.task_priority} /><DueText task={t} now={new Date().getTime()} /></div>
          <TrackSteps stage={taskStage(t)} />
          {t.can_review ? (
            <label className="block rounded-xl bg-hr-fill p-3.5"><span className={LABEL}>{t.employee_name} finished this task. Your note</span>
              <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={2000} rows={2} placeholder="Needed only when you send it back" className={AREA} /></label>
          ) : null}
          <p className="whitespace-pre-wrap text-[13px] leading-[22px] text-hr-ink [overflow-wrap:anywhere]">{t.task_description?.trim() || "No details were added."}</p>
          {t.manager_remarks ? <div className="rounded-xl bg-hr-late-soft p-3.5"><p className="text-[12px] font-semibold text-hr-late-ink">Manager’s note</p><p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-5 [overflow-wrap:anywhere]">{t.manager_remarks}</p></div> : null}
          <dl className="grid grid-cols-1 gap-x-5 gap-y-3 border-y border-hr-line py-4 text-[13px] min-[420px]:grid-cols-2">
            <div className="flex min-w-0 items-center gap-2.5"><UserAvatar name={t.employee_name} image={t.employee_image} className="h-8 w-8 rounded-full text-[13.5px]" /><div className="min-w-0"><dt className="text-[11.5px] leading-4 text-hr-muted">Assigned to</dt><dd className="truncate font-semibold">{t.employee_name}</dd></div></div>
            {[["Department", t.department_name ?? "None"], ["Assigned by", t.assigned_by_name], ["Reviewed by", t.reporting_manager_name], ["Start", localDate(t.task_start_date, { day: "numeric", month: "short", year: "numeric" })], ["Deadline", stamp(t.task_deadline)]].map(([k, x]) => (
              <div key={k} className="min-w-0"><dt className="text-[11.5px] leading-4 text-hr-muted">{k}</dt><dd className="truncate font-semibold">{x}</dd></div>
            ))}
          </dl>
          <section>
            <h3 className="text-[13.5px] font-semibold">What happened</h3>
            <ol className="mt-2.5 space-y-3">
              {data.events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11.5px] ${EVENT[e.event].cls}`} aria-hidden>{EVENT[e.event].icon}</span>
                  <div className="min-w-0 text-[12.5px] leading-[19px]"><p><b>{e.actor_name ?? "Someone"}</b> {EVENT[e.event].text}</p>{e.note ? <p className="text-hr-muted [overflow-wrap:anywhere]">{e.note}</p> : null}<p className="text-[11.5px] text-hr-muted">{stamp(e.created_at)}</p></div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Dialog>
  );
}
