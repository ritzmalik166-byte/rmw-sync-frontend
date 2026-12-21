"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { 
  Eye,
  MessageCircle,
  CalendarCheck,
  MoreHorizontal,
  Users,
  AtSign,
  Phone,
  X,
  Search,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  CalendarClock,
  Pencil,
  Shield,
  FileText,
  Package,
  Upload,
  UserCheck,
  UserX,
  UserPlus,
  UsersRound,
  RefreshCw,
  LayoutGrid,
  List,
  ChevronRight,
} from "lucide-react";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import AssignEmployeeAssetsModal from "@/components/portal-dashboard/employees/AssignEmployeeAssetsModal";
import AssignRegularizationTokensModal from "@/components/portal-dashboard/employees/AssignRegularizationTokensModal";
import UpdateRegularizationTokensModal from "@/components/portal-dashboard/employees/UpdateRegularizationTokensModal";
import ScheduleEmployeeLeaveModal from "@/components/portal-dashboard/employees/ScheduleEmployeeLeaveModal";
import {
  dedupeOrgUserRows,
  getAllOrgUsers,
  getOrganizationRoles,
  updateUserDetails,
  updateUserRoleAssignment,
  uploadEmployeeDocuments,
  type EmployeeOnboardingDocumentField,
  type OrgUserRow,
  type OrgRoleRow,
} from "@/services/adminUser";
import {
  clearManageOrgUsersCache,
  readManageOrgUsersCache,
  shouldRefreshManageOrgUsersCache,
  writeManageOrgUsersCache,
} from "@/lib/employeeManagementCache";
import { getSyncConnectionBase } from "@/lib/syncConnectionPaths";
import {
  btnBrandCls,
  btnGhostCls,
  dashLabelCls,
} from "@/components/portal-dashboard/home/dashboardTokens";
import { ManageEmployeesGridSkeleton } from "@/components/portal-dashboard/employees/ManageEmployeesSkeleton";

type EmployeeTier = "employees" | "management" | "inactive" | "exit_process";
type RosterTier = "employees" | "management";

type EmployeeCard = {
  id: string;
  empCode: string;
  name: string;
  roleLabel: string;
  memberSince: string;
  email: string;
  phone: string;
  status: "in" | "out";
  tier: EmployeeTier;
  rosterTier: RosterTier;
  isActive: boolean;
  hasExitProcess: boolean;
  exitActionLabel: string | null;
  exitStatusLabel: string | null;
  profileImageUrl: string | null;
};

function hasExitProcessRecord(row: OrgUserRow): boolean {
  return (
    String(row.exit_process_action_type ?? "").trim() !== "" &&
    String(row.exit_process_application_status ?? "").trim() !== ""
  );
}

const PASSWORD_MIN = 8;

function profileImageUrlFromRow(userImage: unknown): string | null {
  const image = String(userImage ?? "").trim();
  return image || null;
}

function initialsFromName(name: string | null | undefined): string {
  if (name == null || !String(name).trim()) return "?";
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0]!.length >= 2) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return parts[0]?.[0]?.toUpperCase() ?? "?";
}

const AVATAR_FILL_COLORS = [
  "bg-[#E8F4FB] text-[#008CD3]",
  "bg-[#E6F4EA] text-[#0F9D58]",
  "bg-[#FEF3E6] text-[#E8710A]",
  "bg-[#F3E8FD] text-[#7B1FA2]",
  "bg-[#FCE8E6] text-[#D93025]",
];

function avatarColorClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_FILL_COLORS[Math.abs(hash) % AVATAR_FILL_COLORS.length]!;
}

function getEmployeeAttendanceHref(orgId: string, employeeUserId: string): string {
  return `/dashboard/${orgId}/attendance-management/manage-attendance/0?employee_id=${encodeURIComponent(employeeUserId)}`;
}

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
      className="fixed inset-0 z-[10060] flex items-center justify-center bg-[#111B21]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-photo-zoom-title"
    >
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
          className="absolute -right-1 -top-1 z-[2] flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E7EC] bg-white text-[#1F2937] shadow-lg active:scale-95"
          aria-label="Close"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={alt}
          className="max-h-[min(78vh,560px)] w-full bg-white object-contain shadow-2xl ring-1 ring-[#E4E7EC]"
        />
        <p
          id="employee-photo-zoom-title"
          className="mt-2.5 text-center text-[13px] font-medium text-white"
        >
          {alt}
        </p>
      </div>
    </div>
  );
}

function EmployeeAvatar({
  emp,
  size = "md",
  shape = "rounded",
  onZoom,
}: {
  emp: EmployeeCard;
  size?: "md" | "lg" | "xl";
  shape?: "rounded" | "circle";
  onZoom: (imageUrl: string, name: string) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [emp.profileImageUrl, emp.id]);

  const box =
    size === "xl" ? "h-[4.5rem] w-[4.5rem]" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const rounded = shape === "circle" ? "rounded-full" : "";
  const border = size === "xl" ? "border-2" : "border";
  const textSize =
    size === "xl" ? "text-lg" : size === "lg" ? "text-sm" : "text-xs";
  const dot =
    size === "lg" || size === "xl"
      ? "h-3 w-3 border-2"
      : "h-2.5 w-2.5 border-[1.5px]";
  const showImage = Boolean(emp.profileImageUrl) && !imageFailed;
  const initials = initialsFromName(emp.name);
  const colorCls = avatarColorClass(emp.name || emp.id);

  const statusDot = (
    <span
      className={`absolute bottom-0 right-0 rounded-full border-white ${dot} ${
        emp.status === "in" ? "bg-[#0F9D58]" : "bg-[#D93025]"
      }`}
      aria-hidden
    />
  );

  const shell = `relative ${box} shrink-0 overflow-hidden ${rounded} ${border} border-[#E4E7EC] bg-[#F9FAFB]`;

  const avatarContent = showImage ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={emp.profileImageUrl!}
        alt=""
        className="h-full w-full object-cover object-top"
        onError={() => setImageFailed(true)}
      />
      {statusDot}
    </>
  ) : (
    <>
      <span
        className={`flex h-full w-full items-center justify-center font-semibold ${textSize} ${colorCls}`}
        aria-hidden
      >
        {initials}
      </span>
      {statusDot}
    </>
  );

  if (showImage && emp.profileImageUrl) {
    return (
      <button
        type="button"
        onClick={() => onZoom(emp.profileImageUrl!, emp.name)}
        className={`${shell} transition active:opacity-90${size === "xl" ? " hover:ring-2 hover:ring-[#008CD3]/25" : ""}`}
        aria-label={`View ${emp.name} profile photo`}
      >
        {avatarContent}
      </button>
    );
  }

  return <div className={shell}>{avatarContent}</div>;
}

