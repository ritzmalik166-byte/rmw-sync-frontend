"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useCallback, useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardList,
  Layers,
  Loader2,
  Package,
  PencilLine,
  ShieldAlert,
  UserRoundCog,
  UserRoundPlus,
  Search,
  X,
} from "lucide-react";
import {
  getAllOrgUsers,
  getManagementEmployeesPage,
  type ManagementEmployeeRow,
} from "@/services/adminUser";
import {
  assignHandoverManager,
  correctionEmployeeExitProcess,
  employeeExitCancelled,
  employeeExitCompleted,
  employeeExitMoveInProgress,
  fetchEmployeeExitProcessById,
  handoverDateTimeSqlNow,
  returnAssetsCompleted,
  updateAssignedHandoverManager,
  type EmployeeExitAssetRow,
  type EmployeeExitHandoverQueryRow,
  type EmployeeExitProcessDetail,
} from "@/services/employeeExit";

function fmtLong(iso: string | null | undefined) {
  if (iso == null || iso === "") return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function fmtDateOnly(iso: string | null | undefined) {
  if (iso == null || iso === "") return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { dateStyle: "medium" });
}

function exitStatusPillClass(status: string) {
  const s = String(status).toLowerCase();
  if (s === "approved") {
    return "bg-hr-success-soft text-hr-success-ink ring-hr-success/25";
  }
  if (s === "rejected") {
    return "bg-hr-absent-soft text-hr-absent-ink ring-hr-absent/25";
  }
  if (s === "in_progress") {
    return "bg-hr-half-soft text-hr-primary ring-hr-line/80";
  }
  return "bg-hr-late-soft text-hr-late-ink ring-hr-late/25";
}

function truthyReturned(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v === 1;
  if (typeof v === "string") return /^(1|true|yes)$/i.test(v.trim());
  return false;
}

function toDateInputValue(iso: string | null | undefined): string {
  if (iso == null || iso === "") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isTerminationAction(actionType: string | null | undefined): boolean {
  return String(actionType ?? "").trim().toLowerCase() === "termination";
}

function normalizeExitApplicationStatus(status: string | null | undefined): string {
  return String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/-/g, "_");
}

function isPendingExitStatus(status: string | null | undefined): boolean {
  return normalizeExitApplicationStatus(status) === "pending";
}

function isInProgressExitStatus(status: string | null | undefined): boolean {
  return normalizeExitApplicationStatus(status) === "in_progress";
}

/** Show assign / change custody on assets while exit is still open for handover (not closed out). */
function exitAllowsAssetCustodyActions(status: string | null | undefined): boolean {
  const n = normalizeExitApplicationStatus(status);
  return (
    n === "pending" ||
    n === "in_progress" ||
    n === "approved"
  );
}

function numericId(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v));
  return Number.isFinite(n) ? n : null;
}

/** Effective custodian (`returned_to_id`) whether saved on asset or picked locally before handover completes. */
function effectiveHandoverToUserId(
  asset: EmployeeExitAssetRow,
  pendingByAssetId: Record<number, number>,
): number | null {
  const fromDb = numericId(asset.returned_to_id);
  if (fromDb != null) return fromDb;
  const pending = pendingByAssetId[asset.id];
  return pending != null ? Number(pending) : null;
}

function pendingReturnAssets(assets: EmployeeExitAssetRow[] | undefined): EmployeeExitAssetRow[] {
  return (assets ?? []).filter((a) => !truthyReturned(a.is_returned));
}

function normalizeHandoverQueryStatus(status: string | null | undefined): string {
  return String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function allHandoverQueriesCompleted(
  queries: EmployeeExitHandoverQueryRow[] | undefined,
): boolean {
  const list = queries ?? [];
  if (list.length === 0) return true;
  return list.every(
    (q) => normalizeHandoverQueryStatus(q.handover_status) === "handover_completed",
  );
}

function allAssetsReturnedInDb(assets: EmployeeExitAssetRow[] | undefined): boolean {
  return pendingReturnAssets(assets).length === 0;
}

/** Outstanding assets that have a completed handover query (required by return API). */
function assetsReadyForReturnConfirmation(
  assets: EmployeeExitAssetRow[] | undefined,
  queries: EmployeeExitHandoverQueryRow[] | undefined,
): EmployeeExitAssetRow[] {
  const pending = pendingReturnAssets(assets);
  const completedAssetIds = new Set(
    (queries ?? [])
      .filter(
        (q) =>
          q.asset_id != null &&
          normalizeHandoverQueryStatus(q.handover_status) === "handover_completed",
      )
      .map((q) => Number(q.asset_id)),
  );
  return pending.filter((a) => completedAssetIds.has(a.id));
}

function initialsFromName(name: string | null | undefined): string {
  const parts = String(name ?? "").split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]![0] ?? "?").toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase() || "?";
}

const WA_AVATAR_COLORS = [
  "bg-hr-fill text-hr-muted",
  "bg-hr-late-soft text-hr-late-ink",
  "bg-hr-late-soft text-hr-late-ink",
  "bg-hr-success text-hr-success-ink",
  "bg-hr-success text-hr-success-ink",
  "bg-hr-primary text-hr-primary",
  "bg-hr-leave text-hr-leave-ink",
  "bg-hr-primary text-hr-primary",
];

function avatarColorClass(name: string | null | undefined) {
  const n = String(name ?? "?");
  let hash = 0;
  for (let i = 0; i < n.length; i += 1) {
    hash = n.charCodeAt(i) + ((hash << 5) - hash);
  }
  return WA_AVATAR_COLORS[Math.abs(hash) % WA_AVATAR_COLORS.length];
}

function profileImageUrlFromRow(userImage: unknown): string | null {
  const image = String(userImage ?? "").trim();
  return image || null;
}

function dicebearAvatar(seed: string) {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
}

function resolveAvatarSrc(userImage: string | null | undefined, name: string | null | undefined) {
  const image = profileImageUrlFromRow(userImage);
  if (image) return image;
  return dicebearAvatar(String(name ?? "?"));
}

const mobileLabelCls =
  "text-[11px] font-semibold uppercase tracking-wide text-hr-muted";
const mobileCaptionCls = "text-[11px] leading-snug text-hr-muted";

function ProfilePhotoZoomModal({
  open,
  imageUrl,
  alt,
  onClose,
}: {
  open: boolean;
  imageUrl: string;
  alt: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10060] flex items-center justify-center bg-hr-nav/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-employee-photo-zoom-title"
    ><BackCloses onClose={onClose} />
      <button
        type="button"
        className="absolute inset-0"
        onClick={onClose}
        aria-label="Close profile photo"
      />
      <div className="relative z-[1] w-full max-w-sm">
        <button
          type="button"
          onClick={onClose}
          className="absolute -right-1 -top-1 z-[2] flex h-8 w-8 items-center justify-center rounded-full border border-hr-line bg-white text-hr-ink shadow-lg active:scale-95"
          aria-label="Close"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={alt}
          className="max-h-[min(78vh,560px)] w-full rounded-xl bg-white object-contain shadow-2xl ring-1 ring-hr-line"
        />
        <p
          id="exit-employee-photo-zoom-title"
          className="mt-2.5 text-center text-[12px] font-medium text-white"
        >
          {alt}
        </p>
      </div>
    </div>
  );
}

function UserAvatarButton({
  name,
  userImage,
  size = "md",
  onZoom,
}: {
  name: string | null | undefined;
  userImage?: string | null;
  size?: "sm" | "md" | "lg";
  onZoom: (url: string, alt: string) => void;
}) {
  const profileUrl = profileImageUrlFromRow(userImage);
  const displayName = String(name ?? "User");
  const box =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const textSize = size === "lg" ? "text-base" : size === "sm" ? "text-xs" : "text-sm";

  const img = (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={resolveAvatarSrc(userImage, name)}
      alt=""
      className="h-full w-full object-cover object-top"
      onError={(e) => {
        e.currentTarget.src = dicebearAvatar(displayName);
      }}
    />
  );

  if (profileUrl) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onZoom(profileUrl, displayName);
        }}
        className={`${box} shrink-0 overflow-hidden rounded-full ring-2 ring-hr-line transition active:opacity-90`}
        aria-label={`View ${displayName} profile photo`}
      >
        {img}
      </button>
    );
  }

  return (
    <span
      className={`flex ${box} shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-hr-line ${textSize} ${avatarColorClass(name)}`}
      aria-hidden
    >
      {initialsFromName(name)}
    </span>
  );
}

