"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  FaArrowLeft, FaCalendarDays, FaCircleCheck, FaClock, FaCommentDots, FaFlagCheckered, FaMagnifyingGlass, FaPlay, FaRotateLeft, FaUsers,
} from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryTiles } from "@/components/portal-dashboard/employee-portal/historyUi";
import { PersonRow, PriorityFlag, StageChip, TrackSteps, ghostBtn, headIcon } from "@/components/portal-dashboard/tasks/taskUi";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import { type MyTask, dueLabel, localDate, taskStage } from "@/lib/myTasks";
import { jwtUserId } from "@/services/chatApplication";
import PortalPageLoader from "@/components/portal-dashboard/ui/PortalPageLoader";
import PortalResponseModal, {
  type PortalResponseVariant,
} from "@/components/portal-dashboard/ui/PortalResponseModal";
import {
  resolveStaticExportId,
  STATIC_EXPORT_PLACEHOLDER_ID,
} from "@/lib/static-export";
import {
  clearMyTaskDetailCache,
  clearMyTasksCaches,
  readMyTaskDetailCache,
  shouldRefreshMyTaskDetailCache,
  writeMyTaskDetailCache,
} from "@/lib/employeeManagementCache";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type TaskDetail = MyTask;

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

const DATE_TIME: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" };

function MyTaskDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const openProfile = useColleagueProfile();
  const orgId = String(params?.org_id ?? "");
  const taskId = resolveStaticExportId(
    searchParams,
    "task_id",
    String(params?.task_id ?? ""),
  );

  const cachedTask =
    orgId && taskId ? readMyTaskDetailCache<TaskDetail>(orgId, taskId) : null;

  const [task, setTask] = useState<TaskDetail | null>(() => cachedTask);
  const [loading, setLoading] = useState(() => !cachedTask);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalVariant, setModalVariant] = useState<PortalResponseVariant>("info");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalOnClose, setModalOnClose] = useState<(() => void) | undefined>();

  const showModal = useCallback(
    (
      variant: PortalResponseVariant,
      title: string,
      message: string,
      onClose?: () => void,
    ) => {
      setModalVariant(variant);
      setModalTitle(title);
      setModalMessage(message);
      setModalOnClose(() => onClose);
      setModalOpen(true);
    },
    [],
  );

  const patchTaskCache = useCallback(
    (next: TaskDetail) => {
      if (!orgId || !taskId) return;
      writeMyTaskDetailCache(orgId, taskId, next);
      clearMyTasksCaches(orgId);
    },
    [orgId, taskId],
  );

  const updateTaskStatus = useCallback(
    async (nextStatus: string, silent = false) => {
      setUpdatingStatus(true);
      try {
        const res = await fetch(
          `${API_URL}/api/task-management/update-task-status?org_id=${encodeURIComponent(orgId)}`,
          {
            method: "PATCH",
            headers: authHeaders(),
            body: JSON.stringify({
              task_id: Number(taskId),
              task_status: nextStatus,
            }),
          },
        );
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.message || "Failed to update status");
        }
        if (!silent && result.message) {
          showModal(
            result.data?.unchanged ? "info" : "success",
            result.data?.unchanged ? "No change" : "Status updated",
            result.message,
          );
        }
        return result.data as { task_status?: string; unchanged?: boolean };
      } catch (err) {
        if (!silent) {
          showModal(
            "error",
            "Update failed",
            err instanceof Error ? err.message : "Could not update status",
          );
        }
        return null;
      } finally {
        setUpdatingStatus(false);
      }
    },
    [orgId, taskId, showModal],
  );

  const loadTask = useCallback(
    async (force = false) => {
      const userId =
        localStorage.getItem("user_id") ?? String(jwtUserId(localStorage.getItem("token")) ?? "");
      if (!orgId || !taskId || !userId) {
        setLoading(false);
        return null;
      }

      const cached = readMyTaskDetailCache<TaskDetail>(orgId, taskId);
      if (cached && !force) {
        setTask(cached);
        setLoading(false);
        if (!shouldRefreshMyTaskDetailCache(orgId, taskId)) {
          return cached;
        }
      } else {
        if (force) {
          clearMyTaskDetailCache(orgId, taskId);
        }
        if (!cached) setLoading(true);
      }

      try {
        const qs = new URLSearchParams({
          org_id: orgId,
          employee_id: userId,
        });
        const res = await fetch(
          `${API_URL}/api/task-management/get-my-task-information/${taskId}?${qs}`,
          { method: "GET", headers: authHeaders() },
        );
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.message || "Failed to load task");
        }
        const data = result.data as TaskDetail;
        setTask(data);
        writeMyTaskDetailCache(orgId, taskId, data);
        return data;
      } catch (err) {
        if (!cached || force) {
          setTask(null);
        }
        showModal(
          "error",
          "Could not load task",
          err instanceof Error ? err.message : "Unknown error",
          () => router.push(`/user-dashboard/${orgId}/tasks-management`),
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [orgId, taskId, showModal, router],
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const data = await loadTask();
      if (cancelled || !data || data.task_status !== "pending") return;

      const ack = await updateTaskStatus("received", true);
      if (cancelled || !ack || ack.unchanged) return;

      if (ack.task_status) {
        setTask((prev) => {
          if (!prev) return prev;
          const next = { ...prev, task_status: ack.task_status! };
          patchTaskCache(next);
          return next;
        });
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [loadTask, updateTaskStatus, patchTaskCache]);

  const awaitingManagerReview =
    task?.task_status === "completed" && task?.complete_status === "pending";

  const hasManagerResponse =
    task &&
    (task.complete_status === "approved" ||
      task.complete_status === "rejected" ||
      Boolean(task.manager_remarks?.trim()));

  const canUpdateStatus =
    task &&
    task.task_status !== "completed" &&
    (task.complete_status === "pending" || task.complete_status === "rejected");

  const handleStatusClick = async (status: "in-progress" | "completed") => {
    const result = await updateTaskStatus(status);
    if (result?.task_status) {
      setTask((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          task_status: result.task_status!,
          employee_completed_at:
            result.task_status === "completed"
              ? new Date().toISOString()
              : prev.employee_completed_at,
        };
        patchTaskCache(next);
        return next;
      });
    }
  };

  if (!taskId || taskId === STATIC_EXPORT_PLACEHOLDER_ID) {
    return (
      <div className="p-6 text-center text-sm text-[#4a4d78]">
        Task not specified. Open this task from your task list.
      </div>
    );
  }

  if (loading) {
    return <PortalPageLoader message="Loading task…" />;
  }

  if (!task) {
    return (
      <div className="p-6 text-center text-sm text-[#4a4d78]">
        Task not found or you do not have access.
      </div>
    );
  }

  const stage = taskStage(task);
  const due = dueLabel(task, new Date().getTime());
  const people = [
    { id: task.assigned_by_id, name: task.assigned_by_name, image: task.assigned_by_profile_image, note: task.assigned_by_id === task.reporting_manager_id ? "Assigned by · Reviews this task" : "Assigned by" },
    { id: task.reporting_manager_id, name: task.reporting_manager_name, image: task.reporting_manager_profile_image, note: "Reporting manager" },
  ].filter((p, i, all) => p.id && all.findIndex((x) => x.id === p.id) === i);

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <button type="button" onClick={() => router.push(`/user-dashboard/${orgId}/tasks-management`)} className={ghostBtn}>
        <FaArrowLeft className="text-[12px]" aria-hidden /> All tasks
      </button>

      <div className="grid items-start gap-x-[14px] gap-y-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-[18px] border border-[#eadfd9] bg-[#fbf0e6] p-4 shadow-[0_8px_18px_rgba(88,70,140,0.14),inset_0_1px_0_#fff] sm:p-6">
            <div className="flex items-start gap-3.5">
              <img src="/portal/employee/art-clipboard.svg" alt="" className="h-[50px] w-auto shrink-0 sm:h-[72px]" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><span className="text-[13px] font-semibold text-[#4a4d78]">Task #{task.task_id}</span><StageChip stage={stage} /><PriorityFlag priority={task.task_priority} /></div>
                <h2 className="mt-1.5 text-[20px] font-bold leading-7 tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[25px] sm:leading-8">{task.task_title}</h2>
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-[#e4d8dc] bg-white/55 px-1 py-3.5 sm:px-4"><TrackSteps stage={stage} /></div>
          </section>

          <HomeCard icon={<FaCommentDots />} iconClassName={`${headIcon} bg-[#eee1fd] text-[#6b2fd0]`} title="What to do" subtitle="Task description">
            <p className="whitespace-pre-wrap text-[14.5px] leading-6 text-[#23265a] [overflow-wrap:anywhere]">{task.task_description?.trim() || "No description added."}</p>
          </HomeCard>

          {awaitingManagerReview ? (
            <p className="flex items-start gap-3 rounded-[18px] border border-[#f3dc9c] bg-[#fff8e0] px-4 py-3.5 text-[13.5px] leading-5 text-[#6b4500]">
              <FaMagnifyingGlass className="mt-0.5 shrink-0" aria-hidden /><span><b className="block text-[14.5px]">Waiting for review</b>You marked this task complete. Your manager or the person who assigned it will approve it or send it back.</span>
            </p>
          ) : null}

          {hasManagerResponse ? (
            <HomeCard icon={task.complete_status === "rejected" ? <FaRotateLeft /> : <FaCircleCheck />} iconClassName={`${headIcon} ${task.complete_status === "rejected" ? "bg-[#fdd9de] text-[#d3123f]" : "bg-[#dcf1de] text-[#0a9f55]"}`}
              title="Manager response" subtitle={task.complete_status === "rejected" ? "Sent back to you" : task.complete_status === "approved" ? "Approved" : "Remarks"}>
              <p className="whitespace-pre-wrap text-[14px] leading-6 text-[#23265a] [overflow-wrap:anywhere]">{task.manager_remarks?.trim() || "No remarks were added."}</p>
              {task.complete_status === "rejected" && canUpdateStatus ? <p className="mt-2 text-[13.5px] font-semibold text-[#b80f36]">Update the work and mark it complete again when ready.</p> : null}
            </HomeCard>
          ) : null}

          {canUpdateStatus ? (
            <section className="hrms-card z-10 p-3 max-lg:sticky max-lg:bottom-[calc(4.5rem+env(safe-area-inset-bottom)+6px)] sm:p-4" aria-label="Update progress">
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" disabled={updatingStatus || task.task_status === "in-progress"} onClick={() => handleStatusClick("in-progress")}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#deecfd] px-2 text-[14.5px] font-semibold text-[#0b57b0] transition hover:bg-[#cfe3fc] active:scale-[0.98] disabled:opacity-60">
                  <FaPlay className="text-[12px]" aria-hidden /> {task.task_status === "in-progress" ? "Working on it" : "Start work"}
                </button>
                <button type="button" disabled={updatingStatus} onClick={() => handleStatusClick("completed")}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-2 text-[14.5px] font-semibold text-white shadow-[0_4px_12px_rgba(90,52,203,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
                  <FaCircleCheck aria-hidden /> Mark complete
                </button>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-[18px] text-[#4a4d78] max-lg:hidden">Opening a new task marks it as received. After you mark it complete, it goes to your manager for review.</p>
            </section>
          ) : null}
        </div>

        <div className="grid min-w-0 gap-4 md:max-lg:grid-cols-2 md:max-lg:gap-x-[14px]">
          <HomeCard className="min-w-0 lg:max-[1399px]:px-3.5!" bodyClassName="flex flex-col gap-3" icon={<FaCalendarDays />} iconClassName={`${headIcon} bg-[#ffc9cd]`} title="Timeline" subtitle={due.text}>
            <HistoryTiles items={[
              { k: "Starts", v: localDate(task.task_start_date), icon: <FaPlay />, bg: "bg-[#deecfd]", fg: "text-[#0b70e0]" },
              { k: "Deadline", v: localDate(task.task_deadline), icon: <FaFlagCheckered />, bg: due.tone === "late" ? "bg-[#fde2e6]" : "bg-[#fee0c0]", fg: due.tone === "late" ? "text-[#d3123f]" : "text-[#c25700]" },
              { k: "Done", v: localDate(task.employee_completed_at), icon: <FaCircleCheck />, bg: "bg-[#dcf1de]", fg: "text-[#0a9f55]" },
            ]} />
            <dl className="space-y-1.5 text-[13px] leading-5">
              {[["Starts", task.task_start_date], ["Deadline", task.task_deadline], ["Submitted", task.employee_completed_at], ["Created", task.created_at], ["Updated", task.updated_at]].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2.5"><FaClock className="shrink-0 text-[12px] text-[#5a34cb]" aria-hidden /><dt className="text-[#4a4d78]">{k}</dt><dd className="ml-auto whitespace-nowrap text-right font-semibold">{localDate(v, DATE_TIME)}</dd></div>
              ))}
            </dl>
          </HomeCard>

          <HomeCard className="min-w-0 lg:max-[1399px]:px-3.5!" icon={<FaUsers />} iconClassName={`${headIcon} bg-[#eee1fd] text-[#6b2fd0]`} title="People" subtitle="Tap to see the profile or chat">
            <ul className="space-y-2">
              {people.map((p) => (
                <li key={p.id}><PersonRow name={p.name ?? "Unknown"} image={p.image} note={p.note} onClick={() => openProfile({ user_id: p.id, user_name: p.name, user_image: p.image })} /></li>
              ))}
            </ul>
          </HomeCard>
        </div>
      </div>

      <PortalResponseModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          modalOnClose?.();
          setModalOnClose(undefined);
        }}
        variant={modalVariant}
        title={modalTitle}
        message={modalMessage}
      />
    </div>
  );
}

export default function MyTaskDetailPage() {
  return (
    <Suspense
      fallback={
        <PortalPageLoader message="Loading task…" />
      }
    >
      <MyTaskDetailContent />
    </Suspense>
  );
}