function MobileEmployeeMenuSheet({
  emp,
  onClose,
  children,
}: {
  emp: EmployeeCard;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[20050] flex flex-col justify-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-actions-sheet-title"
      data-employee-menu-sheet
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close menu"
      />
      <div className="relative flex max-h-[min(88vh,560px)] flex-col overflow-hidden bg-white shadow-[0_-8px_32px_rgba(15,23,42,0.18)] apps-panel-enter">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="min-w-0 pr-3">
            <p id="employee-actions-sheet-title" className="truncate text-[15px] font-semibold text-slate-900">
              {emp.name}
            </p>
            <p className="text-[11px] text-slate-500">{emp.empCode} · {emp.roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition active:bg-slate-50 hover:bg-slate-50"
            aria-label="Close"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
          {children}
        </div>
      </div>
    </div>
  );
}

function EmployeeActionsMenuList({
  orgIdParam,
  emp,
  row,
  isReadOnlyRosterTab,
  variant,
  onClose,
  onEdit,
  onRole,
  onDocuments,
  onScheduleLeave,
  onAssignAssets,
}: {
  orgIdParam: string | string[] | undefined;
  emp: EmployeeCard;
  row: OrgUserRow;
  isReadOnlyRosterTab: boolean;
  variant: "dropdown" | "sheet";
  onClose: () => void;
  onEdit: (row: OrgUserRow) => void;
  onRole: (row: OrgUserRow) => void;
  onDocuments: (row: OrgUserRow) => void;
  onScheduleLeave: (row: OrgUserRow) => void;
  onAssignAssets: (row: OrgUserRow) => void;
}) {
  const itemCls =
    variant === "sheet"
      ? "flex w-full touch-manipulation items-center gap-2.5 px-4 py-3 text-left text-[14px] text-[#1F2937] active:bg-[#F5F7FA]"
      : "flex w-full touch-manipulation items-center gap-2 px-3 py-2 text-left text-[13px] text-[#374151] active:bg-[#F9FAFB]";

  return (
    <>
      <Link
        href={`/dashboard/${orgIdParam}/organization-employees/manage-employees/get-employee?user_id=${encodeURIComponent(emp.id)}`}
        role="menuitem"
        className={itemCls}
        onClick={onClose}
      >
        <Users className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
        View profile
      </Link>
      {!isReadOnlyRosterTab ? (
        <button
          type="button"
          role="menuitem"
          className={itemCls}
          onClick={() => {
            onEdit(row);
            onClose();
          }}
        >
          <Pencil className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
          Edit
        </button>
      ) : null}
      {!isReadOnlyRosterTab ? (
        <button
          type="button"
          role="menuitem"
          className={itemCls}
          onClick={() => {
            onRole(row);
            onClose();
          }}
        >
          <Shield className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
          Update role
        </button>
      ) : null}
        <>
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={() => {
              onDocuments(row);
              onClose();
            }}
          >
            <FileText className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
            Add documents
          </button>
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={() => {
              onScheduleLeave(row);
              onClose();
            }}
          >
            <CalendarClock className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
            Schedule leave
          </button>
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={() => {
              onAssignAssets(row);
              onClose();
            }}
          >
            <Package className="h-4 w-4 shrink-0 text-[#008CD3]" aria-hidden />
            Assign assets
          </button>
        </>
 
    </>
  );
}

function formatRoleLabel(role: string | undefined) {
  const r = (role ?? "").trim().toLowerCase();
  if (!r) return "—";
  if (r === "hr") return "HR";
  if (r === "admin") return "Admin";
  return r.replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMemberSince(value: string | undefined) {
  if (value == null || value === "") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isManagementRole(role: string | undefined): boolean {
  const r = (role ?? "").trim().toLowerCase();
  if (!r) return false;
  if (r === "admin" || r === "hr") return true;
  if (r === "manager") return true;
  if (r.includes("manager") || r.includes("lead") || r.includes("head")) return true;
  return false;
}

function isOrgMemberActive(value: unknown): boolean {
  if (value === false || value === 0 || value === "0") return false;
  if (value === true || value === 1 || value === "1") return true;
  if (value == null || value === "") return true;
  return normalizeBool(value);
}

function formatExitActionLabel(action: string | undefined | null): string | null {
  const a = String(action ?? "").trim().toLowerCase();
  if (!a) return null;
  if (a === "resignation") return "Resignation";
  if (a === "termination") return "Termination";
  return a.replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatExitStatusLabel(status: string | undefined | null): string | null {
  const s = String(status ?? "").trim().toLowerCase();
  if (!s) return null;
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function mapApiUserToCard(row: OrgUserRow): EmployeeCard {
  const id = row.id != null ? String(row.id) : "";
  const empCodeRaw = String(row.emp_code ?? "").trim();
  const email = String(row.user_email ?? "");
  const roleRaw = row.role_name ?? row.user_role_name;
  const roleLabel = formatRoleLabel(roleRaw);
  const isActive = isOrgMemberActive(row.is_active);
  const exitActionLabel = formatExitActionLabel(row.exit_process_action_type);
  const exitStatusLabel = formatExitStatusLabel(row.exit_process_application_status);
  const rosterTier: RosterTier = isManagementRole(roleRaw) ? "management" : "employees";
  const hasExitProcess = hasExitProcessRecord(row);

  let tier: EmployeeTier;
  if (!isActive) tier = "inactive";
  else if (hasExitProcess) tier = "exit_process";
  else tier = rosterTier;

  return {
    id,
    empCode: empCodeRaw || "—",
    name: String(row.user_name ?? "Unknown"),
    roleLabel,
    memberSince: formatMemberSince(row.created_at),
    email,
    phone: row.user_phone != null && String(row.user_phone).trim() !== "" ? String(row.user_phone) : "—",
    status: isActive ? "in" : "out",
    tier,
    rosterTier,
    isActive,
    hasExitProcess,
    exitActionLabel,
    exitStatusLabel,
    profileImageUrl: profileImageUrlFromRow((row as { user_image?: unknown }).user_image),
  };
}

function findRow(rows: OrgUserRow[], userId: string) {
  return rows.find((r) => String(r.id) === userId);
}

function labelCls() {
  return `mb-1.5 block ${dashLabelCls}`;
}

function inputCls() {
  return "w-full border border-slate-200/90 bg-white px-3 py-2.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15";
}

function zohoModalShellCls(wide = false) {
  return `relative z-10 max-h-[90vh] w-full overflow-y-auto border border-slate-200/90 bg-white p-5 shadow-2xl ${wide ? "max-w-3xl" : "max-w-md"}`;
}

function successBannerCls() {
  return "mb-3 flex items-start gap-2 border border-emerald-200/80 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800 lg:mb-4";
}

function errorBannerCls() {
  return "mb-3 flex items-start gap-2 border border-rose-200/80 bg-rose-50 px-4 py-3 text-[13px] text-rose-900 lg:mb-4";
}

/** Same field names as employee onboarding / `uploadEmployeeDocuments` API. */
const EMPLOYEE_DOC_FIELDS: {
  field: EmployeeOnboardingDocumentField;
  label: string;
  hint: string;
}[] = [
  {
    field: "user_image",
    label: "Employee photo",
    hint: "Recent photo (PNG, JPG, or PDF, max 5 MB).",
  },
  {
    field: "user_pan_card",
    label: "PAN card",
    hint: "PAN card scan or photo.",
    
  },
  {
    field: "user_aadhar_front",
    label: "Aadhaar — front",
    hint: "Front side of Aadhaar.",
  },
  {
    field: "user_aadhar_back",
    label: "Aadhaar — back",
    hint: "Back side of Aadhaar.",
  },
  {
    field: "user_passbook",
    label: "Bank passbook",
    hint: "Passbook page showing account details.",
  },
  {
    field: "user_passport_photo",
    label: "Passport-size photo",
    hint: "Passport-size photograph.",
  },
];

function docFileInputCls() {
  return "block w-full cursor-pointer border border-dashed border-[#E4E7EC] bg-[#F9FAFB] px-3 py-2 text-[13px] text-[#1F2937] outline-none transition file:mr-2 file:cursor-pointer file:border-0 file:bg-[#E8F4FB] file:px-2.5 file:py-1 file:text-[12px] file:font-medium file:text-[#008CD3] hover:border-[#008CD3]/40 focus:border-[#008CD3] focus:ring-2 focus:ring-[#008CD3]/15";
}

function docLabelCls() {
  return labelCls();
}

function normalizeBool(value: unknown): boolean {
  return (
    value === true ||
    value === 1 ||
    String(value).toLowerCase() === "true" ||
    String(value) === "1"
  );
}

export default function ManageEmployeesPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const ctx = useManagementDashboardContext();
  const orgIdParam = params?.org_id;
  const organizationIdNum =
    ctx?.organization?.id != null
      ? Number(ctx.organization.id)
      : Number(orgIdParam ?? NaN);

  const viewerRole = (ctx?.user?.user_role_name ?? "").trim().toLowerCase();

  const [userRows, setUserRows] = useState<OrgUserRow[]>(() => {
    const cached = readManageOrgUsersCache(organizationIdNum);
    return cached ? dedupeOrgUserRows(cached) : [];
  });
  const [tab, setTab] = useState<EmployeeTier>("employees");
  const [search, setSearch] = useState("");
  const [photoZoom, setPhotoZoom] = useState<{
    imageUrl: string;
    alt: string;
  } | null>(null);

  const openPhotoZoom = useCallback((imageUrl: string, alt: string) => {
    setPhotoZoom({ imageUrl, alt });
  }, []);

  const [listLoading, setListLoading] = useState(
    () => !readManageOrgUsersCache(organizationIdNum),
  );
  const [listError, setListError] = useState<string | null>(null);

  const [menuUserId, setMenuUserId] = useState<string | null>(null);
  const [view, setView] = useState<"grid" | "table">("grid");

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem("manage-employees-view");
        if (stored === "grid" || stored === "table") setView(stored);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const changeView = useCallback((next: "grid" | "table") => {
    setView(next);
    setMenuUserId(null);
    try {
      localStorage.setItem("manage-employees-view", next);
    } catch {
      /* ignore */
    }
  }, []);

  const [editRow, setEditRow] = useState<OrgUserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editConfirm, setEditConfirm] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [roleRow, setRoleRow] = useState<OrgUserRow | null>(null);
  const [roleOptions, setRoleOptions] = useState<OrgRoleRow[]>([]);
  const [roleSelectId, setRoleSelectId] = useState("");
  const [roleLoading, setRoleLoading] = useState(false);
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const [documentsRow, setDocumentsRow] = useState<OrgUserRow | null>(null);
  const [docFiles, setDocFiles] = useState<Partial<Record<EmployeeOnboardingDocumentField, File>>>({});
  const [documentsSaving, setDocumentsSaving] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [documentsSuccess, setDocumentsSuccess] = useState<string | null>(null);

  const [assetsRow, setAssetsRow] = useState<OrgUserRow | null>(null);
  const [assetsSuccess, setAssetsSuccess] = useState<string | null>(null);

  const [scheduleLeaveRow, setScheduleLeaveRow] = useState<OrgUserRow | null>(null);
  const [scheduleLeaveSuccess, setScheduleLeaveSuccess] = useState<string | null>(null);

  const [assignRegTokensOpen, setAssignRegTokensOpen] = useState(false);
  const [assignRegTokensSuccess, setAssignRegTokensSuccess] = useState<string | null>(null);

  const [updateRegTokensOpen, setUpdateRegTokensOpen] = useState(false);
  const [updateRegTokensSuccess, setUpdateRegTokensSuccess] = useState<string | null>(null);

  const allCards = useMemo(() => userRows.map(mapApiUserToCard), [userRows]);

  const activeEmployeesForRegTokens = useMemo(
    () =>
      allCards
        .filter((e) => e.isActive && !e.hasExitProcess)
        .map((e) => ({
          userId: e.id,
          name: e.name,
          empCode: e.empCode,
          email: e.email,
          roleLabel: e.roleLabel,
        })),
    [allCards],
  );

  const loadUsers = useCallback(async (options?: { force?: boolean }) => {
    const force = options?.force ?? false;
    const token = localStorage.getItem("token");
    if (!token) {
      setListLoading(false);
      setListError("Not signed in.");
      setUserRows([]);
      return;
    }

    const cached = readManageOrgUsersCache(organizationIdNum);
    if (cached && !force) {
      setUserRows(dedupeOrgUserRows(cached));
      setListError(null);
      setListLoading(false);
      if (!shouldRefreshManageOrgUsersCache(organizationIdNum)) {
        return;
      }
    }

    if (force) {
      clearManageOrgUsersCache(organizationIdNum);
    }

    setListError(null);
    if (!cached || force) {
      setListLoading(true);
    }
    try {
      const rows = await getAllOrgUsers(token);
      const deduped = dedupeOrgUserRows(rows);
      setUserRows(deduped);
      writeManageOrgUsersCache(organizationIdNum, deduped);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Failed to load users");
      if (!cached) {
        setUserRows([]);
      }
    } finally {
      setListLoading(false);
    }
  }, [organizationIdNum]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      await Promise.resolve();
      if (cancelled) return;
      await loadUsers();
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [loadUsers]);

  useEffect(() => {
    function onDoc(e: MouseEvent | TouchEvent) {
      if (!menuUserId) return;
      const t = e.target as HTMLElement;
      if (t.closest("[data-employee-menu]") || t.closest("[data-employee-menu-sheet]")) {
        return;
      }
      setMenuUserId(null);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
    };
  }, [menuUserId]);

  useEffect(() => {
    if (!roleRow || !organizationIdNum || Number.isNaN(organizationIdNum)) {
      const t = window.setTimeout(() => setRoleOptions([]), 0);
      return () => window.clearTimeout(t);
    }
    const currentRoleId = roleRow.role_id;
    let cancelled = false;
    async function loadRoles() {
      const token = localStorage.getItem("token");
      if (!token) return;
      setRoleLoading(true);
      setRoleError(null);
      try {
        const list = await getOrganizationRoles(token, organizationIdNum);
        if (cancelled) return;
        setRoleOptions(list);
        const current = String(currentRoleId ?? "");
        const firstOther = list.find((r) => String(r.id) !== current);
        setRoleSelectId(firstOther ? String(firstOther.id) : current);
      } catch (err) {
        if (!cancelled) setRoleError(err instanceof Error ? err.message : "Failed to load roles");
      } finally {
        if (!cancelled) setRoleLoading(false);
      }
    }
    void loadRoles();
    return () => {
      cancelled = true;
    };
  }, [roleRow, organizationIdNum]);

  const baseList = useMemo(() => {
    if (tab === "exit_process") {
      return allCards.filter((e) => e.isActive && e.hasExitProcess);
    }
    if (tab === "inactive") {
      return allCards.filter((e) => !e.isActive);
    }
    return allCards.filter(
      (e) => e.isActive && !e.hasExitProcess && e.rosterTier === tab,
    );
  }, [allCards, tab]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.roleLabel.toLowerCase().includes(q) ||
        e.empCode.toLowerCase().includes(q) ||
        e.memberSince.toLowerCase().includes(q),
    );
  }, [baseList, search]);

  const rosterStats = useMemo(() => {
    const activeCount = allCards.filter((e) => e.isActive).length;
    const inactiveCount = allCards.filter((e) => !e.isActive).length;
    const employeeCount = allCards.filter(
      (e) => e.isActive && !e.hasExitProcess && e.rosterTier === "employees",
    ).length;
    const managementCount = allCards.filter(
      (e) => e.isActive && !e.hasExitProcess && e.rosterTier === "management",
    ).length;
    return { activeCount, inactiveCount, employeeCount, managementCount };
  }, [allCards]);

  const navigateToSyncConnection = useCallback(
    (employeeUserId?: string) => {
      const orgId = String(orgIdParam ?? "");
      if (!orgId) return;
      const base = getSyncConnectionBase(pathname, orgId);
      router.push(
        employeeUserId
          ? `${base}?user_id=${encodeURIComponent(employeeUserId)}`
          : base,
      );
    },
    [orgIdParam, pathname, router],
  );

  const activeFilterLabel = search.trim() || null;

  function openEditModal(row: OrgUserRow) {
    setEditError(null);
    setEditRow(row);
    setEditName(String(row.user_name ?? ""));
    setEditEmail(String(row.user_email ?? ""));

    setEditPhone(
      row.user_phone != null && String(row.user_phone).trim() !== ""
        ? String(row.user_phone)
        : "",
    );
    setEditPassword("");
    setEditConfirm("");
  }

  function openRoleModal(row: OrgUserRow) {
    setRoleError(null);
    setRoleRow(row);
    setRoleSelectId("");
  }

  function openScheduleLeaveModal(row: OrgUserRow) {
    setScheduleLeaveRow(row);
    setScheduleLeaveSuccess(null);
  }

  function openDocumentsModal(row: OrgUserRow) {
    setDocumentsRow(row);
    setDocFiles({});
    setDocumentsError(null);
    setDocumentsSuccess(null);
  }

  function openAssignAssetsModal(row: OrgUserRow) {
    setAssetsRow(row);
    setAssetsSuccess(null);
  }

  async function submitEmployeeDocuments(e: React.FormEvent) {
    e.preventDefault();
    setDocumentsError(null);
    setDocumentsSuccess(null);

    if (!documentsRow?.id) {
      setDocumentsError("Invalid employee.");
      return;
    }
    if (!organizationIdNum || Number.isNaN(organizationIdNum)) {
      setDocumentsError("Invalid organization.");
      return;
    }

    const missing = EMPLOYEE_DOC_FIELDS.filter((s) => !docFiles[s.field]);
    if (missing.length > 0) {
      setDocumentsError(
        `Please attach all required documents (${missing.map((m) => m.label).join(", ")}).`,
      );
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setDocumentsError("Not signed in.");
      return;
    }

    setDocumentsSaving(true);
    try {
      await uploadEmployeeDocuments(token, {
        org_id: organizationIdNum,
        employee_user_id: documentsRow.id,
        files: docFiles as Record<EmployeeOnboardingDocumentField, File>,
      });
      setDocumentsSuccess("Documents uploaded successfully.");
      setDocFiles({});
    } catch (err) {
      setDocumentsError(err instanceof Error ? err.message : "Document upload failed.");
    } finally {
      setDocumentsSaving(false);
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editRow?.id) return;
    setEditError(null);
    if (editPassword) {
      if (editPassword.length < PASSWORD_MIN) {
        setEditError(`Password must be at least ${PASSWORD_MIN} characters.`);
        return;
      }
      if (editPassword !== editConfirm) {
        setEditError("Passwords do not match.");
        return;
      }
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setEditError("Not signed in.");
      return;
    }
    if (Number.isNaN(organizationIdNum)) {
      setEditError("Invalid organization.");
      return;
    }
    setEditSaving(true);
    try {
      await updateUserDetails(token, {
        user_id: editRow.id,
        org_id: organizationIdNum,
        name: editName.trim(),
        email: editEmail.trim(),
        phone: editPhone.trim(),
        ...(editPassword ? { password: editPassword } : {}),
      });
      setEditRow(null);
      setMenuUserId(null);
      await loadUsers({ force: true });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setEditSaving(false);
    }
  }

  async function submitRoleChange(e: React.FormEvent) {
    e.preventDefault();
    if (!roleRow?.id || !roleSelectId || Number.isNaN(organizationIdNum)) {
      setRoleError("Missing data.");
      return;
    }
    const newId = Number(roleSelectId);
    const oldRoleId = Number(roleRow.role_id);
    if (newId === oldRoleId) {
      setRoleError("Choose a different role.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setRoleError("Not signed in.");
      return;
    }
    const previousParam =
      viewerRole === "hr"
        ? Number(roleRow.user_role_assignment_id ?? roleRow.role_id)
        : oldRoleId;

    if (Number.isNaN(previousParam)) {
      setRoleError("Could not resolve current role for update.");
      return;
    }

    setRoleSaving(true);
    setRoleError(null);
    try {
      await updateUserRoleAssignment(token, {
        user_id: roleRow.id,
        organization_id: organizationIdNum,
        new_role_id: newId,
        previous_role_id: previousParam,
      });
      setRoleRow(null);
      setMenuUserId(null);
      await loadUsers({ force: true });
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : "Role update failed.");
    } finally {
      setRoleSaving(false);
    }
  }

  const tabOptions = [
    { id: "employees" as const, label: "Employees" },
    { id: "management" as const, label: "Management" },
    // { id: "exit_process" as const, label: "Exit process" },
    { id: "inactive" as const, label: "Inactive" },
  ] as const;

  const tabSubtitle =
    tab === "employees"
      ? "Employee roster"
      : tab === "management"
        ? "Management roster"
        : tab === "exit_process"
          ? "Members with an active exit workflow"
          : "Former members (left or terminated)";

  const activeMenuContext = useMemo(() => {
    if (!menuUserId) return null;
    const emp = filtered.find((e) => e.id === menuUserId);
    const row = findRow(userRows, menuUserId);
    if (!emp || !row) return null;
    const isInactiveTab = tab === "inactive";
    const isExitProcessTab = tab === "exit_process";
    return {
      emp,
      row,
      isReadOnlyRosterTab: isInactiveTab || isExitProcessTab,
    };
  }, [menuUserId, filtered, userRows, tab]);

  const closeEmployeeMenu = useCallback(() => {
    setMenuUserId(null);
  }, []);

  function renderCard(emp: EmployeeCard) {
    const row = findRow(userRows, emp.id);
    const menuOpen = menuUserId === emp.id;
    const exitDetailLine =
      emp.exitActionLabel || emp.exitStatusLabel
        ? [emp.exitActionLabel, emp.exitStatusLabel].filter(Boolean).join(" · ")
        : null;
    const key = row?.org_member_id != null ? `member-${String(row.org_member_id)}` : `user-${emp.id}`;
    return (
      <article
        key={key}
        className={`group relative flex flex-col border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
          menuOpen ? "z-[100] border-[#008CD3]/40" : "border-slate-200 hover:border-[#008CD3]/30 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
        }`}
      >
        <span className={`absolute inset-x-0 top-0 h-[2px] ${emp.isActive ? (tab === "exit_process" ? "bg-amber-400" : "bg-[#008CD3]") : "bg-rose-400"} opacity-0 transition group-hover:opacity-100`} aria-hidden />
        <div className="flex items-start gap-3 p-4">
          <EmployeeAvatar emp={emp} size="lg" onZoom={openPhotoZoom} />
          <div className="min-w-0 flex-1">
            <Link href={profileHref(emp.id)} className="block truncate text-[15px] font-semibold text-slate-900 hover:text-[#0077B6]">
              {emp.name}
            </Link>
            <p className="truncate font-mono text-[11.5px] text-slate-500">{emp.empCode}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {roleChip(emp)}
              {statusPill(emp)}
            </div>
          </div>
          {menuButton(emp, row, "right")}
        </div>

        <dl className="mx-4 space-y-2 border-t border-slate-100 py-3 text-[12.5px]">
          <div className="flex min-w-0 items-center gap-2">
            <dt className="sr-only">Email</dt>
            <AtSign className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
            <dd className="min-w-0 truncate">
              {hasEmail(emp) ? (
                <a href={`mailto:${emp.email}`} className="text-slate-700 hover:text-[#0077B6] hover:underline">{emp.email}</a>
              ) : <span className="text-slate-400">No email</span>}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Phone</dt>
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
            <dd className="truncate">
              {hasPhone(emp) ? (
                <a href={`tel:${telDigits(emp)}`} className="text-slate-700 hover:text-emerald-700 hover:underline">{emp.phone}</a>
              ) : <span className="text-slate-400">No phone</span>}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Member since</dt>
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
            <dd className="text-slate-500">Joined <span className="font-medium text-slate-700">{emp.memberSince}</span></dd>
          </div>
          {isReadOnlyRosterTab && exitDetailLine ? (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Exit</dt>
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden />
              <dd className="truncate text-slate-600">Exit: {exitDetailLine}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-auto grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 text-[12.5px] font-medium">
          <Link href={profileHref(emp.id)} className="flex items-center justify-center gap-1.5 py-2.5 text-slate-600 transition hover:bg-sky-50 hover:text-[#0077B6]">
            <Eye className="h-4 w-4" aria-hidden /> Profile
          </Link>
          <Link href={getEmployeeAttendanceHref(String(orgIdParam ?? ""), emp.id)} className="flex items-center justify-center gap-1.5 py-2.5 text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700">
            <CalendarCheck className="h-4 w-4" aria-hidden /> Attendance
          </Link>
          <button type="button" onClick={() => navigateToSyncConnection(emp.id)} className="flex items-center justify-center gap-1.5 py-2.5 text-slate-600 transition hover:bg-sky-50 hover:text-[#0077B6]">
            <MessageCircle className="h-4 w-4" aria-hidden /> Message
          </button>
        </div>
      </article>
    );
  }

  const banners: { key: string; message: string | null; clear: () => void }[] = [
    { key: "leave", message: scheduleLeaveSuccess, clear: () => setScheduleLeaveSuccess(null) },
    { key: "assets", message: assetsSuccess, clear: () => setAssetsSuccess(null) },
    { key: "assign-reg", message: assignRegTokensSuccess, clear: () => setAssignRegTokensSuccess(null) },
    { key: "update-reg", message: updateRegTokensSuccess, clear: () => setUpdateRegTokensSuccess(null) },
  ];

  const tabCount = (id: EmployeeTier) =>
    id === "employees"
      ? rosterStats.employeeCount
      : id === "management"
        ? rosterStats.managementCount
        : rosterStats.inactiveCount;

  const switchTab = (id: EmployeeTier) => {
    setTab(id);
    setSearch("");
    setMenuUserId(null);
  };

  const regTokensDisabled = listLoading || !!listError || activeEmployeesForRegTokens.length === 0;
  const orgBase = `/dashboard/${String(orgIdParam ?? "")}`;
  const profileHref = (id: string) =>
    `${orgBase}/organization-employees/manage-employees/get-employee?user_id=${encodeURIComponent(id)}`;

  const kpis: { id: EmployeeTier | null; label: string; value: number; hint: string; icon: ReactNode; tone: string }[] = [
    { id: null, label: "Total members", value: allCards.length, hint: "Everyone in the organization", icon: <Users className="h-5 w-5" aria-hidden />, tone: "bg-sky-50 text-sky-600" },
    { id: "employees", label: "Employees", value: rosterStats.employeeCount, hint: "Active staff roster", icon: <UserCheck className="h-5 w-5" aria-hidden />, tone: "bg-emerald-50 text-emerald-600" },
    { id: "management", label: "Management", value: rosterStats.managementCount, hint: "Admins, HR, managers & leads", icon: <Shield className="h-5 w-5" aria-hidden />, tone: "bg-violet-50 text-violet-600" },
    { id: "inactive", label: "Inactive", value: rosterStats.inactiveCount, hint: "Left or deactivated members", icon: <UserX className="h-5 w-5" aria-hidden />, tone: "bg-rose-50 text-rose-600" },
  ];

  const relatedLinks = [
    { href: `${orgBase}/organization-employees/employee-onboarding`, label: "New hires", icon: <UserPlus className="h-4 w-4" aria-hidden /> },
    { href: `${orgBase}/organization-employees/manage-employee-leaves`, label: "Employee leaves", icon: <CalendarDays className="h-4 w-4" aria-hidden /> },
    { href: `${orgBase}/organization-employees/manage-teams`, label: "Teams", icon: <UsersRound className="h-4 w-4" aria-hidden /> },
    { href: `${orgBase}/attendance-management/manage-attendance`, label: "Attendance", icon: <CalendarCheck className="h-4 w-4" aria-hidden /> },
  ];

  const isReadOnlyRosterTab = tab === "inactive" || tab === "exit_process";

  const renderMenu = (emp: EmployeeCard, row: OrgUserRow | undefined, align: "right" | "table") =>
    menuUserId === emp.id && row ? (
      <div
        role="menu"
        className={`absolute right-0 z-[10001] hidden min-w-[13rem] border border-slate-200 bg-white py-1 shadow-[0_12px_32px_rgba(15,23,42,0.14)] lg:block ${align === "table" ? "top-full mt-1" : "top-full mt-1"}`}
      >
        <EmployeeActionsMenuList
          orgIdParam={orgIdParam}
          emp={emp}
          row={row}
          isReadOnlyRosterTab={isReadOnlyRosterTab}
          variant="dropdown"
          onClose={closeEmployeeMenu}
          onEdit={openEditModal}
          onRole={openRoleModal}
          onDocuments={openDocumentsModal}
          onScheduleLeave={openScheduleLeaveModal}
          onAssignAssets={openAssignAssetsModal}
        />
      </div>
    ) : null;

  const menuButton = (emp: EmployeeCard, row: OrgUserRow | undefined, align: "right" | "table") => (
    <div className="relative" data-employee-menu>
      <button
        type="button"
        onClick={() => setMenuUserId(menuUserId === emp.id ? null : emp.id)}
        className={`flex h-8 w-8 items-center justify-center border transition ${
          menuUserId === emp.id
            ? "border-[#008CD3]/40 bg-sky-50 text-[#008CD3]"
            : "border-transparent text-slate-400 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-700"
        }`}
        aria-expanded={menuUserId === emp.id}
        aria-haspopup="menu"
        aria-label={`More actions for ${emp.name}`}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </button>
      {renderMenu(emp, row, align)}
    </div>
  );

  const statusPill = (emp: EmployeeCard) =>
    tab === "exit_process" ? (
      <span className="inline-flex items-center gap-1.5 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Exit process
      </span>
    ) : emp.isActive ? (
      <span className="inline-flex items-center gap-1.5 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Active
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />Inactive
      </span>
    );

  const roleChip = (emp: EmployeeCard) => (
    <span className="inline-flex items-center bg-sky-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0077B6] ring-1 ring-inset ring-sky-200">
      {emp.roleLabel}
    </span>
  );

  const hasEmail = (emp: EmployeeCard) => Boolean(emp.email && emp.email !== "—");
  const telDigits = (emp: EmployeeCard) => emp.phone.replace(/[^\d+]/g, "");
  const hasPhone = (emp: EmployeeCard) => emp.phone !== "—" && telDigits(emp).length >= 6;

  return (
    <div className="relative min-h-full space-y-6 pb-6">
      {banners.map((b) =>
        b.message ? (
          <div key={b.key} className={successBannerCls()}>
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="flex-1">{b.message}</span>
            <button type="button" onClick={b.clear} className="shrink-0 p-1 text-emerald-700 hover:bg-emerald-100" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null,
      )}

      {listError ? (
        <div className={errorBannerCls()}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <span>{listError}</span>
            <button
              type="button"
              onClick={() => void loadUsers({ force: true })}
              className="border border-rose-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Retry
            </button>
          </div>
        </div>
      ) : null}

      {/* Page header */}
      <section className="border border-slate-200 bg-white">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-slate-900 text-white">
              <Users className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Employee management</p>
              <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">Team members</h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                View, contact and manage everyone in your organization — profiles, roles, documents, leave and assets.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadUsers({ force: true })}
              disabled={listLoading}
              className="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${listLoading ? "animate-spin" : ""}`} aria-hidden />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setUpdateRegTokensOpen(true)}
              disabled={regTokensDisabled}
              className="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
            >
              <Pencil className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Update regularization</span>
              <span className="sm:hidden">Update tokens</span>
            </button>
            <button
              type="button"
              onClick={() => setAssignRegTokensOpen(true)}
              disabled={regTokensDisabled}
              className="inline-flex h-10 items-center gap-2 bg-[#008CD3] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#0077B6] disabled:opacity-50"
            >
              <CalendarClock className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Assign regularization tokens</span>
              <span className="sm:hidden">Assign tokens</span>
            </button>
          </div>
        </div>
        {/* Related pages */}
        <nav className="flex gap-0 overflow-x-auto border-t border-slate-200 [scrollbar-width:none]" aria-label="Related pages">
          <span className="hidden shrink-0 items-center px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:flex">
            Jump to
          </span>
          {relatedLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="group inline-flex shrink-0 items-center gap-2 border-l border-slate-200 px-4 py-3 text-[13px] font-medium text-slate-600 transition first:border-l-0 hover:bg-sky-50/60 hover:text-[#0077B6] sm:first:border-l"
            >
              <span className="text-slate-400 group-hover:text-[#008CD3]">{l.icon}</span>
              {l.label}
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#008CD3]" aria-hidden />
            </Link>
          ))}
        </nav>
      </section>

      {/* KPI cards — click to open that roster */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => {
          const active = k.id != null && tab === k.id;
          const Comp = k.id ? "button" : "div";
          return (
            <Comp
              key={k.label}
              {...(k.id ? { type: "button" as const, onClick: () => switchTab(k.id as EmployeeTier) } : {})}
              className={`relative flex items-start gap-3 border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
                active
                  ? "border-[#008CD3]/50 ring-1 ring-[#008CD3]/20"
                  : k.id
                    ? "border-slate-200/80 hover:border-[#008CD3]/30 hover:shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
                    : "border-slate-200/80"
              }`}
            >
              {active ? <span className="absolute inset-x-0 top-0 h-[2px] bg-[#008CD3]" aria-hidden /> : null}
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${k.tone}`}>{k.icon}</span>
              <span className="min-w-0">
                <span className="block text-[12px] font-medium uppercase tracking-wide text-slate-500">{k.label}</span>
                <span className="mt-1 block text-2xl font-semibold tabular-nums text-slate-900">{listLoading ? "…" : k.value}</span>
                <span className="mt-0.5 block truncate text-[12px] text-slate-500">{k.hint}</span>
              </span>
            </Comp>
          );
        })}
      </div>

      {/* Roster */}
      <section className="border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Toolbar: tabs + search + view */}
        <div className="border-b border-slate-200 bg-white">
          <div className="flex flex-col gap-3 px-4 pt-3 sm:px-5 lg:flex-row lg:items-end lg:justify-between lg:pt-0">
            <div className="-mx-4 flex overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0" role="tablist" aria-label="Roster">
              {tabOptions.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchTab(t.id)}
                    className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[13.5px] font-semibold transition lg:py-4 ${
                      active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {t.label}
                    <span
                      className={`inline-flex min-w-[1.5rem] items-center justify-center px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        active ? "bg-[#008CD3] text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {listLoading ? "…" : tabCount(t.id)}
                    </span>
                    {active ? <span className="absolute inset-x-3 -bottom-px h-[2px] bg-[#008CD3]" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pb-3 lg:py-2.5">
              <div className="relative min-w-0 flex-1 lg:w-80 lg:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, code, email, role…"
                  disabled={listLoading || !!listError}
                  className="h-10 w-full border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#008CD3] focus:bg-white focus:ring-2 focus:ring-[#008CD3]/15 disabled:opacity-60"
                />
              </div>
              <div className="hidden shrink-0 border border-slate-200 p-0.5 lg:flex" role="group" aria-label="Layout">
                {(["grid", "table"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => changeView(v)}
                    aria-pressed={view === v}
                    title={v === "grid" ? "Card view" : "Table view"}
                    className={`flex h-8 w-8 items-center justify-center transition ${
                      view === v ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    {v === "grid" ? <LayoutGrid className="h-4 w-4" aria-hidden /> : <List className="h-4 w-4" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Result summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:px-5">
          <p className="text-[12.5px] text-slate-500">
            <span className="font-semibold text-slate-900">{listLoading ? "…" : filtered.length}</span>{" "}
            {tabSubtitle.toLowerCase()} member{filtered.length === 1 ? "" : "s"}
            {activeFilterLabel ? <> matching <span className="font-medium text-slate-800">“{activeFilterLabel}”</span></> : null}
          </p>
          {activeFilterLabel ? (
            <button type="button" onClick={() => setSearch("")} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#008CD3] hover:underline">
              <X className="h-3.5 w-3.5" aria-hidden /> Clear search
            </button>
          ) : null}
        </div>

        <div className="p-4 sm:p-5">
          {listLoading ? (
            <ManageEmployeesGridSkeleton />
          ) : filtered.length === 0 ? (
            !listError ? (
              <div className="border border-dashed border-slate-200 px-6 py-14 text-center">
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center bg-slate-100 text-slate-400">
                  <Users className="h-6 w-6" aria-hidden />
                </span>
                <p className="text-[15px] font-semibold text-slate-800">
                  {tab === "inactive"
                    ? `No inactive members${search.trim() ? " match your search" : ""}.`
                    : `No members in this tab${search.trim() ? " match your search" : ""}.`}
                </p>
                <p className="mt-1 text-[13px] text-slate-500">Try another tab or clear your search.</p>
                {search.trim() ? (
                  <button type="button" onClick={() => setSearch("")} className="mt-4 inline-flex h-9 items-center gap-2 border border-slate-300 px-3.5 text-[13px] font-medium text-slate-700 hover:border-slate-900">
                    Clear search
                  </button>
                ) : null}
              </div>
            ) : null
          ) : view === "table" ? (
            <>
              {/* Table view (desktop) */}
              <div className="hidden border border-slate-200 lg:block">
                <table className="w-full table-fixed text-left text-[13px]">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    <tr>
                      <th className="w-[30%] px-4 py-3">Member</th>
                      <th className="w-[13%] px-4 py-3">Role</th>
                      <th className="w-[27%] px-4 py-3">Contact</th>
                      <th className="w-[12%] px-4 py-3">Joined</th>
                      <th className="w-[10%] px-4 py-3">Status</th>
                      <th className="w-[8%] px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((emp) => {
                      const row = findRow(userRows, emp.id);
                      return (
                        <tr key={row?.org_member_id != null ? `m-${row.org_member_id}` : `u-${emp.id}`} className={`transition hover:bg-sky-50/40 ${menuUserId === emp.id ? "bg-sky-50/40" : ""}`}>
                          <td className="px-4 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <EmployeeAvatar emp={emp} size="md" onZoom={openPhotoZoom} />
                              <div className="min-w-0">
                                <Link href={profileHref(emp.id)} className="block truncate font-semibold text-slate-900 hover:text-[#0077B6]">{emp.name}</Link>
                                <p className="truncate font-mono text-[11.5px] text-slate-500">{emp.empCode}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">{roleChip(emp)}</td>
                          <td className="px-4 py-3">
                            {hasEmail(emp) ? (
                              <a href={`mailto:${emp.email}`} className="flex items-center gap-1.5 truncate text-slate-700 hover:text-[#0077B6]">
                                <AtSign className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden /><span className="truncate">{emp.email}</span>
                              </a>
                            ) : <span className="text-slate-400">No email</span>}
                            {hasPhone(emp) ? (
                              <a href={`tel:${telDigits(emp)}`} className="mt-0.5 flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-emerald-700">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />{emp.phone}
                              </a>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{emp.memberSince}</td>
                          <td className="px-4 py-3">{statusPill(emp)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-0.5">
                              <Link href={getEmployeeAttendanceHref(String(orgIdParam ?? ""), emp.id)} className="flex h-8 w-8 items-center justify-center text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600" title="Attendance" aria-label={`${emp.name} attendance`}>
                                <CalendarCheck className="h-4 w-4" aria-hidden />
                              </Link>
                              <button type="button" onClick={() => navigateToSyncConnection(emp.id)} className="flex h-8 w-8 items-center justify-center text-slate-400 transition hover:bg-sky-50 hover:text-[#008CD3]" title="Message" aria-label={`Message ${emp.name}`}>
                                <MessageCircle className="h-4 w-4" aria-hidden />
                              </button>
                              {menuButton(emp, row, "table")}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Below lg the table falls back to cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
                {filtered.map((emp) => renderCard(emp))}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((emp) => renderCard(emp))}
            </div>
          )}
        </div>
      </section>

      {/* Edit user modal */}
      {editRow && (
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            aria-label="Close"
            onClick={() => !editSaving && setEditRow(null)}
          />
          <div className={zohoModalShellCls()}>
            <div className="mb-4 flex items-start justify-between gap-2">
              <h2 id="edit-user-title" className="text-[16px] font-semibold text-[#1F2937]">
                Edit user
              </h2>
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditRow(null)}
                className=" p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {editError && (
              <div className="mb-3 border border-[#F5C6C2] bg-[#FCE8E6] px-3 py-2 text-[13px] text-[#1F2937]">
                {editError}
              </div>
            )}
            <form onSubmit={submitEdit} className="space-y-3">
              <div>
                <label className={labelCls()}>Name</label>
                <input
                  className={inputCls()}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={labelCls()}>Email</label>
                <input
                  type="email"
                  className={inputCls()}
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={labelCls()}>Phone</label>
                <input
                  type="tel"
                  className={inputCls()}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls()}>
                  New password (optional)
                </label>
                <input
                  type="password"
                  className={inputCls()}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder={`Leave blank to keep · min ${PASSWORD_MIN} if set`}
                  autoComplete="new-password"
                />
              </div>
              {editPassword ? (
                <div>
                  <label className={labelCls()}>
                    Confirm password
                  </label>
                  <input
                    type="password"
                    className={inputCls()}
                    value={editConfirm}
                    onChange={(e) => setEditConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => setEditRow(null)}
                  className={btnGhostCls()}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className={btnBrandCls()}
                >
                  {editSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update role modal */}
      {roleRow && (
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            aria-label="Close"
            onClick={() => !roleSaving && setRoleRow(null)}
          />
          <div className={zohoModalShellCls()}>
            <div className="mb-4 flex items-start justify-between gap-2">
              <h2 id="role-modal-title" className="text-[16px] font-semibold text-[#1F2937]">
                Update role
              </h2>
              <button
                type="button"
                disabled={roleSaving}
                onClick={() => setRoleRow(null)}
                className=" p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-[13px] text-[#6B7280]">
              <span className="font-medium text-[#1F2937]">{roleRow.user_name}</span> — current:{" "}
              {formatRoleLabel(roleRow.role_name ?? roleRow.user_role_name)}
            </p>
            {roleError && (
              <div className="mb-3 border border-[#F5C6C2] bg-[#FCE8E6] px-3 py-2 text-[13px] text-[#1F2937]">
                {roleError}
              </div>
            )}
            <form onSubmit={submitRoleChange} className="space-y-4">
              {roleLoading ? (
                <div className="flex items-center gap-2 text-[13px] text-[#6B7280]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#008CD3]" aria-hidden />
                  Loading roles…
                </div>
              ) : (
                <div>
                  <label className={labelCls()}>New role</label>
                  <select
                    className={inputCls()}
                    value={roleSelectId}
                    onChange={(e) => setRoleSelectId(e.target.value)}
                    required
                    disabled={roleOptions.length === 0}
                  >
                    {roleOptions.length === 0 ? (
                      <option value="">No roles</option>
                    ) : (
                      roleOptions.map((r) => (
                        <option key={String(r.id)} value={String(r.id)}>
                          {(r.role_name ?? "Role").replace(/\b\w/g, (c) => c.toUpperCase())}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={roleSaving}
                  onClick={() => setRoleRow(null)}
                  className={btnGhostCls()}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roleSaving || roleLoading || roleOptions.length === 0}
                  className={btnBrandCls()}
                >
                  {roleSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Update role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add documents modal */}
      {documentsRow && (
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="documents-modal-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            aria-label="Close"
            onClick={() => !documentsSaving && setDocumentsRow(null)}
          />
          <div className={zohoModalShellCls(true)}>
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 id="documents-modal-title" className="text-[16px] font-semibold text-[#1F2937]">
                  Add documents
                </h2>
                <p className="mt-0.5 text-[13px] text-[#6B7280]">
                  Upload KYC files for{" "}
                  <span className="font-medium text-[#1F2937]">{documentsRow.user_name}</span>. Each file
                  must be PNG, JPG, or PDF and under 5 MB.
                </p>
              </div>
              <button
                type="button"
                disabled={documentsSaving}
                onClick={() => setDocumentsRow(null)}
                className=" p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] disabled:opacity-50"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {documentsError ? (
              <div className="mb-3 flex items-start gap-2 border border-[#F5C6C2] bg-[#FCE8E6] px-3 py-2 text-[13px] text-[#1F2937]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{documentsError}</span>
              </div>
            ) : null}
            {documentsSuccess ? (
              <div className="mb-3 flex items-start gap-2 border border-[#A8DAB5] bg-[#E6F4EA] px-3 py-2 text-[13px] text-[#1F2937]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{documentsSuccess}</span>
              </div>
            ) : null}

            <form onSubmit={(e) => void submitEmployeeDocuments(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {EMPLOYEE_DOC_FIELDS.map(({ field, label, hint }) => (
                  <div key={field} className={field === "user_image" ? "sm:col-span-2" : ""}>
                    <label htmlFor={`manage-doc-${field}`} className={docLabelCls()}>
                      {label} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id={`manage-doc-${field}`}
                      name={field}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,application/pdf"
                      className={docFileInputCls()}
                      disabled={documentsSaving}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        setDocFiles((prev) => {
                          const next = { ...prev };
                          if (f) next[field] = f;
                          else delete next[field];
                          return next;
                        });
                      }}
                    />
                    <p className="mt-1 text-[12px] text-[#6B7280]">{hint}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#E4E7EC] pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={documentsSaving}
                  onClick={() => {
                    setDocFiles({});
                    setDocumentsError(null);
                  }}
                  className={`${btnGhostCls()} disabled:opacity-60`}
                >
                  Clear files
                </button>
                <button
                  type="button"
                  disabled={documentsSaving}
                  onClick={() => setDocumentsRow(null)}
                  className={`${btnGhostCls()} disabled:opacity-60`}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={documentsSaving}
                  className={btnBrandCls()}
                >
                  {documentsSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  <Upload className="h-4 w-4" aria-hidden />
                  Upload documents
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ProfilePhotoZoomModal
        open={photoZoom != null}
        imageUrl={photoZoom?.imageUrl ?? ""}
        alt={photoZoom?.alt ?? ""}
        onClose={() => setPhotoZoom(null)}
      />

      {activeMenuContext ? (
        <MobileEmployeeMenuSheet
          emp={activeMenuContext.emp}
          onClose={closeEmployeeMenu}
        >
          <EmployeeActionsMenuList
            orgIdParam={orgIdParam}
            emp={activeMenuContext.emp}
            row={activeMenuContext.row}
            isReadOnlyRosterTab={activeMenuContext.isReadOnlyRosterTab}
            variant="sheet"
            onClose={closeEmployeeMenu}
            onEdit={openEditModal}
            onRole={openRoleModal}
            onDocuments={openDocumentsModal}
            onScheduleLeave={openScheduleLeaveModal}
            onAssignAssets={openAssignAssetsModal}
          />
        </MobileEmployeeMenuSheet>
      ) : null}

      <ScheduleEmployeeLeaveModal
        open={scheduleLeaveRow != null}
        orgId={organizationIdNum}
        orgIdParam={orgIdParam}
        employee={
          scheduleLeaveRow
            ? {
                userId: scheduleLeaveRow.id ?? "",
                userName: String(scheduleLeaveRow.user_name ?? "Employee"),
              }
            : null
        }
        onClose={() => setScheduleLeaveRow(null)}
        onSuccess={(message) => setScheduleLeaveSuccess(message)}
      />

      <AssignEmployeeAssetsModal
        open={assetsRow != null}
        orgId={organizationIdNum}
        employee={
          assetsRow
            ? {
                userId: assetsRow.id ?? "",
                userName: String(assetsRow.user_name ?? "Employee"),
              }
            : null
        }
        onClose={() => setAssetsRow(null)}
        onSuccess={(message) => setAssetsSuccess(message)}
      />

      <AssignRegularizationTokensModal
        open={assignRegTokensOpen}
        orgId={organizationIdNum}
        employees={activeEmployeesForRegTokens}
        onClose={() => setAssignRegTokensOpen(false)}
        onSuccess={(message) => setAssignRegTokensSuccess(message)}
      />

      <UpdateRegularizationTokensModal
        open={updateRegTokensOpen}
        orgId={organizationIdNum}
        employees={activeEmployeesForRegTokens}
        onClose={() => setUpdateRegTokensOpen(false)}
        onSuccess={(message) => setUpdateRegTokensSuccess(message)}
      />
    </div>
  );
}