function searchFieldCls() {
  return "w-full rounded-lg border border-hr-line bg-white py-2 pl-9 pr-3 text-[12px] text-hr-ink outline-none transition placeholder:text-hr-muted focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/15 lg:rounded-xl lg:py-2.5 lg:pl-10 lg:pr-4 lg:text-sm";
}

function waFieldCls() {
  return "mt-2 w-full rounded-lg border border-hr-line bg-white px-3 py-2.5 text-[13px] text-hr-ink outline-none focus:border-hr-primary focus:ring-2 focus:ring-hr-primary/15 lg:rounded-xl lg:py-2 lg:text-sm";
}

function zohoPrimaryBtnCls() {
  return "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-hr-primary px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto lg:rounded-xl lg:bg-hr-primary lg:hover:bg-hr-primary-dark";
}

function zohoSecondaryBtnCls() {
  return "inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-hr-line bg-white px-4 py-2.5 text-[13px] font-medium text-hr-ink transition active:scale-[0.98] disabled:opacity-50 sm:w-auto lg:rounded-xl lg:border-hr-field lg:hover:bg-hr-subtle";
}

function zohoDangerBtnCls() {
  return "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-hr-absent px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 sm:w-auto lg:rounded-xl lg:bg-hr-absent lg:hover:bg-hr-absent";
}

function waPrimaryBtnCls() {
  return zohoPrimaryBtnCls();
}

function waSecondaryBtnCls() {
  return zohoSecondaryBtnCls();
}

function waDangerBtnCls() {
  return zohoDangerBtnCls();
}

function waExitStatusChip(status: string | null | undefined) {
  const s = normalizeExitApplicationStatus(status);
  if (s === "approved") return "bg-hr-success-soft text-hr-success-ink";
  if (s === "rejected") return "bg-hr-absent-soft text-hr-absent-ink";
  if (s === "in_progress") return "bg-hr-half-soft text-hr-primary";
  return "bg-hr-late-soft text-hr-late-ink";
}

function waModalShellClass() {
  return "fixed inset-0 z-[10050] flex items-end justify-center bg-hr-nav/50 p-0 sm:items-center sm:p-4";
}

function waModalPanelClass() {
  return "relative flex max-h-[min(92dvh,100%)] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-h-[min(90vh,720px)] sm:rounded-xl sm:border sm:border-hr-field";
}

function waModalHeaderClass() {
  return `flex shrink-0 items-center justify-between gap-2 border-b border-hr-line bg-white px-4 py-3 sm:px-5 sm:py-4`;
}

function waModalFooterClass() {
  return "flex shrink-0 flex-col-reverse gap-2 border-t border-hr-line bg-hr-subtle px-4 pt-3 sm:flex-row sm:justify-end sm:gap-2 sm:border-hr-line sm:bg-hr-subtle/90 sm:px-5";
}

export default function EmployeeExitDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-hr-muted">
          <Loader2 className="h-8 w-8 animate-spin text-hr-primary" />
          <p className="text-sm">Loading exit process…</p>
        </div>
      }
    >
      <EmployeeExitDetailPageContent />
    </Suspense>
  );
}

function EmployeeExitDetailPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orgId = String(params?.org_id ?? "");
  const teamId =
    searchParams.get("team_id") ||
    (String(params?.team_id ?? "") !== "0" ? String(params?.team_id ?? "") : "");
  const exitProcessId =
    searchParams.get("exit_process_id") ||
    (String(params?.exit_process_id ?? "") !== "0"
      ? String(params?.exit_process_id ?? "")
      : "");
  const tabFromUrl = searchParams.get("tab");

  const [data, setData] = useState<EmployeeExitProcessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [corrReason, setCorrReason] = useState("");
  const [corrExitDate, setCorrExitDate] = useState("");
  const [corrLastDay, setCorrLastDay] = useState("");
  const [corrResponseMsg, setCorrResponseMsg] = useState("");
  const [corrBusy, setCorrBusy] = useState(false);
  const [corrModalError, setCorrModalError] = useState<string | null>(null);
  const [correctionSavedMsg, setCorrectionSavedMsg] = useState<string | null>(null);
  const [forwardBusy, setForwardBusy] = useState(false);
  const [forwardError, setForwardError] = useState<string | null>(null);

  /** Custodian picks per asset (pending or in-progress) applied on Move forward / kept for display. */
  const [pendingAssetHandover, setPendingAssetHandover] = useState<Record<number, number>>({});

  const [employeeLookup, setEmployeeLookup] = useState<Record<number, string>>({});

  const [assignPickerOpen, setAssignPickerOpen] = useState(false);
  const [assignForAssetId, setAssignForAssetId] = useState<number | null>(null);
  const [assignEmployees, setAssignEmployees] = useState<ManagementEmployeeRow[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignFetchError, setAssignFetchError] = useState<string | null>(null);
  const [assignSearch, setAssignSearch] = useState("");
  const [assignHandoverSaving, setAssignHandoverSaving] = useState(false);
  const [assignPersistError, setAssignPersistError] = useState<string | null>(null);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectMessage, setRejectMessage] = useState("");
  const [rejectBusy, setRejectBusy] = useState(false);
  const [rejectModalError, setRejectModalError] = useState<string | null>(null);

  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approveMessage, setApproveMessage] = useState(
    "Exit approved. Asset handovers are complete.",
  );
  const [approveBusy, setApproveBusy] = useState(false);
  const [approveModalError, setApproveModalError] = useState<string | null>(null);

  const [returnAssetSelection, setReturnAssetSelection] = useState<Record<number, boolean>>(
    {},
  );
  const [returnAssetsBusy, setReturnAssetsBusy] = useState(false);
  const [returnAssetsError, setReturnAssetsError] = useState<string | null>(null);

  const [mobileMainTab, setMobileMainTab] = useState<
    "overview" | "assets" | "tasks" | "actions"
  >("overview");
  const [photoZoom, setPhotoZoom] = useState<{
    imageUrl: string;
    alt: string;
  } | null>(null);
  const [orgUserImageById, setOrgUserImageById] = useState<Record<number, string>>({});

  const teamHref = `/dashboard/${orgId}/organization-employees/teams/0?team_id=${encodeURIComponent(teamId)}`;

  const reloadDetail = useCallback(async () => {
    if (!orgId || !exitProcessId) return;
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const res = await fetchEmployeeExitProcessById(token, orgId, exitProcessId);
      setData(res.data ?? null);
    } catch {
      /* Keep current data if refresh fails */
    }
  }, [orgId, exitProcessId]);

  const load = useCallback(async () => {
    if (!orgId || !exitProcessId) return;
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Sign in required.");
        setData(null);
        return;
      }
      const res = await fetchEmployeeExitProcessById(token, orgId, exitProcessId);
      setData(res.data ?? null);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : "Could not load exit process.");
    } finally {
      setLoading(false);
    }
  }, [orgId, exitProcessId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    (async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const rows = await getAllOrgUsers(token);
        const map: Record<number, string> = {};
        for (const row of rows) {
          const id = numericId(row.id);
          const img = profileImageUrlFromRow(
            (row as { user_image?: unknown }).user_image,
          );
          if (id != null && img) map[id] = img;
        }
        if (!cancelled) setOrgUserImageById(map);
      } catch {
        /* optional enrichment */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, data?.employee_id]);

  useEffect(() => {
    if (
      tabFromUrl === "overview" ||
      tabFromUrl === "assets" ||
      tabFromUrl === "tasks" ||
      tabFromUrl === "actions"
    ) {
      setMobileMainTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const teamMismatch =
    data != null &&
    data.team_id != null &&
    String(data.team_id) !== String(teamId);

  const activePendingHandover =
    data != null && exitAllowsAssetCustodyActions(data.application_status)
      ? pendingAssetHandover
      : {};

  function openCorrectionModal() {
    if (!data) return;
    setCorrReason(data.action_reason ?? "");
    setCorrExitDate(toDateInputValue(data.exit_date));
    setCorrLastDay(toDateInputValue(data.last_working_day));
    setCorrResponseMsg(data.response_message ?? "");
    setCorrModalError(null);
    setCorrectionOpen(true);
  }

  async function handleCorrectionSubmit() {
    setCorrModalError(null);
    if (!corrReason.trim()) {
      setCorrModalError("Termination reason is required.");
      return;
    }
    if (corrExitDate && corrLastDay && new Date(corrExitDate) < new Date(corrLastDay)) {
      setCorrModalError("Exit date must be on or after the last working day.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setCorrModalError("Sign in required.");
      return;
    }
    setCorrBusy(true);
    try {
      await correctionEmployeeExitProcess(token, orgId, exitProcessId, {
        action_reason: corrReason.trim(),
        exit_date: corrExitDate.trim() || null,
        last_working_day: corrLastDay.trim() || null,
        response_message: corrResponseMsg.trim() || null,
      });
      setCorrectionOpen(false);
      setCorrectionSavedMsg("Corrections saved.");
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setCorrModalError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setCorrBusy(false);
    }
  }

  async function openEmployeePickerForAsset(assetId: number) {
    setAssignForAssetId(assetId);
    setAssignPickerOpen(true);
    setAssignSearch("");
    setAssignFetchError(null);
    setAssignPersistError(null);
    const token = localStorage.getItem("token");
    if (!token) {
      setAssignFetchError("Sign in required.");
      return;
    }
    setAssignLoading(true);
    try {
      const res = await getManagementEmployeesPage(token, orgId, 1, 500);
      const exitingId = data?.employee_id != null ? String(data.employee_id) : null;
      const rows = exitingId
        ? res.data.filter((row) => String(row.user_id) !== exitingId)
        : res.data;
      setAssignEmployees(rows);

      setEmployeeLookup((prev) => {
        const next = { ...prev };
        for (const r of res.data) {
          const uid = numericId(r.user_id);
          if (uid != null && r.user_name) next[uid] = r.user_name;
        }
        return next;
      });
    } catch (e) {
      setAssignFetchError(e instanceof Error ? e.message : "Could not load employees.");
    } finally {
      setAssignLoading(false);
    }
  }

  async function assignCustodian(userId: number) {
    if (assignForAssetId == null || !data) return;
    const assetId = assignForAssetId;
    const asset = data.employee_assets?.find((a) => a.id === assetId);
    if (!asset) {
      setAssignPersistError("Asset not found.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssignPersistError("Sign in required.");
      return;
    }

    const hasPersistedAssignee = numericId(asset.returned_to_id) != null;
    const sharedBody = {
      org_id: orgId,
      employee_id: data.employee_id,
      manager_id: userId,
      asset_id: assetId,
      team_id: data.team_id ?? null,
    };

    setAssignPersistError(null);
    setAssignHandoverSaving(true);
    try {
      if (hasPersistedAssignee) {
        await updateAssignedHandoverManager(token, orgId, exitProcessId, {
          ...sharedBody,
          handover_date: handoverDateTimeSqlNow(),
        });
        setCorrectionSavedMsg("Handover manager updated.");
      } else {
        await assignHandoverManager(token, orgId, exitProcessId, {
          ...sharedBody,
          handover_date: handoverDateTimeSqlNow(),
        });
        setCorrectionSavedMsg("Handover manager assigned.");
      }

      setPendingAssetHandover((prev) => {
        const next = { ...prev };
        delete next[assetId];
        return next;
      });
      setEmployeeLookup((prev) => {
        const row = assignEmployees.find((r) => numericId(r.user_id) === userId);
        if (!row?.user_name) return prev;
        return { ...prev, [userId]: row.user_name };
      });
      setAssignPickerOpen(false);
      setAssignForAssetId(null);
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setAssignPersistError(
        e instanceof Error ? e.message : "Could not save asset handover.",
      );
    } finally {
      setAssignHandoverSaving(false);
    }
  }

  function assigneeDisplayName(asset: EmployeeExitAssetRow): string | null {
    const uid = effectiveHandoverToUserId(asset, activePendingHandover);
    if (uid == null) return null;
    const matchesDbReturned =
      numericId(asset.returned_to_id) === uid && asset.returned_to_name?.trim();
    if (matchesDbReturned) return asset.returned_to_name!;
    return employeeLookup[uid] ?? null;
  }

  async function handleMoveForward() {
    setForwardError(null);
    if (!data) return;
    const token = localStorage.getItem("token");
    if (!token) {
      setForwardError("Sign in required.");
      return;
    }
    const pendingAssets = pendingReturnAssets(data.employee_assets);
    const allHaveCustodian = pendingAssets.every(
      (a) => effectiveHandoverToUserId(a, activePendingHandover) != null,
    );
    if (!allHaveCustodian) {
      setForwardError("Assign every outstanding asset before moving forward.");
      return;
    }

    const assets_handover_data = pendingAssets.map((a) => ({
      asset_id: a.id,
      handover_to: effectiveHandoverToUserId(a, activePendingHandover)!,
    }));

    setForwardBusy(true);
    try {
      await employeeExitMoveInProgress(token, orgId, exitProcessId, {
        application_status: "in_progress",
        assets_handover_data,
      });
      setPendingAssetHandover({});
      setCorrectionSavedMsg("Exit moved to in progress.");
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setForwardError(e instanceof Error ? e.message : "Could not update status.");
    } finally {
      setForwardBusy(false);
    }
  }

  async function handleRejectSubmit() {
    setRejectModalError(null);
    if (!data) return;
    if (!rejectMessage.trim()) {
      setRejectModalError("A rejection message is required.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setRejectModalError("Sign in required.");
      return;
    }
    setRejectBusy(true);
    try {
      await employeeExitCancelled(token, orgId, exitProcessId, {
        application_status: "rejected",
        employee_id: data.employee_id,
        response_message: rejectMessage.trim(),
      });
      setRejectModalOpen(false);
      setRejectMessage("");
      setCorrectionSavedMsg("Exit application rejected.");
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setRejectModalError(e instanceof Error ? e.message : "Rejection failed.");
    } finally {
      setRejectBusy(false);
    }
  }

  const handoversComplete = data ? allHandoverQueriesCompleted(data.handover_queries) : false;
  const showReturnCheckpoints =
    data != null &&
    isInProgressExitStatus(data.application_status) &&
    handoversComplete;
  const assetsAwaitingReturn =
    data && showReturnCheckpoints
      ? assetsReadyForReturnConfirmation(
          data.employee_assets,
          data.handover_queries,
        )
      : data
        ? pendingReturnAssets(data.employee_assets)
        : [];
  const allAssetsReturned = data ? allAssetsReturnedInDb(data.employee_assets) : true;
  const canApproveExit =
    data != null &&
    isInProgressExitStatus(data.application_status) &&
    handoversComplete &&
    allAssetsReturned;
  const approveDisabled = approveBusy || !canApproveExit;
  const approveBlockReason = !handoversComplete
    ? "Complete all handover tasks before approving."
    : !allAssetsReturned
      ? "Confirm return for every outstanding asset before approving."
      : null;

  const selectedReturnCount = assetsAwaitingReturn.filter(
    (a) => returnAssetSelection[a.id],
  ).length;
  const allReturnAssetsSelected =
    assetsAwaitingReturn.length > 0 &&
    selectedReturnCount === assetsAwaitingReturn.length;

  function toggleReturnAssetSelection(assetId: number) {
    setReturnAssetSelection((prev) => ({
      ...prev,
      [assetId]: !prev[assetId],
    }));
  }

  function selectAllReturnAssets() {
    const next: Record<number, boolean> = {};
    for (const a of assetsAwaitingReturn) {
      next[a.id] = true;
    }
    setReturnAssetSelection(next);
  }

  async function handleConfirmAssetReturns() {
    setReturnAssetsError(null);
    if (!data) return;
    const pending = assetsAwaitingReturn;
    if (pending.length === 0) return;

    const selectedIds = pending
      .filter((a) => returnAssetSelection[a.id])
      .map((a) => a.id);

    if (selectedIds.length !== pending.length) {
      setReturnAssetsError(
        `Select all ${pending.length} outstanding asset(s) to confirm they were returned.`,
      );
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setReturnAssetsError("Sign in required.");
      return;
    }

    setReturnAssetsBusy(true);
    try {
      await returnAssetsCompleted(token, orgId, {
        employee_id: data.employee_id,
        assets_ids: selectedIds,
      });
      setReturnAssetSelection({});
      setCorrectionSavedMsg("Employee assets marked as returned.");
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setReturnAssetsError(
        e instanceof Error ? e.message : "Could not confirm asset returns.",
      );
    } finally {
      setReturnAssetsBusy(false);
    }
  }

  async function handleApproveSubmit() {
    setApproveModalError(null);
    if (!data) return;
    if (!handoversComplete) {
      setApproveModalError("Complete all handover tasks before approving.");
      return;
    }
    if (!allAssetsReturned) {
      setApproveModalError(
        "Confirm return for every outstanding asset before approving.",
      );
      return;
    }
    if (!approveMessage.trim()) {
      setApproveModalError("A completion message is required.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setApproveModalError("Sign in required.");
      return;
    }
    setApproveBusy(true);
    try {
      await employeeExitCompleted(token, orgId, exitProcessId, {
        application_status: "approved",
        employee_id: data.employee_id,
        response_message: approveMessage.trim(),
      });
      setApproveModalOpen(false);
      setApproveMessage("Exit approved. Asset handovers are complete.");
      setCorrectionSavedMsg("Exit process completed.");
      void reloadDetail();
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
    } catch (e) {
      setApproveModalError(e instanceof Error ? e.message : "Approval failed.");
    } finally {
      setApproveBusy(false);
    }
  }

  function openRejectModal() {
    setRejectMessage("");
    setRejectModalError(null);
    setRejectModalOpen(true);
  }

  function openApproveModal() {
    setApproveModalError(null);
    if (!canApproveExit) {
      setCorrectionSavedMsg(approveBlockReason ?? "Cannot approve yet.");
      setTimeout(() => setCorrectionSavedMsg(null), 6000);
      return;
    }
    if (!approveMessage.trim()) {
      setApproveMessage("Exit approved. Asset handovers are complete.");
    }
    setApproveModalOpen(true);
  }

  const moveForwardDisabled =
    forwardBusy ||
    !data ||
    !isPendingExitStatus(data.application_status) ||
    !pendingReturnAssets(data.employee_assets).every(
      (a) => effectiveHandoverToUserId(a, activePendingHandover) != null,
    );

  const assignModalFilteredEmployees = assignEmployees.filter((row) => {
    const q = assignSearch.trim().toLowerCase();
    if (!q) return true;
    const name = String(row.user_name ?? "").toLowerCase();
    const email = String(row.user_email ?? "").toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  const assignPickerAsset =
    assignForAssetId != null && data
      ? data.employee_assets?.find((a) => a.id === assignForAssetId)
      : null;
  const assignPickerIsChange =
    assignPickerAsset != null && numericId(assignPickerAsset.returned_to_id) != null;

  const openPhotoZoom = (imageUrl: string, alt: string) => {
    setPhotoZoom({ imageUrl, alt });
  };

  const employeeProfileImage =
    data?.employee_id != null
      ? orgUserImageById[Number(data.employee_id)] ?? null
      : null;

  return (
    <div className="pb-2">
      {/* Mobile: Zoho-style header */}
      <div className="hrms-card overflow-hidden lg:hidden">
        <div className="px-3 pb-1 pt-3 text-hr-ink">
          <div className="flex items-center gap-2">
            <Link
              href={teamHref}
              className="flex max-md:hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-hr-fill text-hr-text active:bg-hr-line"
              aria-label="Back to team"
            >
              <ArrowLeft className="h-[18px] w-[18px]" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-hr-muted">
                Exit process
              </p>
              <h1 className="truncate text-[14px] font-semibold leading-tight">
                {!data && loading
                  ? "Loading…"
                  : data?.employee_name ?? `Exit #${exitProcessId}`}
              </h1>
              <p className="truncate text-[11.5px] text-hr-muted">
                {data?.employee_email ?? "Exit process detail"}
                {employeeProfileImage ? " · tap photo to enlarge" : ""}
              </p>
            </div>
            {data ? (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${waExitStatusChip(data.application_status)}`}
              >
                {String(data.application_status).replace(/_/g, " ")}
              </span>
            ) : null}
          </div>
        </div>
        <div className="bg-white px-3 pb-2.5 pt-2">
          <div className="flex rounded-lg bg-hr-subtle p-0.5">
            {(
              [
                { id: "overview" as const, label: "Overview" },
                {
                  id: "assets" as const,
                  label: "Assets",
                  badge: data?.employee_assets?.length ?? 0,
                },
                {
                  id: "tasks" as const,
                  label: "Tasks",
                  badge: data?.handover_queries?.length ?? 0,
                },
                { id: "actions" as const, label: "Actions" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileMainTab(tab.id)}
                className={`relative flex flex-1 items-center justify-center gap-1 rounded-md py-2 text-[11px] font-semibold transition ${
                  mobileMainTab === tab.id
                    ? "bg-white text-hr-primary shadow-sm ring-1 ring-hr-line"
                    : "text-hr-muted"
                }`}
              >
                {tab.label}
                {"badge" in tab && tab.badge > 0 ? (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-hr-primary/15 px-1 text-[11px] font-semibold text-hr-primary">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden lg:block">
      <div className="hrms-card px-5 py-4">

        <div className="">
          <Link
            href={teamHref}
            className="inline-flex items-center gap-2 rounded-lg text-[13px] font-semibold text-hr-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to team
          </Link>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft text-hr-primary">
                <ShieldAlert className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <p className="text-[11px] font-medium text-hr-muted">
                  Exit detail
                </p>
                <h1 className="mt-0.5 text-[18px] font-semibold leading-8 text-hr-ink">
                  {!data && loading
                    ? "Loading…"
                    : data?.employee_name ?? `Exit #${exitProcessId}`}
                </h1>
                {data ? (
                  <p className="mt-2 text-sm text-hr-muted">{data.employee_email}</p>
                ) : null}
              </div>
            </div>
            {data ? (
              <div className="flex flex-shrink-0 flex-col items-stretch gap-2 sm:items-end">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                  {isPendingExitStatus(data.application_status) ? (
                    <>
                      <button
                        type="button"
                        disabled={moveForwardDisabled}
                        title={
                          moveForwardDisabled && !forwardBusy
                            ? "Assign custody for every outstanding asset before moving forward."
                            : undefined
                        }
                        onClick={() => void handleMoveForward()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-hr-primary px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition hover:bg-hr-primary-dark disabled:opacity-50"
                      >
                        {forwardBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            Moving…
                          </>
                        ) : (
                          <>
                            <ArrowRight className="h-4 w-4" aria-hidden />
                            Move forward
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={rejectBusy}
                        onClick={openRejectModal}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-4 py-2 text-xs font-semibold text-hr-absent-ink shadow-sm transition hover:bg-hr-absent/25 disabled:opacity-50"
                      >
                        <Ban className="h-4 w-4" aria-hidden />
                        Reject application
                      </button>
                    </>
                  ) : null}
                  {isInProgressExitStatus(data.application_status) ? (
                    <button
                      type="button"
                      disabled={approveDisabled}
                      title={approveBlockReason ?? undefined}
                      onClick={openApproveModal}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-2 text-xs font-semibold text-hr-success-ink shadow-sm transition hover:bg-hr-success/30 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                      Approve application
                    </button>
                  ) : null}
                  {isTerminationAction(data.action_type) ? (
                    <button
                      type="button"
                      onClick={openCorrectionModal}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-hr-field bg-white px-4 py-2 text-xs font-semibold text-hr-ink transition hover:bg-hr-fill"
                    >
                      <PencilLine className="h-4 w-4" aria-hidden />
                      Edit correction
                    </button>
                  ) : null}
                </div>
                {forwardError ? (
                  <p className="max-w-sm text-right text-xs text-hr-absent-ink">{forwardError}</p>
                ) : null}
                <span
                  className={`inline-flex self-end rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ${exitStatusPillClass(
                    data.application_status,
                  )}`}
                >
                  {String(data.application_status).replace(/_/g, " ")}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      </div>

      <div className="">
        <div className="mt-4">

          {correctionSavedMsg ? (
            <div className="mx-3 mt-2 rounded-lg border border-hr-success/25 bg-hr-success-soft px-3 py-2.5 text-[11.5px] leading-snug text-hr-success-ink lg:mx-0 lg:mb-6 lg:rounded-xl lg:border lg:border-hr-line lg:bg-hr-half-soft lg:text-sm lg:text-hr-ink">
              {correctionSavedMsg}
            </div>
          ) : null}

          {teamMismatch ? (
            <div className="mx-3 mt-2 rounded-lg border border-hr-late/25 bg-hr-late-soft px-3 py-2.5 text-[11.5px] leading-snug text-hr-late-ink lg:mx-0 lg:mb-6 lg:rounded-xl lg:border lg:border-hr-late/25 lg:bg-hr-late-soft lg:text-sm lg:text-hr-late-ink">
              This record is linked to a different team in the organization than the URL
              you opened. You still have full details below.
            </div>
          ) : null}

          {loading ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-hr-fill py-16 text-hr-muted lg:min-h-0 lg:rounded-xl lg:border lg:border-hr-field lg:bg-white lg:py-0 lg:shadow-lg">
              <Loader2 className="h-8 w-8 animate-spin text-hr-success-ink lg:text-hr-primary" />
              <p className="text-[13.5px] lg:text-sm lg:text-hr-muted">Loading exit process…</p>
            </div>
          ) : error ? (
            <div className="mx-3 mt-3 rounded-lg bg-hr-absent-soft px-4 py-10 text-center lg:mx-0 lg:rounded-xl lg:border lg:border-hr-absent/25 lg:bg-white lg:px-6 lg:py-12 lg:shadow-lg">
              <p className="text-[13.5px] text-hr-absent-ink lg:text-hr-absent-ink">{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className={`mt-4 ${waPrimaryBtnCls()}`}
              >
                Retry
              </button>
            </div>
          ) : !data ? (
            <p className="px-4 text-hr-muted lg:text-hr-muted">No data.</p>
          ) : (
            <>
              {/* Mobile tab panels */}
              <div className="lg:hidden">
                {mobileMainTab === "overview" ? (
                  <div className="space-y-2 p-3">
                    <section className="overflow-hidden rounded-lg border border-hr-line bg-white shadow-sm">
                      <div className="flex items-center gap-3 border-b border-hr-line px-3 py-3">
                        <UserAvatarButton
                          name={data.employee_name}
                          userImage={employeeProfileImage}
                          size="lg"
                          onZoom={openPhotoZoom}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-hr-ink">
                            {data.employee_name ?? "—"}
                          </p>
                          <p className="truncate text-[11.5px] text-hr-muted">
                            {data.employee_email ?? "—"}
                          </p>
                          <span
                            className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${waExitStatusChip(data.application_status)}`}
                          >
                            {String(data.application_status).replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>
                      {[
                        { label: "Action type", value: data.action_type ?? "—", cap: true },
                        { label: "Team", value: data.team_name ?? `Team #${data.team_id ?? "—"}` },
                        { label: "Last working day", value: fmtDateOnly(data.last_working_day) },
                        { label: "Exit date", value: fmtDateOnly(data.exit_date) },
                        { label: "Opened by", value: data.action_performed_by_name ?? "—" },
                        { label: "Response by", value: data.response_by_name ?? "—" },
                        { label: "Resolved", value: fmtLong(data.resolved_at) },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex flex-col gap-0.5 border-b border-hr-line px-3 py-2.5 last:border-b-0"
                        >
                          <span className={mobileLabelCls}>{row.label}</span>
                          <span
                            className={`text-[12px] font-semibold text-hr-ink ${"cap" in row && row.cap ? "capitalize" : ""}`}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </section>
                    <section className="overflow-hidden rounded-lg border border-hr-line bg-white shadow-sm">
                      <div className="border-b border-hr-line bg-hr-subtle px-3 py-2">
                        <p className={mobileLabelCls}>Reason & response</p>
                      </div>
                      <div className="px-3 py-3">
                        <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-hr-ink">
                          {data.action_reason?.trim() || "—"}
                        </p>
                        {data.response_message?.trim() ? (
                          <p className={`mt-2 whitespace-pre-wrap ${mobileCaptionCls}`}>
                            {data.response_message}
                          </p>
                        ) : null}
                      </div>
                    </section>
                  </div>
                ) : null}

                {mobileMainTab === "assets" ? (
                  <div className="m-3 space-y-2">
                    {isInProgressExitStatus(data.application_status) &&
                    !handoversComplete ? (
                      <div className="rounded-lg border border-hr-late/25 bg-hr-late-soft px-3 py-2.5 text-[11.5px] text-hr-late-ink">
                        Complete all handover tasks before you can confirm asset returns
                        and approve this exit.
                      </div>
                    ) : null}
                    {showReturnCheckpoints && assetsAwaitingReturn.length > 0 ? (
                      <div className="rounded-lg border border-hr-line bg-hr-half-soft px-3 py-3">
                        <p className="text-[11.5px] font-semibold text-hr-ink">
                          Confirm physical return
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-hr-primary/90">
                          Handover tasks are complete. Select every asset card you received
                          back, then confirm in the database.
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={returnAssetsBusy || allReturnAssetsSelected}
                            onClick={selectAllReturnAssets}
                            className="rounded-lg border border-hr-line bg-white px-3 py-1.5 text-[11px] font-semibold text-hr-primary"
                          >
                            Select all
                          </button>
                          <button
                            type="button"
                            disabled={returnAssetsBusy || !allReturnAssetsSelected}
                            onClick={() => void handleConfirmAssetReturns()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-hr-primary px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                          >
                            {returnAssetsBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Confirm returns
                          </button>
                        </div>
                        {returnAssetsError ? (
                          <p className="mt-2 text-[11px] text-hr-absent-ink">{returnAssetsError}</p>
                        ) : null}
                      </div>
                    ) : null}
                    {showReturnCheckpoints && allAssetsReturned ? (
                      <div className="rounded-lg border border-hr-success/25 bg-hr-success-soft px-3 py-2 text-[11.5px] text-hr-success-ink">
                        All assets are marked returned. You can approve the application.
                      </div>
                    ) : null}
                  <ul className="overflow-hidden rounded-lg border border-hr-line bg-white shadow-sm">
                    {data.employee_assets?.length === 0 ? (
                      <li className="px-4 py-10 text-center text-[12px] text-hr-muted">
                        No assets on file.
                      </li>
                    ) : (
                      data.employee_assets?.map((a) => {
                        const assetReturned = truthyReturned(a.is_returned);
                        const showReturnCheckpoint =
                          showReturnCheckpoints && !assetReturned;
                        const isSelectedForReturn = !!returnAssetSelection[a.id];
                        const showCustodyButton =
                          exitAllowsAssetCustodyActions(data.application_status) &&
                          !assetReturned &&
                          !showReturnCheckpoints;
                        const returnedToIdNumeric = numericId(a.returned_to_id);
                        const pickedLocallyWhilePending =
                          activePendingHandover[a.id] !== undefined &&
                          activePendingHandover[a.id] !== null;
                        const hasAssignee =
                          returnedToIdNumeric != null || pickedLocallyWhilePending;
                        const custodyLabel =
                          hasAssignee && assigneeDisplayName(a) != null
                            ? assigneeDisplayName(a)
                            : hasAssignee
                              ? `User #${effectiveHandoverToUserId(a, activePendingHandover) ?? "?"}`
                              : null;

                        return (
                          <li
                            key={a.id}
                            className={`border-b border-hr-line px-3 py-2.5 last:border-b-0 ${
                              showReturnCheckpoint && isSelectedForReturn
                                ? "bg-hr-half-soft/80 ring-1 ring-inset ring-hr-line"
                                : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              {showReturnCheckpoint ? (
                                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={isSelectedForReturn}
                                    disabled={returnAssetsBusy}
                                    onChange={() => toggleReturnAssetSelection(a.id)}
                                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-hr-field text-hr-primary focus:ring-hr-primary"
                                  />
                                  <span className="text-[12px] font-semibold text-hr-ink">
                                    {a.asset_name ?? `#${a.id}`}
                                  </span>
                                </label>
                              ) : (
                              <p className="text-[12px] font-semibold text-hr-ink">
                                {a.asset_name ?? `#${a.id}`}
                              </p>
                              )}
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                                  assetReturned
                                    ? "bg-hr-success-soft text-hr-success-ink"
                                    : "bg-hr-subtle text-hr-muted"
                                }`}
                              >
                                {assetReturned ? "Returned" : "Outstanding"}
                              </span>
                            </div>
                            {a.asset_summary ? (
                              <p className={`mt-1 ${mobileCaptionCls}`}>{a.asset_summary}</p>
                            ) : null}
                            <p className={`mt-1.5 ${mobileCaptionCls}`}>
                              Custodian:{" "}
                              {assetReturned
                                ? (a.returned_to_name ?? "—")
                                : (custodyLabel ?? "Not assigned")}
                            </p>
                            {showCustodyButton ? (
                              <button
                                type="button"
                                onClick={() => void openEmployeePickerForAsset(a.id)}
                                className="mt-2.5 w-full rounded-lg border border-hr-line bg-hr-subtle py-2 text-[12px] font-semibold text-hr-primary active:scale-[0.98]"
                              >
                                {hasAssignee ? "Change custodian" : "Assign custodian"}
                              </button>
                            ) : null}
                            {showReturnCheckpoint ? (
                              <p className={`mt-1.5 ${mobileCaptionCls}`}>
                                Tap to mark this asset as returned to the organization.
                              </p>
                            ) : null}
                          </li>
                        );
                      })
                    )}
                  </ul>
                  </div>
                ) : null}

                {mobileMainTab === "tasks" ? (
                  <ul className="m-3 overflow-hidden rounded-lg border border-hr-line bg-white shadow-sm">
                    {data.handover_queries?.length === 0 ? (
                      <li className="px-4 py-10 text-center text-[12px] text-hr-muted">
                        No handover tasks.
                      </li>
                    ) : (
                      data.handover_queries?.map((h) => (
                        <li
                          key={h.handover_query_id}
                          className="border-b border-hr-line px-3 py-2.5 last:border-b-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="min-w-0 flex-1 text-[12px] font-semibold text-hr-ink">
                              {h.custom_task_name?.trim()
                                ? h.custom_task_name
                                : (h.asset_name ?? `Task #${h.handover_query_id}`)}
                            </p>
                            {h.handover_status ? (
                              <span className="shrink-0 rounded-full bg-hr-subtle px-2 py-0.5 text-[11px] font-semibold uppercase text-hr-muted">
                                {String(h.handover_status).replace(/_/g, " ")}
                              </span>
                            ) : null}
                          </div>
                          <p className={`mt-1 ${mobileCaptionCls}`}>
                            {h.manager_name ?? "—"} · Due {fmtDateOnly(h.handover_date)}
                          </p>
                          {h.remarks?.trim() ? (
                            <p className="mt-1 text-[11.5px] text-hr-ink">{h.remarks}</p>
                          ) : null}
                        </li>
                      ))
                    )}
                  </ul>
                ) : null}

                {mobileMainTab === "actions" ? (
                  <div className="space-y-2 p-3">
                    {isPendingExitStatus(data.application_status) ? (
                      <>
                        <button
                          type="button"
                          disabled={moveForwardDisabled}
                          onClick={() => void handleMoveForward()}
                          className={`w-full ${waPrimaryBtnCls()}`}
                        >
                          {forwardBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ArrowRight className="h-4 w-4" />
                          )}
                          Move forward
                        </button>
                        <button
                          type="button"
                          disabled={rejectBusy}
                          onClick={openRejectModal}
                          className={waDangerBtnCls()}
                        >
                          <Ban className="h-4 w-4" />
                          Reject application
                        </button>
                      </>
                    ) : null}
                    {isInProgressExitStatus(data.application_status) ? (
                      <button
                        type="button"
                        disabled={approveDisabled}
                        title={approveBlockReason ?? undefined}
                        onClick={openApproveModal}
                        className={`w-full ${waPrimaryBtnCls()}`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve application
                      </button>
                    ) : null}
                    {isInProgressExitStatus(data.application_status) && approveBlockReason ? (
                      <p className="rounded-lg border border-hr-late/25 bg-hr-late-soft px-3 py-2 text-[11.5px] text-hr-late-ink">
                        {approveBlockReason}
                      </p>
                    ) : null}
                    {isTerminationAction(data.action_type) ? (
                      <button
                        type="button"
                        onClick={openCorrectionModal}
                        className={`w-full ${zohoSecondaryBtnCls()}`}
                      >
                        <PencilLine className="h-4 w-4 text-hr-primary" />
                        Edit correction
                      </button>
                    ) : null}
                    {forwardError ? (
                      <p className="rounded-lg border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-[11.5px] text-hr-absent-ink">
                        {forwardError}
                      </p>
                    ) : null}
                    {!isPendingExitStatus(data.application_status) &&
                    !isInProgressExitStatus(data.application_status) &&
                    !isTerminationAction(data.action_type) ? (
                      <p className={`rounded-lg border border-dashed border-hr-line bg-white px-4 py-8 text-center ${mobileCaptionCls}`}>
                        No actions available for this status.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Desktop sections */}
              <div className="hidden space-y-6 lg:block">
              <section className="overflow-hidden rounded-xl border border-hr-field/90 bg-white ring-1 ring-hr-muted/[0.04]">
                <header className="border-b border-hr-line bg-hr-subtle/80 px-5 py-4 sm:px-6">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-hr-ink">
                    <ClipboardList className="h-4 w-4 text-hr-primary" />
                    Overview
                  </h2>
                </header>
                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Action type
                      </dt>
                      <dd className="mt-0.5 capitalize text-hr-ink">{data.action_type}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Team
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">
                        {data.team_name ?? `Team #${data.team_id ?? "—"}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Last working day
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">
                        {fmtDateOnly(data.last_working_day)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Exit date
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">{fmtDateOnly(data.exit_date)}</dd>
                    </div>
                  </dl>
                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Opened by
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">
                        {data.action_performed_by_name ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Response by
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">{data.response_by_name ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Resolved at
                      </dt>
                      <dd className="mt-0.5 text-hr-ink">{fmtLong(data.resolved_at)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Created / Updated
                      </dt>
                      <dd className="mt-0.5 text-xs leading-relaxed text-hr-muted">
                        {fmtLong(data.created_at)} · {fmtLong(data.updated_at)}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="border-t border-hr-line px-5 py-4 sm:px-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-hr-muted">
                    Reason &amp; response
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-hr-text">
                    {data.action_reason?.trim() || "—"}
                  </p>
                  {data.response_message?.trim() ? (
                    <>
                      <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-hr-muted">
                        Response message
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-hr-muted">
                        {data.response_message}
                      </p>
                    </>
                  ) : null}
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-hr-field/90 bg-white ring-1 ring-hr-muted/[0.04]">
                <header className="flex items-center justify-between border-b border-hr-line bg-hr-subtle/80 px-5 py-4 sm:px-6">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-hr-ink">
                    <Package className="h-4 w-4 text-hr-primary" />
                    Employee assets ({data.employee_assets?.length ?? 0})
                  </h2>
                </header>
                <div className="divide-y divide-hr-line p-4 sm:p-6">
                  {isInProgressExitStatus(data.application_status) &&
                  !handoversComplete ? (
                    <div className="mb-4 rounded-xl border border-hr-late/25 bg-hr-late-soft px-4 py-3 text-sm text-hr-late-ink">
                      Complete all handover tasks before you can confirm asset returns and
                      approve this exit.
                    </div>
                  ) : null}
                  {showReturnCheckpoints && assetsAwaitingReturn.length > 0 ? (
                    <div className="mb-4 rounded-xl border border-hr-line bg-hr-half-soft px-4 py-4">
                      <p className="text-sm font-semibold text-hr-ink">
                        Confirm physical return
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-hr-primary/90">
                        All handover tasks are marked completed. Select every outstanding asset
                        you have received back, then save to the database.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={returnAssetsBusy || allReturnAssetsSelected}
                          onClick={selectAllReturnAssets}
                          className="rounded-xl border border-hr-line bg-white px-3 py-2 text-xs font-semibold text-hr-primary shadow-sm hover:bg-hr-half-soft disabled:opacity-50"
                        >
                          Select all ({assetsAwaitingReturn.length})
                        </button>
                        <button
                          type="button"
                          disabled={returnAssetsBusy || !allReturnAssetsSelected}
                          onClick={() => void handleConfirmAssetReturns()}
                          className="inline-flex items-center gap-2 rounded-xl bg-hr-primary px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-hr-primary-dark disabled:opacity-50"
                        >
                          {returnAssetsBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                          )}
                          Confirm asset returns
                        </button>
                        <span className="text-xs text-hr-primary">
                          {selectedReturnCount} of {assetsAwaitingReturn.length} selected
                        </span>
                      </div>
                      {returnAssetsError ? (
                        <p className="mt-2 text-sm text-hr-absent-ink">{returnAssetsError}</p>
                      ) : null}
                    </div>
                  ) : null}
                  {showReturnCheckpoints && allAssetsReturned ? (
                    <div className="mb-4 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-3 text-sm text-hr-success-ink">
                      All assets are marked returned. You may approve the exit application.
                    </div>
                  ) : null}
                  {data.employee_assets?.length === 0 ? (
                    <p className="py-6 text-center text-sm text-hr-muted">No assets on file.</p>
                  ) : (
                    data.employee_assets?.map((a) => {
                      const assetReturned = truthyReturned(a.is_returned);
                      const showReturnCheckpoint =
                        showReturnCheckpoints && !assetReturned;
                      const isSelectedForReturn = !!returnAssetSelection[a.id];
                      /** Not returned assets can get assign / change while exit is pending or in progress */
                      const showCustodyButton =
                        exitAllowsAssetCustodyActions(data.application_status) &&
                        !assetReturned &&
                        !showReturnCheckpoints;

                      const returnedToIdNumeric = numericId(a.returned_to_id);
                      const pickedLocallyWhilePending =
                        activePendingHandover[a.id] !== undefined &&
                        activePendingHandover[a.id] !== null;

                      /** Someone assigned: saved on row or picked in UI before Move forward */
                      const hasAssignee =
                        returnedToIdNumeric != null || pickedLocallyWhilePending;

                      const custodyLabel =
                        hasAssignee && assigneeDisplayName(a) != null
                          ? assigneeDisplayName(a)
                          : hasAssignee
                            ? `User #${effectiveHandoverToUserId(a, activePendingHandover) ?? "?"}`
                            : null;

                      return (
                        <div
                          key={a.id}
                          className={`py-4 first:pt-0 last:pb-0 ${
                            showReturnCheckpoint && isSelectedForReturn
                              ? "-mx-2 rounded-xl bg-hr-half-soft/80 px-2 ring-1 ring-hr-line"
                              : ""
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            {showReturnCheckpoint ? (
                              <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                                <input
                                  type="checkbox"
                                  checked={isSelectedForReturn}
                                  disabled={returnAssetsBusy}
                                  onChange={() => toggleReturnAssetSelection(a.id)}
                                  className="mt-1 h-4 w-4 shrink-0 rounded border-hr-field text-hr-primary focus:ring-hr-primary"
                                />
                                <span className="font-semibold text-hr-ink">
                                  {a.asset_name ?? `#${a.id}`}
                                </span>
                              </label>
                            ) : (
                              <p className="font-semibold text-hr-ink">
                                {a.asset_name ?? `#${a.id}`}
                              </p>
                            )}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ${
                                assetReturned
                                  ? "bg-hr-success-soft text-hr-success-ink ring-hr-success/25"
                                  : "bg-hr-fill text-hr-muted ring-hr-field"
                              }`}
                            >
                              {assetReturned ? "Returned" : "Not returned"}
                            </span>
                          </div>
                          {a.asset_summary ? (
                            <p className="mt-1 text-xs text-hr-muted">{a.asset_summary}</p>
                          ) : null}
                          <dl className="mt-3 grid gap-1 text-xs text-hr-muted sm:grid-cols-2">
                            <div>
                              Type:{" "}
                              <span className="font-medium text-hr-text">{a.asset_type ?? "—"}</span>
                            </div>
                            <div>
                              Custodian when returned:{" "}
                              <span className="font-medium text-hr-text">
                                {assetReturned
                                  ? (a.returned_to_name ?? "—")
                                  : (custodyLabel ?? "Not assigned")}
                              </span>
                            </div>
                            <div className="sm:col-span-2">
                              Handover:{" "}
                              <span className="font-medium text-hr-text">
                                {fmtLong(a.handover_date_time)}
                              </span>
                            </div>
                          </dl>
                          {showCustodyButton ? (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void openEmployeePickerForAsset(a.id)}
                                className="inline-flex items-center gap-2 rounded-xl border border-hr-field bg-white px-3 py-2 text-[11px] font-semibold text-hr-text shadow-sm transition hover:bg-hr-subtle"
                              >
                                {hasAssignee ? (
                                  <>
                                    <UserRoundCog className="h-4 w-4 text-hr-primary" aria-hidden />
                                    Change user
                                  </>
                                ) : (
                                  <>
                                    <UserRoundPlus className="h-4 w-4 text-hr-primary" aria-hidden />
                                    Assign to user
                                  </>
                                )}
                              </button>
                            </div>
                          ) : null}
                          {showReturnCheckpoint ? (
                            <p className="mt-2 text-xs text-hr-primary">
                              Check this card when the asset has been physically returned.
                            </p>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-hr-field/90 bg-white ring-1 ring-hr-muted/[0.04]">
                <header className="flex items-center gap-2 border-b border-hr-line bg-hr-subtle/80 px-5 py-4 sm:px-6">
                  <Layers className="h-4 w-4 text-hr-primary" />
                  <h2 className="text-base font-semibold text-hr-ink">
                    Handover tasks ({data.handover_queries?.length ?? 0})
                  </h2>
                </header>
                <div className="divide-y divide-hr-line p-4 sm:p-6">
                  {data.handover_queries?.length === 0 ? (
                    <p className="py-6 text-center text-sm text-hr-muted">
                      No handover queries.
                    </p>
                  ) : (
                    data.handover_queries?.map((h) => (
                      <div
                        key={h.handover_query_id}
                        className="space-y-2 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-hr-ink">
                            {h.custom_task_name?.trim()
                              ? h.custom_task_name
                              : (h.asset_name ?? `Task #${h.handover_query_id}`)}
                          </p>
                          {h.handover_status ? (
                            <span className="rounded-full bg-hr-fill px-2 py-0.5 text-[11px] font-semibold uppercase text-hr-muted ring-1 ring-hr-field">
                              {String(h.handover_status).replace(/_/g, " ")}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-hr-muted">
                          Manager: {h.manager_name ?? "—"} · Due:{" "}
                          <span className="font-medium">{fmtDateOnly(h.handover_date)}</span>
                        </p>
                        {h.remarks?.trim() ? (
                          <p className="whitespace-pre-wrap text-sm text-hr-muted">{h.remarks}</p>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </section>
              </div>
            </>
          )}
        </div>
      </div>

      {correctionOpen ? (
        <div
          className={waModalShellClass()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="correction-dialog-title"
        ><BackCloses onClose={() => !corrBusy && setCorrectionOpen(false)} />
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close"
            disabled={corrBusy}
            onClick={() => !corrBusy && setCorrectionOpen(false)}
          />
          <div className={waModalPanelClass()}>
            <div className={waModalHeaderClass()}>
              <div className="min-w-0 flex-1 pr-2">
                <h2
                  id="correction-dialog-title"
                  className="text-[13.5px] font-semibold text-hr-ink sm:text-[16px]"
                >
                  Correct termination
                </h2>
                <p className="mt-1 text-[11.5px] text-hr-muted sm:text-sm sm:text-hr-muted">
                  Adjust termination reason, dates, or response message.
                </p>
              </div>
              <button
                type="button"
                disabled={corrBusy}
                onClick={() => setCorrectionOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hr-line bg-white text-hr-muted active:bg-hr-fill"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {corrModalError ? (
                <div className="rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
                  {corrModalError}
                </div>
              ) : null}
              <div>
                <label
                  htmlFor="corr-reason"
                  className="text-xs font-semibold uppercase tracking-wide text-hr-muted"
                >
                  Termination reason
                </label>
                <textarea
                  id="corr-reason"
                  rows={4}
                  value={corrReason}
                  onChange={(e) => setCorrReason(e.target.value)}
                  className={waFieldCls()}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="corr-last-day"
                    className="text-[12px] font-medium text-hr-muted sm:text-xs sm:font-semibold sm:uppercase sm:tracking-wide sm:text-hr-muted"
                  >
                    Last working day
                  </label>
                  <input
                    id="corr-last-day"
                    type="date"
                    value={corrLastDay}
                    onChange={(e) => setCorrLastDay(e.target.value)}
                    className={waFieldCls()}
                  />
                </div>
                <div>
                  <label
                    htmlFor="corr-exit-date"
                    className="text-[12px] font-medium text-hr-muted sm:text-xs sm:font-semibold sm:uppercase sm:tracking-wide sm:text-hr-muted"
                  >
                    Exit date
                  </label>
                  <input
                    id="corr-exit-date"
                    type="date"
                    value={corrExitDate}
                    onChange={(e) => setCorrExitDate(e.target.value)}
                    className={waFieldCls()}
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="corr-response"
                  className="text-[12px] font-medium text-hr-muted sm:text-xs sm:font-semibold sm:uppercase sm:tracking-wide sm:text-hr-muted"
                >
                  Response message
                </label>
                <textarea
                  id="corr-response"
                  rows={3}
                  value={corrResponseMsg}
                  onChange={(e) => setCorrResponseMsg(e.target.value)}
                  placeholder="Optional notes shown on the record…"
                  className={waFieldCls()}
                />
              </div>
            </div>
            <div
              className={waModalFooterClass()}
              style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
            >
              <button
                type="button"
                disabled={corrBusy}
                onClick={() => setCorrectionOpen(false)}
                className={zohoSecondaryBtnCls()}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={corrBusy}
                onClick={() => void handleCorrectionSubmit()}
                className={zohoPrimaryBtnCls()}
              >
                {corrBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  <>
                    <PencilLine className="h-4 w-4" aria-hidden />
                    Save correction
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {assignPickerOpen ? (
        <div
          className={waModalShellClass()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-picker-title"
        ><BackCloses onClose={() => {
              if (assignHandoverSaving) return;
              setAssignPickerOpen(false);
              setAssignForAssetId(null);
            }} />
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close assign picker"
            disabled={assignHandoverSaving}
            onClick={() => {
              if (assignHandoverSaving) return;
              setAssignPickerOpen(false);
              setAssignForAssetId(null);
            }}
          />
          <div className={waModalPanelClass()}>
            <div className={waModalHeaderClass()}>
              <div className="min-w-0 flex-1 pr-2">
                <h2
                  id="assign-picker-title"
                  className="text-[13.5px] font-semibold text-hr-ink sm:text-[16px]"
                >
                  {assignPickerIsChange ? "Change handover manager" : "Assign to user"}
                </h2>
                <p className="mt-1 text-[11.5px] text-hr-muted sm:text-sm sm:text-hr-muted">
                  Pick an organization member to receive custody of this asset.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (assignHandoverSaving) return;
                  setAssignPickerOpen(false);
                  setAssignForAssetId(null);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hr-line bg-white text-hr-muted active:bg-hr-fill"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="shrink-0 border-b border-hr-line px-4 py-3 sm:px-5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hr-muted" />
                <input
                  type="search"
                  value={assignSearch}
                  onChange={(e) => setAssignSearch(e.target.value)}
                  placeholder="Search name or email"
                  className={searchFieldCls()}
                />
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {assignPersistError ? (
                <div className="rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
                  {assignPersistError}
                </div>
              ) : null}
              {assignFetchError ? (
                <div className="rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
                  {assignFetchError}
                </div>
              ) : null}
              {assignLoading ? (
                <div className="flex flex-col items-center gap-3 py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-hr-primary" />
                  <p className="text-sm text-hr-muted">Loading organization members…</p>
                </div>
              ) : assignHandoverSaving ? (
                <div className="flex flex-col items-center gap-3 py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-hr-primary" />
                  <p className="text-sm text-hr-muted">Saving handover…</p>
                </div>
              ) : assignModalFilteredEmployees.length === 0 ? (
                <p className="py-6 text-center text-sm text-hr-muted">
                  No members match your search.
                </p>
              ) : (
                assignModalFilteredEmployees.map((row) => {
                  const uid = numericId(row.user_id);
                  if (uid == null) return null;
                  const img = orgUserImageById[uid] ?? null;
                  return (
                    <div
                      key={String(row.user_id)}
                      className="flex items-center gap-2.5 rounded-lg border border-hr-line bg-hr-subtle px-2.5 py-2 lg:border-hr-line lg:bg-hr-subtle/60 lg:px-3 lg:py-2.5"
                    >
                      <UserAvatarButton
                        name={row.user_name}
                        userImage={img}
                        size="sm"
                        onZoom={openPhotoZoom}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-semibold text-hr-ink lg:text-sm">
                          {row.user_name ?? `User #${row.user_id}`}
                        </p>
                        <p className={`truncate ${mobileCaptionCls}`}>
                          {row.user_email ?? "—"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={assignHandoverSaving}
                        onClick={() => void assignCustodian(uid)}
                        className="shrink-0 rounded-lg bg-hr-primary px-3 py-2 text-[11.5px] font-semibold text-white active:scale-[0.98] disabled:opacity-50 lg:bg-hr-primary lg:hover:bg-hr-primary-dark"
                      >
                        {assignPickerIsChange ? "Update" : "Assign"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <div
              className={waModalFooterClass()}
              style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
            >
              <button
                type="button"
                disabled={assignHandoverSaving}
                onClick={() => {
                  setAssignPickerOpen(false);
                  setAssignForAssetId(null);
                }}
                className={zohoSecondaryBtnCls()}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {rejectModalOpen ? (
        <div
          className={waModalShellClass()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-exit-title"
        ><BackCloses onClose={() => !rejectBusy && setRejectModalOpen(false)} />
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close"
            disabled={rejectBusy}
            onClick={() => !rejectBusy && setRejectModalOpen(false)}
          />
          <div className={waModalPanelClass()}>
            <div className={waModalHeaderClass()}>
              <div className="min-w-0 flex-1 pr-2">
                <h2 id="reject-exit-title" className="text-[13.5px] font-semibold text-hr-ink sm:text-[16px]">
                  Reject application
                </h2>
                <p className="mt-1 text-[11.5px] text-hr-muted sm:text-sm sm:text-hr-muted">
                  Send a rejection message for this exit application.
                </p>
              </div>
              <button
                type="button"
                disabled={rejectBusy}
                onClick={() => setRejectModalOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hr-line bg-white text-hr-muted active:bg-hr-fill"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {rejectModalError ? (
                <div className="rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
                  {rejectModalError}
                </div>
              ) : null}
              <div>
                <label
                  htmlFor="reject-msg"
                  className="text-xs font-semibold uppercase tracking-wide text-hr-muted"
                >
                  Response message / reason
                </label>
                <textarea
                  id="reject-msg"
                  rows={4}
                  value={rejectMessage}
                  onChange={(e) => setRejectMessage(e.target.value)}
                  placeholder="Explain why this exit cannot proceed…"
                  className={waFieldCls()}
                />
              </div>
            </div>
            <div
              className={waModalFooterClass()}
              style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
            >
              <button
                type="button"
                disabled={rejectBusy}
                onClick={() => setRejectModalOpen(false)}
                className={zohoSecondaryBtnCls()}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectBusy}
                onClick={() => void handleRejectSubmit()}
                className={zohoDangerBtnCls()}
              >
                {rejectBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Rejecting…
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4" aria-hidden />
                    Confirm rejection
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {approveModalOpen ? (
        <div
          className={waModalShellClass()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-exit-title"
        ><BackCloses onClose={() => !approveBusy && setApproveModalOpen(false)} />
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close"
            disabled={approveBusy}
            onClick={() => !approveBusy && setApproveModalOpen(false)}
          />
          <div className={waModalPanelClass()}>
            <div className={waModalHeaderClass()}>
              <div className="min-w-0 flex-1 pr-2">
                <h2
                  id="approve-exit-title"
                  className="text-[13.5px] font-semibold text-hr-ink sm:text-[16px]"
                >
                  Approve application
                </h2>
                <p className="mt-1 text-[11.5px] text-hr-muted sm:text-sm sm:text-hr-muted">
                  Complete this exit after assets and handover tasks are done.
                </p>
              </div>
              <button
                type="button"
                disabled={approveBusy}
                onClick={() => setApproveModalOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hr-line bg-white text-hr-muted active:bg-hr-fill"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {approveModalError ? (
                <div className="rounded-xl border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-sm text-hr-absent-ink">
                  {approveModalError}
                </div>
              ) : null}
              <div>
                <label
                  htmlFor="approve-msg"
                  className="text-xs font-semibold uppercase tracking-wide text-hr-muted"
                >
                  Response message
                </label>
                <textarea
                  id="approve-msg"
                  rows={4}
                  value={approveMessage}
                  onChange={(e) => setApproveMessage(e.target.value)}
                  className={waFieldCls()}
                />
              </div>
            </div>
            <div
              className={waModalFooterClass()}
              style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
            >
              <button
                type="button"
                disabled={approveBusy}
                onClick={() => setApproveModalOpen(false)}
                className={zohoSecondaryBtnCls()}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approveBusy}
                onClick={() => void handleApproveSubmit()}
                className={zohoPrimaryBtnCls()}
              >
                {approveBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Approving…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Confirm approval
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ProfilePhotoZoomModal
        open={photoZoom != null}
        imageUrl={photoZoom?.imageUrl ?? ""}
        alt={photoZoom?.alt ?? ""}
        onClose={() => setPhotoZoom(null)}
      />
    </div>
  );
}
