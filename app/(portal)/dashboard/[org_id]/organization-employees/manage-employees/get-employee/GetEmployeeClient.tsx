"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  FaAddressCard, FaArrowLeft, FaArrowRightFromBracket, FaArrowRightToBracket, FaArrowRotateRight, FaBriefcase, FaBuilding, FaBuildingColumns, FaCalendarCheck,
  FaCalendarDay, FaChartSimple, FaCheck, FaClock, FaClockRotateLeft, FaCopy, FaDownload, FaEnvelope, FaEye, FaFileArrowUp, FaFileLines, FaFingerprint, FaFolderOpen,
  FaHeart, FaHouse, FaIdBadge, FaImage, FaLaptop, FaListUl, FaLocationDot, FaMobileScreenButton, FaPen, FaPenToSquare, FaPhone, FaPlane, FaPlus, FaRegClock,
  FaRightFromBracket, FaShieldHalved, FaTrashCan, FaUserCheck, FaUserGroup, FaWifi, FaXmark,
} from "react-icons/fa6";
import { readOrganizationFeatureSnapshot } from "@/lib/orgFeatureAccess";
import { localYmdFromAttendanceValue } from "@/lib/attendanceDates";
import { fmtShiftTime } from "@/lib/employeePortal";
import {
  addUserAddress,
  createUserBackgroundVerification,
  deleteEmployeeDocuments,
  EMPLOYEE_ASSET_TYPES,
  getAllUserBackgroundVerifications,
  getManagementEmployeesPage,
  getSingleEmployee,
  getSingleEmployeeAsset,
  getSingleUserBackgroundVerification,
  returnEmployeeAssets,
  updateEmployeeAssetsBatch,
  updateEmployeeBackgroundVerificationStatus,
  updateEmployeeDocument,
  updateUserAddress,
  updateUserBackgroundVerification,
  uploadEmployeeAssetsBatch,
  uploadEmployeeDocuments,
  type BackgroundVerificationDetailRow,
  type BackgroundVerificationReferenceItem,
  type BackgroundVerificationStatus,
  type EmployeeAddressEntryPayload,
  type EmployeeAddressUpdateEntryPayload,
  type EmployeeAssetRow,
  type EmployeeOnboardingDocumentField,
  type SingleEmployeeData,
} from "@/services/adminUser";
import {
  fetchSingleUserAttendanceHistory,
  type AttendanceHistoryRow,
  type EmployeeAttendanceRow,
} from "@/services/attendanceHistory";
import ExportAttendanceHistoryModal from "@/components/portal-dashboard/attendance/ExportAttendanceHistoryModal";
import {
  buildMonthAttendanceView,
} from "@/lib/attendanceRules";
import {
  useAttendanceSheetCalculation,
} from "@/hooks/useAttendanceSheetCalculation";
import {
  resolveCalculatedStatusForRow,
} from "@/lib/attendanceMonthAnalytics";
import {
  createEmployeeBankInfo,
  updateEmployeeBankInfo,
} from "@/services/bankInfo";
import {
  assignIpToEmployee,
  assignUserToShift,
  getCompanyIPAddresses,
  getCompanyShifts,
  getUserShifts,
  unassignIpFromEmployee,
  unassignUserFromShift,
  type CompanyIpRow,
  type CompanyShiftRow,
} from "@/services/organizationSettings";
import {
  assignHandoverManager,
  buildEmployeeExitDetailHref,
  employeeExitCompleted,
  fetchEmployeeExitProcessById,
  fetchEmployeeExitProcesses,
  handoverDateTimeSqlNow,
  isInProgressExitStatus,
  isOpenExitStatus,
  isPendingExitStatus,
  pickRelevantEmployeeExitRow,
  returnAssetsCompleted,
  updateAssignedHandoverManager,
  type EmployeeExitHandoverQueryRow,
  type EmployeeExitProcessRow,
} from "@/services/employeeExit";
import {
  useManagementDashboardContext,
} from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import {
  clearEmployeeBgvCache,
  clearEmployeeDetailCache,
  clearEmployeeShiftsCache,
  clearManageOrgUsersCache,
  readEmployeeAttendanceCache,
  readEmployeeBgvCache,
  readEmployeeDetailCache,
  readEmployeeShiftsCache,
  shouldRefreshEmployeeAttendanceCache,
  shouldRefreshEmployeeBgvCache,
  shouldRefreshEmployeeDetailCache,
  shouldRefreshEmployeeShiftsCache,
  writeEmployeeAttendanceCache,
  writeEmployeeBgvCache,
  writeEmployeeDetailCache,
  writeEmployeeShiftsCache,
} from "@/lib/employeeManagementCache";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { HomeCard, HomeEmpty, HomeSkeleton, ProgressRing } from "@/components/portal-dashboard/employee-portal/homeUi";
import { HistoryHero, HistoryTiles, HistoryViewSwitch } from "@/components/portal-dashboard/employee-portal/historyUi";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssetPicture, isPdf } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import {
  TONE, type Tone, QUIET, MINI, MINI_RED, LINK, INPUT, TEXT, Fact, Row, Pill, AddTile, Notice, Loading, Field, FileField, PickList, AddressForm, BankFields,
  ReferenceFields, MonthCalendar, DayRecord, AttendanceRules, type ActivityItem,
} from "./employeeProfileUi";
import {
  asText, asNumber, formatDate, formatDateTime, formatLabel, formatWorkingDays, formatMonthYear, getEmployeeAttendanceHref, buildAddressSummary, type AddressDraft,
  makeAddressDraft, makeEmptyAddressDraft, copyAddressFieldValues, validateAddressDrafts, maskAccountNumber, type BankInfoForm, createEmptyBankForm,
  bankInfoFromUserInfo, hasEmployeeBankInfo, isValidIfscCode, EMPLOYEE_DOC_UPLOAD_FIELDS, MAX_ASSET_FILE_BYTES, type AssetDraftRow, createEmptyAssetDraft,
  assetRowIsEmpty, BGV_STATUS_OPTIONS, type ReferenceEditForm, createEmptyReferenceForm, documentLabel, refItemToEditForm, editFormToReferencePayload, isValidReferenceEmail,
  bgvPersonRoleLabel, bgvStatusLabel, canShowBgvVerifyButton, ipAssignmentIpId,
} from "./employeeProfileLib";

type View = "profile" | "attendance" | "work" | "files";

export default function GetEmployeeClient({ userId }: { userId: string }) {
  const params = useParams();
  const router = useRouter();
  const orgId = String(params?.org_id ?? "");
  const ctx = useManagementDashboardContext();
  const viewerRole = (ctx?.user?.user_role_name ?? "").trim().toLowerCase();
  const viewerCanManageExit = viewerRole === "admin" || viewerRole === "hr"
    || Boolean(readOrganizationFeatureSnapshot(String(orgId ?? ""))?.groups.some((g) => g.sub_features.some((f) => f.sub_feature_path === "employee-offboarding")));

  const cachedEmployeeDetail = readEmployeeDetailCache(orgId, userId);
  const cachedBgvReferences = readEmployeeBgvCache(orgId, userId);
  const cachedUserShifts = readEmployeeShiftsCache(orgId, userId);

  const [data, setData] = useState<SingleEmployeeData | null>(
    () => cachedEmployeeDetail?.data ?? null,
  );
  const [exitRow, setExitRow] = useState<EmployeeExitProcessRow | null>(
    () => cachedEmployeeDetail?.exitRow ?? null,
  );
  const [loading, setLoading] = useState(() => !cachedEmployeeDetail);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeMessage, setCompleteMessage] = useState(
    "Exit approved. Asset handovers are complete.",
  );
  const [completeBusy, setCompleteBusy] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [exitActionSuccess, setExitActionSuccess] = useState<string | null>(null);
  const [view, setView] = useState<View>("profile");
  const [copied, setCopied] = useState<string | null>(null);
  const employeesHref = `/dashboard/${orgId}/organization-employees/manage-employees`;
  const [photoZoom, setPhotoZoom] = useState<{
    imageUrl: string;
    alt: string;
  } | null>(null);

  const [addressEditing, setAddressEditing] = useState(false);
  const [addressAdding, setAddressAdding] = useState(false);
  const [addressDrafts, setAddressDrafts] = useState<AddressDraft[]>([]);
  const [sameAsPermanent, setSameAsPermanent] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSuccess, setAddressSuccess] = useState<string | null>(null);

  const [documentUploadOpen, setDocumentUploadOpen] = useState(false);
  const [documentUploadInitial, setDocumentUploadInitial] = useState(false);
  const [docFiles, setDocFiles] = useState<Partial<Record<EmployeeOnboardingDocumentField, File>>>({});
  const [documentUpdateTarget, setDocumentUpdateTarget] = useState<Record<string, unknown> | null>(
    null,
  );
  const [documentUpdateFile, setDocumentUpdateFile] = useState<File | null>(null);
  const [documentDeleteTarget, setDocumentDeleteTarget] = useState<Record<string, unknown> | null>(
    null,
  );
  const [documentSaving, setDocumentSaving] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [documentSuccess, setDocumentSuccess] = useState<string | null>(null);

  const [assetAddOpen, setAssetAddOpen] = useState(false);
  const [assetDraftRows, setAssetDraftRows] = useState<AssetDraftRow[]>([createEmptyAssetDraft()]);
  const [assetViewTarget, setAssetViewTarget] = useState<EmployeeAssetRow | null>(null);
  const [assetViewLoading, setAssetViewLoading] = useState(false);
  const [assetEditTarget, setAssetEditTarget] = useState<EmployeeAssetRow | null>(null);
  const [assetEditDraft, setAssetEditDraft] = useState({
    asset_name: "",
    asset_type: "other",
    asset_summary: "",
    handover_date_time: "",
    file: null as File | null,
  });
  const [assetStatusTarget, setAssetStatusTarget] = useState<Record<string, unknown> | null>(null);
  const [assetHandoverTarget, setAssetHandoverTarget] = useState<Record<string, unknown> | null>(
    null,
  );
  const [assetHandoverManagerId, setAssetHandoverManagerId] = useState("");
  const [assetHandoverRemarks, setAssetHandoverRemarks] = useState("");
  const [assetReturnTarget, setAssetReturnTarget] = useState<Record<string, unknown> | null>(null);
  const [assetManagers, setAssetManagers] = useState<{ id: string; name: string }[]>([]);
  const [assetManagersLoading, setAssetManagersLoading] = useState(false);
  const [exitDetailHandovers, setExitDetailHandovers] = useState<EmployeeExitHandoverQueryRow[]>(
    [],
  );
  const [assetSaving, setAssetSaving] = useState(false);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [assetSuccess, setAssetSuccess] = useState<string | null>(null);

  const [bgvReferences, setBgvReferences] = useState<BackgroundVerificationReferenceItem[]>(
    () => cachedBgvReferences ?? [],
  );
  const [bgvLoading, setBgvLoading] = useState(() => cachedBgvReferences == null);
  const [referenceAddOpen, setReferenceAddOpen] = useState(false);
  const [referenceAddForm, setReferenceAddForm] = useState<ReferenceEditForm>(createEmptyReferenceForm);
  const [referenceViewTarget, setReferenceViewTarget] = useState<BackgroundVerificationDetailRow | null>(
    null,
  );
  const [referenceViewLoading, setReferenceViewLoading] = useState(false);
  const [referenceEditTarget, setReferenceEditTarget] =
    useState<BackgroundVerificationReferenceItem | null>(null);
  const [referenceEditForm, setReferenceEditForm] = useState<ReferenceEditForm | null>(null);
  const [referenceVerifyTarget, setReferenceVerifyTarget] =
    useState<BackgroundVerificationReferenceItem | null>(null);
  const [referenceVerifyStatus, setReferenceVerifyStatus] =
    useState<BackgroundVerificationStatus>("in_progress");
  const [referenceVerifyNotes, setReferenceVerifyNotes] = useState("");
  const [referenceSaving, setReferenceSaving] = useState(false);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [referenceSuccess, setReferenceSuccess] = useState<string | null>(null);

  const [ipAssignOpen, setIpAssignOpen] = useState(false);
  const [companyIps, setCompanyIps] = useState<CompanyIpRow[]>([]);
  const [companyIpsLoading, setCompanyIpsLoading] = useState(false);
  const [selectedIpId, setSelectedIpId] = useState<string>("");
  const [ipUnassignTarget, setIpUnassignTarget] = useState<Record<string, unknown> | null>(null);
  const [ipSaving, setIpSaving] = useState(false);
  const [ipError, setIpError] = useState<string | null>(null);
  const [ipSuccess, setIpSuccess] = useState<string | null>(null);

  const [userShifts, setUserShifts] = useState<CompanyShiftRow[]>(() => cachedUserShifts ?? []);
  const [shiftsLoading, setShiftsLoading] = useState(() => cachedUserShifts == null);
  const [shiftAssignOpen, setShiftAssignOpen] = useState(false);
  const [companyShifts, setCompanyShifts] = useState<CompanyShiftRow[]>([]);
  const [companyShiftsLoading, setCompanyShiftsLoading] = useState(false);
  const [selectedShiftId, setSelectedShiftId] = useState<string>("");
  const [shiftUnassignTarget, setShiftUnassignTarget] = useState<CompanyShiftRow | null>(null);
  const [shiftSaving, setShiftSaving] = useState(false);
  const [shiftError, setShiftError] = useState<string | null>(null);
  const [shiftSuccess, setShiftSuccess] = useState<string | null>(null);

  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [bankFormMode, setBankFormMode] = useState<"add" | "edit">("add");
  const [bankForm, setBankForm] = useState<BankInfoForm>(createEmptyBankForm);
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [bankSuccess, setBankSuccess] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const [attendanceMonth, setAttendanceMonth] = useState(now.getMonth() + 1);
  const [attendanceYear, setAttendanceYear] = useState(now.getFullYear());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<number | null>(null);
  const cachedAttendance = readEmployeeAttendanceCache(
    orgId,
    userId,
    now.getFullYear(),
    now.getMonth() + 1,
    null,
  );
  const [attendanceRows, setAttendanceRows] = useState<AttendanceHistoryRow[]>(
    () => cachedAttendance ?? [],
  );
  const [attendanceLoading, setAttendanceLoading] = useState(() => cachedAttendance == null);
  const [attendanceRefreshing, setAttendanceRefreshing] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const openPhotoZoom = useCallback((imageUrl: string, alt: string) => {
    setPhotoZoom({ imageUrl, alt });
  }, []);

  const loadEmployee = useCallback(
    async (isRefresh = false) => {
      if (!orgId || !userId) {
        setError("Invalid organization or employee.");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("token");
      if (!token) {
        setError("Not signed in.");
        setLoading(false);
        return;
      }

      const cached = readEmployeeDetailCache(orgId, userId);
      if (cached && !isRefresh) {
        setData(cached.data);
        setExitRow(cached.exitRow);
        setError(null);
        setLoading(false);
        if (!shouldRefreshEmployeeDetailCache(orgId, userId)) {
          return;
        }
        setRefreshing(true);
      } else {
        if (isRefresh) {
          clearEmployeeDetailCache(orgId, userId);
          clearManageOrgUsersCache(orgId);
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
      }

      try {
        const [result, exitRes] = await Promise.all([
          getSingleEmployee(token, orgId, userId),
          fetchEmployeeExitProcesses(token, {
            org_id: orgId,
            employee_id: userId,
            limit: 10,
            sort: "desc",
            sort_by: "updated_at",
          }).catch(() => ({ data: [] as EmployeeExitProcessRow[] })),
        ]);
        const nextExitRow = pickRelevantEmployeeExitRow(exitRes.data ?? []);
        setData(result);
        setExitRow(nextExitRow);
        writeEmployeeDetailCache(orgId, userId, {
          data: result,
          exitRow: nextExitRow,
        });
      } catch (e) {
        if (!cached || isRefresh) {
          setData(null);
          setExitRow(null);
        }
        setError(e instanceof Error ? e.message : "Could not load employee details.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orgId, userId],
  );

  const loadAttendance = useCallback(
    async (isRefresh = false) => {
      if (!orgId || !userId) return;
      const token = localStorage.getItem("token");
      if (!token) {
        setAttendanceError("Not signed in.");
        return;
      }

      const cached = readEmployeeAttendanceCache(
        orgId,
        userId,
        attendanceYear,
        attendanceMonth,
        null,
      );
      if (cached && !isRefresh) {
        setAttendanceRows(cached);
        setAttendanceError(null);
        setAttendanceLoading(false);
        if (
          !shouldRefreshEmployeeAttendanceCache(
            orgId,
            userId,
            attendanceYear,
            attendanceMonth,
            null,
          )
        ) {
          return;
        }
        setAttendanceRefreshing(true);
      } else {
        if (isRefresh) setAttendanceRefreshing(true);
        else setAttendanceLoading(true);
        setAttendanceError(null);
      }

      try {
        const rows = await fetchSingleUserAttendanceHistory(token, orgId, userId, {
          month: attendanceMonth,
          year: attendanceYear,
        });
        setAttendanceRows(rows);
        writeEmployeeAttendanceCache(
          orgId,
          userId,
          attendanceYear,
          attendanceMonth,
          null,
          rows,
        );
      } catch (e) {
        if (!cached || isRefresh) {
          setAttendanceRows([]);
        }
        setAttendanceError(
          e instanceof Error ? e.message : "Could not load attendance history.",
        );
      } finally {
        setAttendanceLoading(false);
        setAttendanceRefreshing(false);
      }
    },
    [orgId, userId, attendanceMonth, attendanceYear],
  );

  useEffect(() => {
    void loadEmployee(false);
  }, [loadEmployee]);

  const loadBgvReferences = useCallback(async (isRefresh = false) => {
    if (!orgId || !userId) {
      setBgvReferences([]);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setBgvReferences([]);
      return;
    }

    const cached = readEmployeeBgvCache(orgId, userId);
    if (cached && !isRefresh) {
      setBgvReferences(cached);
      setBgvLoading(false);
      if (!shouldRefreshEmployeeBgvCache(orgId, userId)) {
        return;
      }
    } else {
      if (isRefresh) {
        clearEmployeeBgvCache(orgId, userId);
      }
      setBgvLoading(true);
    }

    try {
      const listResult = await getAllUserBackgroundVerifications(token, orgId, {
        employee_id: userId,
        is_ascending: "DESC",
      });
      const group = Array.isArray(listResult.data) ? listResult.data[0] : null;
      const references = group?.references ?? [];
      setBgvReferences(references);
      writeEmployeeBgvCache(orgId, userId, references);
    } catch {
      if (!cached || isRefresh) {
        setBgvReferences([]);
      }
    } finally {
      setBgvLoading(false);
    }
  }, [orgId, userId]);

  useEffect(() => {
    void loadBgvReferences();
  }, [loadBgvReferences]);

  const loadUserShifts = useCallback(async (isRefresh = false) => {
    if (!orgId || !userId) {
      setUserShifts([]);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setUserShifts([]);
      return;
    }

    const cached = readEmployeeShiftsCache(orgId, userId);
    if (cached && !isRefresh) {
      setUserShifts(cached);
      setShiftsLoading(false);
      if (!shouldRefreshEmployeeShiftsCache(orgId, userId)) {
        return;
      }
    } else {
      if (isRefresh) {
        clearEmployeeShiftsCache(orgId, userId);
      }
      setShiftsLoading(true);
    }

    try {
      const shifts = await getUserShifts(token, orgId, userId);
      setUserShifts(shifts);
      writeEmployeeShiftsCache(orgId, userId, shifts);
    } catch {
      if (!cached || isRefresh) {
        setUserShifts([]);
      }
    } finally {
      setShiftsLoading(false);
    }
  }, [orgId, userId]);

  useEffect(() => {
    void loadUserShifts();
  }, [loadUserShifts]);

  useEffect(() => {
    void loadAttendance(false);
  }, [loadAttendance]);

  useEffect(() => {
    if (!exitRow?.id || !orgId) {
      setExitDetailHandovers([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetchEmployeeExitProcessById(token, orgId, exitRow.id);
        if (!cancelled) {
          setExitDetailHandovers(res.data?.handover_queries ?? []);
        }
      } catch {
        if (!cancelled) setExitDetailHandovers([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [exitRow?.id, orgId]);

  const info = data?.user_info;
  const employeeName = asText(info?.user_name, "Employee");
  const employeeEmpCode = String(info?.emp_code ?? "").trim() || "—";

  const {
    analytics: sheetAnalytics,
    sheetReport,
    reload: reloadAttendanceSheet,
  } = useAttendanceSheetCalculation({
    orgId,
    employeeId: userId,
    month: attendanceMonth,
    year: attendanceYear,
    enabled: Boolean(orgId && userId),
  });

  const monthAttendance = sheetAnalytics?.monthAttendance;

  const hasOpenExit = exitRow != null && isOpenExitStatus(exitRow.application_status);
  const exitPending = exitRow != null && isPendingExitStatus(exitRow.application_status);
  const exitInProgress = exitRow != null && isInProgressExitStatus(exitRow.application_status);

  const exitDetailHref =
    exitRow != null
      ? buildEmployeeExitDetailHref(orgId, {
          exitProcessId: exitRow.id,
          teamId: exitRow.team_id,
        })
      : null;
  const exitActionsHref =
    exitRow != null
      ? buildEmployeeExitDetailHref(orgId, {
          exitProcessId: exitRow.id,
          teamId: exitRow.team_id,
          tab: "actions",
        })
      : null;

  async function handleCompleteExitSubmit() {
    if (!exitRow) return;
    const trimmed = completeMessage.trim();
    if (!trimmed) {
      setCompleteError("A completion message is required.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setCompleteError("Not signed in.");
      return;
    }
    setCompleteBusy(true);
    setCompleteError(null);
    try {
      await employeeExitCompleted(token, orgId, exitRow.id, {
        application_status: "approved",
        employee_id: exitRow.employee_id,
        response_message: trimmed,
      });
      setCompleteOpen(false);
      setExitActionSuccess("Exit process completed.");
      void loadEmployee(true);
    } catch (e) {
      setCompleteError(e instanceof Error ? e.message : "Could not complete exit process.");
    } finally {
      setCompleteBusy(false);
    }
  }

  function openCompleteExitModal() {
    setCompleteError(null);
    if (!completeMessage.trim()) {
      setCompleteMessage("Exit approved. Asset handovers are complete.");
    }
    setCompleteOpen(true);
  }

  const latestDocuments = useMemo(() => {
    const map = new Map<string, Record<string, unknown>>();
    for (const doc of data?.documents ?? []) {
      const type = String(doc.document_type ?? doc.id ?? "doc");
      const existing = map.get(type);
      const docTime = new Date(String(doc.created_at ?? 0)).getTime();
      const existingTime = existing
        ? new Date(String(existing.created_at ?? 0)).getTime()
        : 0;
      if (!existing || docTime > existingTime) {
        map.set(type, doc);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(String(b.created_at ?? 0)).getTime() -
        new Date(String(a.created_at ?? 0)).getTime(),
    );
  }, [data?.documents]);

  const uploadedDocumentTypes = useMemo(
    () => new Set(latestDocuments.map((doc) => String(doc.document_type ?? ""))),
    [latestDocuments],
  );

  const documentUploadFields = useMemo(() => {
    if (documentUploadInitial) {
      return EMPLOYEE_DOC_UPLOAD_FIELDS;
    }
    return EMPLOYEE_DOC_UPLOAD_FIELDS.filter((field) => !uploadedDocumentTypes.has(field.field));
  }, [documentUploadInitial, uploadedDocumentTypes]);

  const handoverByAssetId = useMemo(() => {
    const map = new Map<number, EmployeeExitHandoverQueryRow>();
    for (const row of exitDetailHandovers) {
      if (row.asset_id != null) map.set(Number(row.asset_id), row);
    }
    return map;
  }, [exitDetailHandovers]);

  const employeeAddresses = useMemo(
    () => data?.addresses ?? [],
    [data?.addresses],
  );

  const permanentAddress = useMemo(
    () =>
      employeeAddresses.find(
        (row) => String(row.address_type ?? "").toLowerCase() === "permanent",
      ),
    [employeeAddresses],
  );

  const currentAddress = useMemo(
    () =>
      employeeAddresses.find(
        (row) => String(row.address_type ?? "").toLowerCase() === "current",
      ),
    [employeeAddresses],
  );

  const canEditAddresses = employeeAddresses.length === 2;
  const canAddAddresses = employeeAddresses.length === 0;

  const startAddressAdd = useCallback(() => {
    setAddressDrafts([
      makeEmptyAddressDraft("permanent"),
      makeEmptyAddressDraft("current"),
    ]);
    setSameAsPermanent(false);
    setAddressError(null);
    setAddressSuccess(null);
    setAddressAdding(true);
    setAddressEditing(false);
  }, []);

  const startAddressEdit = useCallback(() => {
    const ordered =
      permanentAddress && currentAddress
        ? [permanentAddress, currentAddress]
        : employeeAddresses;
    setAddressDrafts(
      ordered.slice(0, 2).map((row) => makeAddressDraft(row as Record<string, unknown>)),
    );
    setSameAsPermanent(false);
    setAddressError(null);
    setAddressSuccess(null);
    setAddressEditing(true);
    setAddressAdding(false);
  }, [permanentAddress, currentAddress, employeeAddresses]);

  const cancelAddressForm = useCallback(() => {
    setAddressEditing(false);
    setAddressAdding(false);
    setAddressDrafts([]);
    setSameAsPermanent(false);
    setAddressError(null);
  }, []);

  const toggleSameAsPermanent = useCallback((checked: boolean) => {
    setSameAsPermanent(checked);
    if (checked) {
      setAddressDrafts((prev) => {
        if (prev.length < 2) return prev;
        return [prev[0], { ...prev[1], ...copyAddressFieldValues(prev[0]) }];
      });
    }
  }, []);

  const updateAddressDraft = useCallback(
    (index: number, field: keyof AddressDraft, value: string | boolean) => {
      setAddressDrafts((prev) => {
        const next = prev.map((draft, i) =>
          i === index ? { ...draft, [field]: value } : draft,
        );

        if (
          addressAdding &&
          sameAsPermanent &&
          index === 0 &&
          field !== "address_type" &&
          field !== "address_id" &&
          next.length >= 2
        ) {
          next[1] = { ...next[1], ...copyAddressFieldValues(next[0]) };
        }

        return next;
      });
    },
    [addressAdding, sameAsPermanent],
  );

  const buildAddressEntry = useCallback(
    (draft: AddressDraft): EmployeeAddressEntryPayload => ({
      address_type: draft.address_type,
      country: draft.country.trim(),
      state: draft.state.trim(),
      district: draft.district.trim(),
      city: draft.city.trim(),
      is_from_village: draft.is_from_village,
      village_name: draft.is_from_village ? draft.village_name.trim() : null,
      street: draft.street.trim(),
      house_number: draft.house_number.trim(),
      zip_code: draft.zip_code.trim(),
    }),
    [],
  );

  const submitAddressAdd = useCallback(async () => {
    const validationError = validateAddressDrafts(addressDrafts, false);
    if (validationError) {
      setAddressError(validationError);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAddressError("Not signed in.");
      return;
    }

    const permanentEntry = addressDrafts.find((d) => d.address_type === "permanent");
    const currentEntry = addressDrafts.find((d) => d.address_type === "current");
    if (!permanentEntry || !currentEntry) {
      setAddressError("Both permanent and current addresses are required.");
      return;
    }

    setAddressSaving(true);
    setAddressError(null);
    try {
      await addUserAddress(token, {
        employee_id: userId,
        org_id: orgId,
        address_info: [buildAddressEntry(permanentEntry), buildAddressEntry(currentEntry)],
      });
      setAddressAdding(false);
      setAddressDrafts([]);
      setSameAsPermanent(false);
      setAddressSuccess("Addresses saved successfully.");
      await loadEmployee(true);
    } catch (e) {
      setAddressError(e instanceof Error ? e.message : "Could not save addresses.");
    } finally {
      setAddressSaving(false);
    }
  }, [addressDrafts, userId, orgId, loadEmployee, buildAddressEntry]);

  const submitAddressEdit = useCallback(async () => {
    const validationError = validateAddressDrafts(addressDrafts, true);
    if (validationError) {
      setAddressError(validationError);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAddressError("Not signed in.");
      return;
    }

    const entries = addressDrafts.map<EmployeeAddressUpdateEntryPayload>((draft) => ({
      ...buildAddressEntry(draft),
      address_id: draft.address_id,
    }));

    const permanentEntry = entries.find((e) => e.address_type === "permanent");
    const currentEntry = entries.find((e) => e.address_type === "current");
    if (!permanentEntry || !currentEntry) {
      setAddressError("Both permanent and current addresses are required.");
      return;
    }

    setAddressSaving(true);
    setAddressError(null);
    try {
      await updateUserAddress(token, {
        employee_id: userId,
        org_id: orgId,
        address_info: [permanentEntry, currentEntry],
      });
      setAddressEditing(false);
      setAddressDrafts([]);
      setAddressSuccess("Addresses updated successfully.");
      await loadEmployee(true);
    } catch (e) {
      setAddressError(e instanceof Error ? e.message : "Could not update addresses.");
    } finally {
      setAddressSaving(false);
    }
  }, [addressDrafts, userId, orgId, loadEmployee, buildAddressEntry]);

  const openDocumentUpload = useCallback((initial: boolean) => {
    setDocumentUploadInitial(initial);
    setDocFiles({});
    setDocumentError(null);
    setDocumentSuccess(null);
    setDocumentUploadOpen(true);
  }, []);

  const closeDocumentUpload = useCallback(() => {
    if (documentSaving) return;
    setDocumentUploadOpen(false);
    setDocumentUploadInitial(false);
    setDocFiles({});
    setDocumentError(null);
  }, [documentSaving]);

  const openDocumentUpdate = useCallback((doc: Record<string, unknown>) => {
    setDocumentUpdateTarget(doc);
    setDocumentUpdateFile(null);
    setDocumentError(null);
  }, []);

  const closeDocumentUpdate = useCallback(() => {
    if (documentSaving) return;
    setDocumentUpdateTarget(null);
    setDocumentUpdateFile(null);
    setDocumentError(null);
  }, [documentSaving]);

  const openDocumentDelete = useCallback((doc: Record<string, unknown>) => {
    setDocumentDeleteTarget(doc);
    setDocumentError(null);
  }, []);

  const closeDocumentDelete = useCallback(() => {
    if (documentSaving) return;
    setDocumentDeleteTarget(null);
    setDocumentError(null);
  }, [documentSaving]);

  const submitDocumentUpload = useCallback(async () => {
    setDocumentError(null);

    if (documentUploadInitial) {
      const missing = EMPLOYEE_DOC_UPLOAD_FIELDS.filter(
        (field) => field.requiredForInitial && !docFiles[field.field],
      );
      if (missing.length > 0) {
        setDocumentError(
          `Please attach all required documents (${missing.map((m) => m.label).join(", ")}).`,
        );
        return;
      }
    } else {
      const selected = Object.values(docFiles).filter(Boolean);
      if (selected.length === 0) {
        setDocumentError("Select at least one document to upload.");
        return;
      }
      if (documentUploadFields.length === 0) {
        setDocumentError("All document types are already on file. Use Update to replace an existing document.");
        return;
      }
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setDocumentError("Not signed in.");
      return;
    }

    setDocumentSaving(true);
    try {
      await uploadEmployeeDocuments(token, {
        org_id: orgId,
        employee_user_id: userId,
        files: docFiles,
      });
      setDocumentUploadOpen(false);
      setDocumentUploadInitial(false);
      setDocFiles({});
      setDocumentSuccess(
        documentUploadInitial ? "Documents uploaded successfully." : "Documents added successfully.",
      );
      await loadEmployee(true);
    } catch (e) {
      setDocumentError(e instanceof Error ? e.message : "Could not upload documents.");
    } finally {
      setDocumentSaving(false);
    }
  }, [documentUploadInitial, docFiles, documentUploadFields.length, orgId, userId, loadEmployee]);

  const submitDocumentUpdate = useCallback(async () => {
    if (!documentUpdateTarget?.id) {
      setDocumentError("Document reference is missing. Please refresh and try again.");
      return;
    }
    if (!documentUpdateFile) {
      setDocumentError("Select a new file to replace this document.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setDocumentError("Not signed in.");
      return;
    }

    setDocumentSaving(true);
    setDocumentError(null);
    try {
      await updateEmployeeDocument(token, {
        org_id: orgId,
        employee_user_id: userId,
        document_id: documentUpdateTarget.id as number | string,
        file: documentUpdateFile,
      });
      setDocumentUpdateTarget(null);
      setDocumentUpdateFile(null);
      setDocumentSuccess("Document updated successfully.");
      await loadEmployee(true);
    } catch (e) {
      setDocumentError(e instanceof Error ? e.message : "Could not update document.");
    } finally {
      setDocumentSaving(false);
    }
  }, [documentUpdateTarget, documentUpdateFile, orgId, userId, loadEmployee]);

  const confirmDocumentDelete = useCallback(async () => {
    if (!documentDeleteTarget?.id) {
      setDocumentError("Document reference is missing. Please refresh and try again.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setDocumentError("Not signed in.");
      return;
    }

    setDocumentSaving(true);
    setDocumentError(null);
    try {
      await deleteEmployeeDocuments(token, {
        org_id: orgId,
        employee_user_id: userId,
        document_ids: [documentDeleteTarget.id as number | string],
      });
      setDocumentDeleteTarget(null);
      setDocumentSuccess("Document deleted successfully.");
      await loadEmployee(true);
    } catch (e) {
      setDocumentError(e instanceof Error ? e.message : "Could not delete document.");
    } finally {
      setDocumentSaving(false);
    }
  }, [documentDeleteTarget, orgId, userId, loadEmployee]);

  const actorUserId = ctx?.user?.user_id != null ? String(ctx.user.user_id) : "";

  const openAssetAdd = useCallback(() => {
    setAssetDraftRows([createEmptyAssetDraft()]);
    setAssetError(null);
    setAssetSuccess(null);
    setAssetAddOpen(true);
  }, []);

  const closeAssetAdd = useCallback(() => {
    if (assetSaving) return;
    setAssetAddOpen(false);
    setAssetDraftRows([createEmptyAssetDraft()]);
    setAssetError(null);
  }, [assetSaving]);

  const loadAssetManagers = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || !orgId) return;
    setAssetManagersLoading(true);
    try {
      const res = await getManagementEmployeesPage(token, orgId, 1, 200);
      setAssetManagers(
        res.data.map((row) => ({
          id: String(row.user_id),
          name: asText(row.user_name, `User ${row.user_id}`),
        })),
      );
    } catch {
      setAssetManagers([]);
    } finally {
      setAssetManagersLoading(false);
    }
  }, [orgId]);

  const openAssetView = useCallback(
    async (asset: Record<string, unknown>) => {
      const assetId = asset.id;
      if (assetId == null) return;
      const token = localStorage.getItem("token");
      if (!token) {
        setAssetError("Not signed in.");
        return;
      }
      setAssetViewTarget(null);
      setAssetViewLoading(true);
      setAssetError(null);
      try {
        const res = await getSingleEmployeeAsset(token, orgId, assetId as number | string);
        setAssetViewTarget(res.data ?? (asset as EmployeeAssetRow));
      } catch (e) {
        setAssetError(e instanceof Error ? e.message : "Could not load asset details.");
      } finally {
        setAssetViewLoading(false);
      }
    },
    [orgId],
  );

  const openAssetEdit = useCallback((asset: Record<string, unknown>) => {
    const row = asset as EmployeeAssetRow;
    setAssetEditTarget(row);
    setAssetEditDraft({
      asset_name: asText(row.asset_name),
      asset_type: String(row.asset_type ?? "other").toLowerCase(),
      asset_summary: asText(row.asset_summary),
      handover_date_time: row.handover_date_time
        ? String(row.handover_date_time).slice(0, 16).replace(" ", "T")
        : "",
      file: null,
    });
    setAssetError(null);
  }, []);

  const openAssetStatus = useCallback((asset: Record<string, unknown>) => {
    setAssetStatusTarget(asset);
    setAssetError(null);
  }, []);

  const openAssetHandover = useCallback(
    async (asset: Record<string, unknown>) => {
      if (!exitRow?.id) {
        setAssetError("An active exit process is required for handover.");
        return;
      }
      setAssetHandoverTarget(asset);
      setAssetHandoverManagerId(
        asset.returned_to_id != null ? String(asset.returned_to_id) : "",
      );
      setAssetHandoverRemarks("");
      setAssetError(null);
      await loadAssetManagers();
    },
    [exitRow?.id, loadAssetManagers],
  );

  const openAssetReturnCompleted = useCallback((asset: Record<string, unknown>) => {
    setAssetReturnTarget(asset);
    setAssetError(null);
  }, []);

  const submitAssetAdd = useCallback(async () => {
    setAssetError(null);
    const candidates = assetDraftRows.filter((row) => !assetRowIsEmpty(row));
    if (candidates.length === 0) {
      setAssetError("Add at least one asset with a name and type.");
      return;
    }

    const typesSet = new Set<string>([...EMPLOYEE_ASSET_TYPES]);
    for (let i = 0; i < candidates.length; i++) {
      const row = candidates[i];
      if (!row.asset_name.trim()) {
        setAssetError(`Asset ${i + 1}: name is required.`);
        return;
      }
      if (!typesSet.has(row.asset_type)) {
        setAssetError(`Asset ${i + 1}: pick a valid asset type.`);
        return;
      }
      if (row.file && row.file.size > MAX_ASSET_FILE_BYTES) {
        setAssetError(`Asset ${i + 1}: file must be 5 MB or smaller.`);
        return;
      }
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssetError("Not signed in.");
      return;
    }

    setAssetSaving(true);
    try {
      await uploadEmployeeAssetsBatch(token, {
        org_id: orgId,
        items: candidates.map((row, index) => ({
          employee_id: userId,
          asset_name: row.asset_name.trim(),
          asset_type: row.asset_type,
          asset_summary: row.asset_summary.trim() || null,
          handover_date_time: row.handover_date_time.trim()
            ? `${row.handover_date_time.trim().replace("T", " ")}:00`
            : null,
          image_field: `asset_image_${index}`,
          file: row.file,
        })),
      });
      setAssetAddOpen(false);
      setAssetDraftRows([createEmptyAssetDraft()]);
      setAssetSuccess("Assets assigned successfully.");
      await loadEmployee(true);
    } catch (e) {
      setAssetError(e instanceof Error ? e.message : "Could not assign assets.");
    } finally {
      setAssetSaving(false);
    }
  }, [assetDraftRows, orgId, userId, loadEmployee]);

  const submitAssetEdit = useCallback(async () => {
    if (!assetEditTarget?.id) {
      setAssetError("Asset reference is missing.");
      return;
    }
    if (!assetEditDraft.asset_name.trim()) {
      setAssetError("Asset name is required.");
      return;
    }
    if (!EMPLOYEE_ASSET_TYPES.includes(assetEditDraft.asset_type as (typeof EMPLOYEE_ASSET_TYPES)[number])) {
      setAssetError("Pick a valid asset type.");
      return;
    }
    if (assetEditDraft.file && assetEditDraft.file.size > MAX_ASSET_FILE_BYTES) {
      setAssetError("Image file must be 5 MB or smaller.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssetError("Not signed in.");
      return;
    }

    setAssetSaving(true);
    setAssetError(null);
    try {
      await updateEmployeeAssetsBatch(token, {
        org_id: orgId,
        items: [
          {
            id: assetEditTarget.id,
            asset_name: assetEditDraft.asset_name.trim(),
            asset_type: assetEditDraft.asset_type,
            asset_summary: assetEditDraft.asset_summary.trim() || null,
            handover_date_time: assetEditDraft.handover_date_time.trim()
              ? `${assetEditDraft.handover_date_time.trim().replace("T", " ")}:00`
              : null,
            image_field: "asset_image_0",
            file: assetEditDraft.file,
          },
        ],
      });
      setAssetEditTarget(null);
      setAssetSuccess("Asset updated successfully.");
      await loadEmployee(true);
    } catch (e) {
      setAssetError(e instanceof Error ? e.message : "Could not update asset.");
    } finally {
      setAssetSaving(false);
    }
  }, [assetEditTarget, assetEditDraft, orgId, loadEmployee]);

  const submitAssetStatus = useCallback(async () => {
    if (!assetStatusTarget?.id) {
      setAssetError("Asset reference is missing.");
      return;
    }
    const currentStatus = String(assetStatusTarget.asset_status ?? "").toLowerCase();
    if (currentStatus !== "active") {
      setAssetError("Only active assets can be marked as returned from here.");
      return;
    }
    if (!actorUserId) {
      setAssetError("Could not determine the receiving user.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssetError("Not signed in.");
      return;
    }

    setAssetSaving(true);
    setAssetError(null);
    try {
      await returnEmployeeAssets(token, {
        org_id: orgId,
        returns: [
          {
            asset_id: assetStatusTarget.id as number | string,
            returned_to_id: actorUserId,
          },
        ],
      });
      setAssetStatusTarget(null);
      setAssetSuccess("Asset marked as returned.");
      await loadEmployee(true);
    } catch (e) {
      setAssetError(e instanceof Error ? e.message : "Could not update asset status.");
    } finally {
      setAssetSaving(false);
    }
  }, [assetStatusTarget, actorUserId, orgId, loadEmployee]);

  const submitAssetHandover = useCallback(async () => {
    if (!assetHandoverTarget?.id || !exitRow?.id) {
      setAssetError("Exit process or asset reference is missing.");
      return;
    }
    if (!assetHandoverManagerId) {
      setAssetError("Select a handover manager.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssetError("Not signed in.");
      return;
    }

    const sharedBody = {
      org_id: orgId,
      employee_id: userId,
      manager_id: assetHandoverManagerId,
      asset_id: assetHandoverTarget.id as number | string,
      team_id: exitRow.team_id ?? null,
      remarks: assetHandoverRemarks.trim() || null,
    };

    setAssetSaving(true);
    setAssetError(null);
    try {
      if (assetHandoverTarget.returned_to_id || handoverByAssetId.has(Number(assetHandoverTarget.id))) {
        await updateAssignedHandoverManager(token, orgId, exitRow.id, {
          ...sharedBody,
          handover_date: handoverDateTimeSqlNow(),
        });
        setAssetSuccess("Handover manager updated.");
      } else {
        await assignHandoverManager(token, orgId, exitRow.id, {
          ...sharedBody,
          handover_date: handoverDateTimeSqlNow(),
        });
        setAssetSuccess("Handover manager assigned.");
      }
      setAssetHandoverTarget(null);
      await loadEmployee(true);
      const res = await fetchEmployeeExitProcessById(token, orgId, exitRow.id);
      setExitDetailHandovers(res.data?.handover_queries ?? []);
    } catch (e) {
      setAssetError(e instanceof Error ? e.message : "Could not save handover.");
    } finally {
      setAssetSaving(false);
    }
  }, [
    assetHandoverTarget,
    assetHandoverManagerId,
    assetHandoverRemarks,
    exitRow,
    orgId,
    userId,
    loadEmployee,
    handoverByAssetId,
  ]);

  const confirmAssetReturnCompleted = useCallback(async () => {
    if (!assetReturnTarget?.id) {
      setAssetError("Asset reference is missing.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setAssetError("Not signed in.");
      return;
    }

    setAssetSaving(true);
    setAssetError(null);
    try {
      await returnAssetsCompleted(token, orgId, {
        employee_id: userId,
        assets_ids: [assetReturnTarget.id as number | string],
      });
      setAssetReturnTarget(null);
      setAssetSuccess("Asset return confirmed.");
      await loadEmployee(true);
      if (exitRow?.id) {
        const res = await fetchEmployeeExitProcessById(token, orgId, exitRow.id);
        setExitDetailHandovers(res.data?.handover_queries ?? []);
      }
    } catch (e) {
      setAssetError(e instanceof Error ? e.message : "Could not confirm asset return.");
    } finally {
      setAssetSaving(false);
    }
  }, [assetReturnTarget, orgId, userId, loadEmployee, exitRow?.id]);

  const validateReferenceForm = useCallback((form: ReferenceEditForm): string | null => {
    if (!form.previous_company_name.trim()) return "Previous company name is required.";
    if (!form.person_name.trim()) return "Reference contact name is required.";
    if (!form.person_contact_number1.trim()) return "Primary phone number is required.";
    if (!form.person_contact_email.trim()) return "Reference contact email is required.";
    if (!isValidReferenceEmail(form.person_contact_email)) {
      return "Enter a valid reference contact email.";
    }
    if (form.company_email.trim() && !isValidReferenceEmail(form.company_email)) {
      return "Enter a valid company email.";
    }
    return null;
  }, []);

  const openReferenceAdd = useCallback(() => {
    setReferenceAddForm(createEmptyReferenceForm());
    setReferenceError(null);
    setReferenceAddOpen(true);
  }, []);

  const closeReferenceAdd = useCallback(() => {
    if (referenceSaving) return;
    setReferenceAddOpen(false);
    setReferenceAddForm(createEmptyReferenceForm());
    setReferenceError(null);
  }, [referenceSaving]);

  const openReferenceView = useCallback(
    async (refRow: BackgroundVerificationReferenceItem) => {
      const token = localStorage.getItem("token");
      if (!token) {
        setReferenceError("Not signed in.");
        return;
      }

      setReferenceViewLoading(true);
      setReferenceViewTarget(null);
      setReferenceError(null);
      try {
        const res = await getSingleUserBackgroundVerification(token, orgId, userId, refRow.id);
        if (res.data) setReferenceViewTarget(res.data);
        else setReferenceError("Reference not found.");
      } catch (e) {
        setReferenceError(e instanceof Error ? e.message : "Could not load reference details.");
      } finally {
        setReferenceViewLoading(false);
      }
    },
    [orgId, userId],
  );

  const closeReferenceView = useCallback(() => {
    if (referenceViewLoading) return;
    setReferenceViewTarget(null);
  }, [referenceViewLoading]);

  const openReferenceEdit = useCallback((refRow: BackgroundVerificationReferenceItem) => {
    setReferenceEditTarget(refRow);
    setReferenceEditForm(refItemToEditForm(refRow));
    setReferenceError(null);
  }, []);

  const closeReferenceEdit = useCallback(() => {
    if (referenceSaving) return;
    setReferenceEditTarget(null);
    setReferenceEditForm(null);
    setReferenceError(null);
  }, [referenceSaving]);

  const openReferenceVerify = useCallback((refRow: BackgroundVerificationReferenceItem) => {
    setReferenceVerifyTarget(refRow);
    const current = String(refRow.verification_status).toLowerCase() as BackgroundVerificationStatus;
    setReferenceVerifyStatus(
      BGV_STATUS_OPTIONS.some((o) => o.value === current) ? current : "in_progress",
    );
    setReferenceVerifyNotes(refRow.verification_notes ?? "");
    setReferenceError(null);
  }, []);

  const closeReferenceVerify = useCallback(() => {
    if (referenceSaving) return;
    setReferenceVerifyTarget(null);
    setReferenceVerifyNotes("");
    setReferenceError(null);
  }, [referenceSaving]);

  const submitReferenceAdd = useCallback(async () => {
    const validationError = validateReferenceForm(referenceAddForm);
    if (validationError) {
      setReferenceError(validationError);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setReferenceError("Not signed in.");
      return;
    }

    setReferenceSaving(true);
    setReferenceError(null);
    try {
      await createUserBackgroundVerification(token, {
        org_id: orgId,
        employee_id: userId,
        background_verification_info: editFormToReferencePayload(referenceAddForm),
      });
      setReferenceAddOpen(false);
      setReferenceAddForm(createEmptyReferenceForm());
      setReferenceSuccess("Previous company reference added successfully.");
      await loadBgvReferences(true);
    } catch (e) {
      setReferenceError(e instanceof Error ? e.message : "Could not add reference.");
    } finally {
      setReferenceSaving(false);
    }
  }, [referenceAddForm, orgId, userId, validateReferenceForm, loadBgvReferences]);

  const submitReferenceEdit = useCallback(async () => {
    if (!referenceEditTarget || !referenceEditForm) return;

    const validationError = validateReferenceForm(referenceEditForm);
    if (validationError) {
      setReferenceError(validationError);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setReferenceError("Not signed in.");
      return;
    }

    setReferenceSaving(true);
    setReferenceError(null);
    try {
      await updateUserBackgroundVerification(token, {
        org_id: orgId,
        employee_id: userId,
        reference_id: referenceEditTarget.id,
        background_verification_info: editFormToReferencePayload(referenceEditForm),
      });
      setReferenceEditTarget(null);
      setReferenceEditForm(null);
      setReferenceSuccess("Reference updated successfully.");
      await loadBgvReferences(true);
    } catch (e) {
      setReferenceError(e instanceof Error ? e.message : "Could not update reference.");
    } finally {
      setReferenceSaving(false);
    }
  }, [referenceEditTarget, referenceEditForm, orgId, userId, validateReferenceForm, loadBgvReferences]);

  const submitReferenceVerify = useCallback(async () => {
    if (!referenceVerifyTarget) return;

    const token = localStorage.getItem("token");
    if (!token) {
      setReferenceError("Not signed in.");
      return;
    }

    setReferenceSaving(true);
    setReferenceError(null);
    try {
      await updateEmployeeBackgroundVerificationStatus(token, {
        org_id: orgId,
        employee_id: userId,
        verification_info: {
          verification_id: referenceVerifyTarget.id,
          verification_status: referenceVerifyStatus,
          verification_notes: referenceVerifyNotes.trim() || null,
        },
      });
      setReferenceVerifyTarget(null);
      setReferenceVerifyNotes("");
      setReferenceSuccess("Verification status updated successfully.");
      await loadBgvReferences(true);
    } catch (e) {
      setReferenceError(e instanceof Error ? e.message : "Could not update verification status.");
    } finally {
      setReferenceSaving(false);
    }
  }, [
    referenceVerifyTarget,
    referenceVerifyStatus,
    referenceVerifyNotes,
    orgId,
    userId,
    loadBgvReferences,
  ]);

  const assignedIpIds = useMemo(() => {
    if (!data) return new Set<number>();
    const ids = data.ip_assignments
      .map((row) => ipAssignmentIpId(row as Record<string, unknown>))
      .filter((id): id is number => id != null);
    return new Set(ids);
  }, [data]);

  const availableCompanyIps = useMemo(
    () => companyIps.filter((ip) => !assignedIpIds.has(Number(ip.id))),
    [companyIps, assignedIpIds],
  );

  const openIpAssign = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setIpError("Not signed in.");
      return;
    }

    setIpAssignOpen(true);
    setIpError(null);
    setSelectedIpId("");
    setCompanyIpsLoading(true);
    try {
      const ips = await getCompanyIPAddresses(token, orgId);
      setCompanyIps(ips);
    } catch (e) {
      setCompanyIps([]);
      setIpError(e instanceof Error ? e.message : "Could not load IP addresses.");
    } finally {
      setCompanyIpsLoading(false);
    }
  }, [orgId]);

  const closeIpAssign = useCallback(() => {
    if (ipSaving) return;
    setIpAssignOpen(false);
    setSelectedIpId("");
    setIpError(null);
  }, [ipSaving]);

  const submitIpAssign = useCallback(async () => {
    if (!selectedIpId) {
      setIpError("Select an IP address to assign.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setIpError("Not signed in.");
      return;
    }

    setIpSaving(true);
    setIpError(null);
    try {
      await assignIpToEmployee(token, { employee_id: userId, ip_id: selectedIpId });
      setIpAssignOpen(false);
      setSelectedIpId("");
      setIpSuccess("IP address assigned successfully.");
      await loadEmployee(true);
    } catch (e) {
      setIpError(e instanceof Error ? e.message : "Could not assign IP address.");
    } finally {
      setIpSaving(false);
    }
  }, [selectedIpId, userId, loadEmployee]);

  const confirmIpUnassign = useCallback(async () => {
    if (!ipUnassignTarget) return;

    const ipId = ipAssignmentIpId(ipUnassignTarget);
    if (ipId == null) {
      setIpError("IP reference is missing.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setIpError("Not signed in.");
      return;
    }

    setIpSaving(true);
    setIpError(null);
    try {
      await unassignIpFromEmployee(token, { employee_id: userId, ip_id: ipId });
      setIpUnassignTarget(null);
      setIpSuccess("IP address unassigned successfully.");
      await loadEmployee(true);
    } catch (e) {
      setIpError(e instanceof Error ? e.message : "Could not unassign IP address.");
    } finally {
      setIpSaving(false);
    }
  }, [ipUnassignTarget, userId, loadEmployee]);

  const openShiftAssign = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setShiftError("Not signed in.");
      return;
    }

    setShiftAssignOpen(true);
    setShiftError(null);
    setSelectedShiftId(userShifts[0] ? String(userShifts[0].id) : "");
    setCompanyShiftsLoading(true);
    try {
      const shifts = await getCompanyShifts(token, orgId);
      setCompanyShifts(shifts);
    } catch (e) {
      setCompanyShifts([]);
      setShiftError(e instanceof Error ? e.message : "Could not load shifts.");
    } finally {
      setCompanyShiftsLoading(false);
    }
  }, [orgId, userShifts]);

  const closeShiftAssign = useCallback(() => {
    if (shiftSaving) return;
    setShiftAssignOpen(false);
    setSelectedShiftId("");
    setShiftError(null);
  }, [shiftSaving]);

  const submitShiftAssign = useCallback(async () => {
    if (!selectedShiftId) {
      setShiftError("Select a shift to assign.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setShiftError("Not signed in.");
      return;
    }

    setShiftSaving(true);
    setShiftError(null);
    try {
      await assignUserToShift(token, {
        org_id: orgId,
        user_id: userId,
        shift_id: selectedShiftId,
      });
      setShiftAssignOpen(false);
      setSelectedShiftId("");
      setShiftSuccess(
        userShifts.length > 0 ? "Shift updated successfully." : "Shift assigned successfully.",
      );
      await Promise.all([loadUserShifts(true), loadEmployee(true)]);
    } catch (e) {
      setShiftError(e instanceof Error ? e.message : "Could not assign shift.");
    } finally {
      setShiftSaving(false);
    }
  }, [selectedShiftId, orgId, userId, userShifts.length, loadUserShifts, loadEmployee]);

  const confirmShiftUnassign = useCallback(async () => {
    if (!shiftUnassignTarget) return;

    const token = localStorage.getItem("token");
    if (!token) {
      setShiftError("Not signed in.");
      return;
    }

    setShiftSaving(true);
    setShiftError(null);
    try {
      await unassignUserFromShift(token, {
        org_id: orgId,
        user_id: userId,
        shift_id: shiftUnassignTarget.id,
      });
      setShiftUnassignTarget(null);
      setShiftSuccess("Shift unassigned successfully.");
      await Promise.all([loadUserShifts(true), loadEmployee(true)]);
    } catch (e) {
      setShiftError(e instanceof Error ? e.message : "Could not unassign shift.");
    } finally {
      setShiftSaving(false);
    }
  }, [shiftUnassignTarget, orgId, userId, loadUserShifts, loadEmployee]);

  const employeeHasBankInfo = useMemo(
    () => hasEmployeeBankInfo(info as Record<string, unknown> | undefined),
    [info],
  );

  const openBankAdd = useCallback(() => {
    setBankFormMode("add");
    setBankForm(createEmptyBankForm());
    setBankError(null);
    setBankFormOpen(true);
  }, []);

  const openBankEdit = useCallback(() => {
    setBankFormMode("edit");
    setBankForm(bankInfoFromUserInfo(info as Record<string, unknown> | undefined));
    setBankError(null);
    setBankFormOpen(true);
  }, [info]);

  const closeBankForm = useCallback(() => {
    if (bankSaving) return;
    setBankFormOpen(false);
    setBankForm(createEmptyBankForm());
    setBankError(null);
  }, [bankSaving]);

  const validateBankForm = useCallback((form: BankInfoForm): string | null => {
    if (!form.account_holder_name.trim()) return "Account holder name is required.";
    if (!form.bank_name.trim()) return "Bank name is required.";
    if (!form.bank_branch.trim()) return "Bank branch is required.";
    if (!form.account_number.trim()) return "Account number is required.";
    if (!form.ifsc_code.trim()) return "IFSC code is required.";
    if (!isValidIfscCode(form.ifsc_code)) {
      return "IFSC code must match standard format (e.g. SBIN0001234).";
    }
    return null;
  }, []);

  const submitBankForm = useCallback(async () => {
    const validationError = validateBankForm(bankForm);
    if (validationError) {
      setBankError(validationError);
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setBankError("Not signed in.");
      return;
    }

    const payload = {
      org_id: orgId,
      user_id: userId,
      account_holder_name: bankForm.account_holder_name,
      account_number: bankForm.account_number,
      bank_name: bankForm.bank_name,
      bank_branch: bankForm.bank_branch,
      ifsc_code: bankForm.ifsc_code,
      uan_number: bankForm.uan_number.trim() || null,
    };

    setBankSaving(true);
    setBankError(null);
    try {
      if (bankFormMode === "add") {
        await createEmployeeBankInfo(token, payload);
        setBankSuccess("Bank information added successfully.");
      } else {
        await updateEmployeeBankInfo(token, payload);
        setBankSuccess("Bank information updated successfully.");
      }
      setBankFormOpen(false);
      setBankForm(createEmptyBankForm());
      await loadEmployee(true);
    } catch (e) {
      setBankError(e instanceof Error ? e.message : "Could not save bank information.");
    } finally {
      setBankSaving(false);
    }
  }, [bankForm, bankFormMode, orgId, userId, validateBankForm, loadEmployee]);

  const orgName = asText(ctx?.organization?.org_name, "Organization");
  const employeeIsActive = !hasOpenExit;

  const profileImageUrl =
    info?.user_image != null && String(info.user_image).trim() !== ""
      ? String(info.user_image).trim()
      : null;

  const exportEmployee = useMemo<EmployeeAttendanceRow | null>(() => {
    if (!userId || !info) return null;
    const portalUserId = info.id ?? userId;
    return {
      employee_id: portalUserId,
      user_id: portalUserId,
      employee_name: employeeName,
      employee_email: asText(info.user_email),
      org_id: orgId,
      employee_designation: asText(info.role_name),
      employee_profile_img: profileImageUrl ?? "",
      employee_phone: asText(info.user_phone),
      attendance_check_in_time: "",
      attendance_check_out_time: "",
      employee_working_hours: 0,
      employee_attendance_status: "",
      attendance_date: "",
      is_active_employee: employeeIsActive,
      total_attendance_days: 0,
      total_present_days: 0,
      total_absent_days: 0,
      total_on_leave_days: 0,
      total_check_in_on_time_days: 0,
      total_check_in_late_days: 0,
    };
  }, [userId, orgId, info, employeeName, employeeIsActive, profileImageUrl]);

  const attendanceRate = useMemo(() => {
    if (sheetReport) {
      const kpiTotal =
        sheetReport.present_days + sheetReport.absent_days + sheetReport.half_days;
      if (kpiTotal <= 0) return null;
      return Math.round((sheetReport.present_days / kpiTotal) * 100);
    }
    const kpiTotal = monthAttendance?.summary.kpiTotal ?? 0;
    if (kpiTotal <= 0) return null;
    const credited = monthAttendance?.summary.daysPresent ?? 0;
    return Math.round((credited / kpiTotal) * 100);
  }, [monthAttendance, sheetReport]);

  const leaveRemaining = useMemo(() => {
    if (!data) return 0;
    return data.leave_balance.reduce(
      (sum, row) => sum + asNumber(row.remaining_leaves),
      0,
    );
  }, [data]);

  const fullAttendanceHref = useMemo(() => {
    if (!orgId || !userId) return "";
    return getEmployeeAttendanceHref(orgId, userId);
  }, [orgId, userId]);

  const records = useMemo(() => attendanceRows.filter((r) => {
    const date = r.attendance_date || r.attendance_history;
    return Boolean(date) && (!selectedCalendarDay || Number(localYmdFromAttendanceValue(date)?.slice(8)) === selectedCalendarDay);
  }), [attendanceRows, selectedCalendarDay]);

  const month = useMemo(() => new Date(attendanceYear, attendanceMonth - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" }), [attendanceMonth, attendanceYear]);
  const calendarCells = useMemo(
    () => monthAttendance?.calendarCells ?? buildMonthAttendanceView(attendanceYear, attendanceMonth, attendanceRows).calendarCells,
    [monthAttendance, attendanceYear, attendanceMonth, attendanceRows],
  );
  const activity = useMemo<ActivityItem[]>(() => {
    if (!data) return [];
    const at = (v: unknown) => new Date(String(v ?? "")).getTime() || 0;
    const item = (key: string, title: string, text: string, stamp: unknown, icon: ReactNode, tone: Tone): ActivityItem => ({ key, title, text, time: at(stamp), when: formatDate(stamp), icon, tone });
    return [
      ...data.leave_queries.map((r, i) => item(`leave-${r.id ?? i}`, `${formatLabel(r.leave_type)} leave ${formatLabel(r.status).toLowerCase()}`, `${formatDate(r.start_date)}${r.end_date ? ` – ${formatDate(r.end_date)}` : ""}`, r.updated_at ?? r.created_at ?? r.start_date, <FaPlane />, "green")),
      ...latestDocuments.map((r, i) => item(`doc-${r.id ?? i}`, "Document added", asText(r.document_name, formatLabel(r.document_type)), r.created_at, <FaFileLines />, "blue")),
      ...data.assets.map((r, i) => item(`asset-${r.id ?? i}`, "Asset assigned", asText(r.asset_name, formatLabel(r.asset_type)), r.assigned_at ?? r.created_at ?? r.updated_at, <FaLaptop />, "purple")),
      ...data.attendance_logs.slice(0, 10).map((r, i) => item(`log-${r.id ?? i}`, formatLabel(r.action_type), formatDateTime(r.timestamp_time), r.timestamp_time, <FaClock />, "yellow")),
    ].sort((a, b) => b.time - a.time).slice(0, 14);
  }, [data, latestDocuments]);

  const refreshAttendance = () => { void loadAttendance(true); void reloadAttendanceSheet(); };
  const refreshAll = () => { void loadEmployee(true); void loadBgvReferences(true); void loadUserShifts(true); refreshAttendance(); };

  if (loading) return <HomeSkeleton />;
  if (!data) {
    return (
      <div className="space-y-3 text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif]">
        <Notice error={error ?? "This employee could not be loaded."} />
        <div className="flex gap-2"><Link href={employeesHref} className={QUIET}><FaArrowLeft aria-hidden /> Employees</Link><button type="button" onClick={refreshAll} className={QUIET}><FaArrowRotateRight aria-hidden /> Try again</button></div>
      </div>
    );
  }

  const shift = userShifts[0];
  const hours = (from: unknown, to: unknown) => (from || to ? `${fmtShiftTime(String(from ?? ""))} – ${fmtShiftTime(String(to ?? ""))}` : null);
  const role = formatLabel(info?.role_name).replace(/\bHr\b/, "HR");
  const canZoom = Boolean(profileImageUrl) && !/dicebear\.com|pravatar\.cc|ui-avatars\.com/i.test(profileImageUrl ?? "");
  const totals = monthAttendance?.summary;
  const present = sheetReport?.present_days ?? totals?.daysPresent ?? 0;
  const late = sheetReport?.late_marks ?? totals?.late ?? 0;
  const absent = sheetReport?.absent_days ?? totals?.absent ?? 0;
  const facts: { label: string; value: ReactNode; icon: ReactNode; tone: Tone }[] = [
    { label: "Employee code", value: employeeEmpCode, icon: <FaIdBadge />, tone: "purple" },
    { label: "Shift", value: hours(shift?.start_time ?? info?.start_time, shift?.end_time ?? info?.end_time), icon: <FaClock />, tone: "blue" },
    { label: "Leave left", value: data.leave_balance.length ? `${leaveRemaining} ${leaveRemaining === 1 ? "day" : "days"}` : null, icon: <FaPlane />, tone: "green" },
    { label: "Account since", value: formatDate(info?.created_at), icon: <FaCalendarDay />, tone: "yellow" },
  ];
  const monthFacts: [string, ReactNode][] = sheetReport ? [
    ["Payable days", sheetReport.payable_days], ["Working days", sheetReport.working_days], ["Hours worked", `${sheetReport.total_working_hours.toFixed(1)}h`], ["Full days", sheetReport.full_days],
    ["Half days", sheetReport.half_days], ...(sheetReport.short_leaves ? [["Short leave", sheetReport.short_leaves] as [string, ReactNode]] : []), ["Late marks", sheetReport.late_marks], ["Cut for late marks", sheetReport.late_leave_deduction],
    ["Absent", sheetReport.absent_days], ["Paid leave", sheetReport.paid_leaves], ["Weekly offs", sheetReport.weekly_offs ?? sheetReport.weekly_off_days ?? 0], ["Comp off", sheetReport.comp_off_balance], ["Days in month", sheetReport.calendar_days_in_month ?? "—"],
  ] : [];
  const assetPopup = assetAddOpen || assetViewTarget || assetEditTarget || assetStatusTarget || assetHandoverTarget || assetReturnTarget;
  const documentPopup = documentUploadOpen || documentUpdateTarget || documentDeleteTarget;
  const referencePopup = referenceAddOpen || referenceViewTarget || referenceEditTarget || referenceVerifyTarget;
  const addresses = [permanentAddress, currentAddress].filter(Boolean).length ? [permanentAddress, currentAddress].filter(Boolean) : employeeAddresses;
  const assetReturnable = String(assetStatusTarget?.asset_status ?? "").toLowerCase() === "active";
  const setDraftRow = (key: string, patch: Partial<AssetDraftRow>) => setAssetDraftRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const closeAssetView = () => { setAssetViewTarget(null); setAssetViewLoading(false); };

  const footer = (o: { busy: boolean; onCancel: () => void; onSave: () => void; label: string; doing: string; danger?: boolean; off?: boolean }) => (
    <>
      <button type="button" disabled={o.busy} onClick={o.onCancel} className={BTN.plain}>Cancel</button>
      <button type="button" disabled={o.busy || o.off} onClick={o.onSave} className={o.danger ? BTN.danger : BTN.primary}>{o.busy ? o.doing : o.label}</button>
    </>
  );
  const add = (label: string, onClick: () => void) => <button type="button" onClick={onClick} className={MINI}><FaPlus aria-hidden /> {label}</button>;
  // beside the header on larger screens; inside the Attendance tab on phones, so the tabs stay near the top
  const attendanceCard = (className: string) => (
    <HomeCard icon={<FaCalendarCheck />} iconClassName={TONE.green} title="Attendance" subtitle={month} className={`flex h-full flex-col ${className}`} bodyClassName="flex flex-1 flex-col"
      action={fullAttendanceHref ? <Link href={fullAttendanceHref} className={LINK}>Full history</Link> : null}>
      <HistoryTiles items={[
        { k: "Present", v: present, icon: <FaCheck />, bg: "bg-[#d9f3e0]", fg: "text-[#0a9f55]" }, { k: "Late", v: late, icon: <FaRegClock />, bg: "bg-[#fee0c0]", fg: "text-[#c25700]" }, { k: "Absent", v: absent, icon: <FaXmark />, bg: "bg-[#fdd9de]", fg: "text-[#c4123b]" },
      ]} />
      <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-[#d3ebdb] bg-[#eef9f0] px-3.5 py-2">
        <ProgressRing value={attendanceRate ?? 0} label={attendanceRate == null ? "No attendance yet" : `${attendanceRate}% attendance`} />
        <div>
          <p className="text-[17px] font-bold leading-6 tracking-[-0.03em] tabular-nums">{attendanceRate == null ? "—" : `${attendanceRate}%`}</p>
          <p className="text-[12px] leading-5 text-[#3b3f6b]">{attendanceRate == null ? "No attendance this month" : "Attendance this month"}</p>
        </div>
      </div>
    </HomeCard>
  );
  const columns = "grid items-start gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";
  const side = "grid min-w-0 items-start gap-[14px] md:max-xl:grid-cols-2";

  return (
    <div className="space-y-4 text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif]">
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HistoryHero title={employeeName} subtitle={[role === "—" ? "Employee" : role, orgName].join(" · ")}
          art={(
            <button type="button" disabled={!canZoom} onClick={() => openPhotoZoom(profileImageUrl ?? "", employeeName)} aria-label={`View ${employeeName}'s photo`}
              className="shrink-0 rounded-full bg-gradient-to-br from-[#fba806] via-[#f3184a] to-[#6b42e0] p-[3px] shadow-[0_6px_14px_rgba(90,52,203,0.28)] transition enabled:active:scale-95">
              <UserAvatar name={employeeName} image={profileImageUrl} className="h-[62px] w-[62px] rounded-full border-[3px] border-[#fbf0e6] text-[25px] sm:h-[81px] sm:w-[81px] sm:text-[33.5px]" />
            </button>
          )}
          actions={(
            <>
              <Link href={employeesHref} className={QUIET}><FaArrowLeft aria-hidden /> Employees</Link>
              <button type="button" onClick={refreshAll} disabled={refreshing} aria-label="Refresh" className={`${QUIET} w-10 px-0!`}><FaArrowRotateRight className={refreshing ? "animate-spin" : ""} aria-hidden /></button>
              <button type="button" onClick={() => setExportOpen(true)} disabled={!exportEmployee} className={`${BTN.primary} max-md:flex-1`}><FaDownload aria-hidden /> Export</button>
            </>
          )}>
          <div className="relative">
            <Notice done={exitActionSuccess} error={error} onClear={() => setExitActionSuccess(null)} />
            <dl className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-4 xl:max-[1399px]:grid-cols-2">{facts.map((f) => <Fact key={f.label} {...f} />)}</dl>
          </div>
        </HistoryHero>

        {attendanceCard("max-md:hidden")}
      </div>

      {exitRow && (hasOpenExit || viewerCanManageExit) ? (
        <section className="hrms-card flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-[21px]">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] max-sm:hidden ${TONE.orange}`} aria-hidden><FaRightFromBracket /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[13.5px] font-bold leading-5">{exitPending ? "Exit request waiting" : exitInProgress ? "Exit in progress" : "Exit record"}</h2>
            <p className="text-[12px] leading-[18px] text-[#4a4d78]">Status: {formatLabel(exitRow.application_status)}</p>
          </div>
          {viewerCanManageExit ? (
            <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
              {exitDetailHref ? <button type="button" onClick={() => router.push(exitDetailHref)} className={BTN.plain}>Exit details</button> : null}
              {hasOpenExit && exitPending && exitActionsHref ? <button type="button" onClick={() => router.push(exitActionsHref)} className={BTN.primary}>Move forward</button> : null}
              {hasOpenExit && exitInProgress ? <button type="button" onClick={openCompleteExitModal} className={BTN.primary}><FaCheck aria-hidden /> Complete exit</button> : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* unlike My Info this page has too many sections to show at once, so the tabs stay on large screens */}
      <div className="*:grid!">
        <HistoryViewSwitch<View> value={view} onChange={setView} options={[
          { id: "profile", label: "Profile", icon: <FaAddressCard /> }, { id: "attendance", label: "Attendance", icon: <FaCalendarCheck /> }, { id: "work", label: "Work", icon: <FaBriefcase /> }, { id: "files", label: "Files", icon: <FaFolderOpen /> },
        ]} />
      </div>

      {view === "profile" ? (
        <div className={columns}>
          <div className="grid min-w-0 gap-[14px]">
            <HomeCard icon={<FaAddressCard />} iconClassName={TONE.purple} title="Personal details" subtitle="Contact, role and emergency">
              <dl className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3">
                <Fact label="Email" icon={<FaEnvelope />} tone="red" value={info?.user_email ? <a href={`mailto:${info.user_email}`} className="hover:text-[#5a34cb] hover:underline">{info.user_email}</a> : null} />
                <Fact label="Phone" icon={<FaMobileScreenButton />} tone="blue" value={info?.user_phone ? <a href={`tel:${info.user_phone}`} className="hover:text-[#5a34cb] hover:underline">{info.user_phone}</a> : null} />
                <Fact label="Role" icon={<FaBriefcase />} tone="orange" value={role} />
                <Fact label="Emergency contact" icon={<FaUserGroup />} tone="green" value={asText(info?.emergency_contact_name)} />
                <Fact label="Emergency number" icon={<FaPhone />} tone="yellow" value={info?.emergency_number ? <a href={`tel:${info.emergency_number}`} className="hover:text-[#5a34cb] hover:underline">{String(info.emergency_number)}</a> : null} />
                <Fact label="Relation" icon={<FaHeart />} tone="red" value={formatLabel(info?.relation_blood_line)} />
              </dl>
            </HomeCard>

            <HomeCard icon={<FaLocationDot />} iconClassName={TONE.green} title="Addresses" subtitle="Permanent and current"
              action={canEditAddresses ? <button type="button" onClick={startAddressEdit} className={MINI}><FaPen aria-hidden /> Edit</button> : null}>
              <Notice done={addressEditing || addressAdding ? null : addressSuccess} onClear={() => setAddressSuccess(null)} />
              {canAddAddresses ? <AddTile icon={<FaHouse />} title="Add addresses" text="Permanent and current home address" onClick={startAddressAdd} /> : (
                <ul className="grid gap-2.5 md:grid-cols-2">
                  {addresses.map((a, i) => {
                    const row = a as Record<string, unknown>;
                    const text = buildAddressSummary(row), key = String(row.id ?? i);
                    return (
                      <Row key={key} icon={String(row.address_type).toLowerCase() === "permanent" ? <FaHouse /> : <FaLocationDot />} tone={String(row.address_type).toLowerCase() === "permanent" ? "orange" : "green"}
                        title={`${formatLabel(row.address_type)} address`} sub={text}
                        pill={<button type="button" aria-label={`Copy ${formatLabel(row.address_type).toLowerCase()} address`} className={`${MINI} w-8 px-0! self-start`}
                          onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(key); window.setTimeout(() => setCopied(null), 1600); }); }}>{copied === key ? <FaCheck aria-hidden /> : <FaCopy aria-hidden />}</button>} />
                    );
                  })}
                </ul>
              )}
            </HomeCard>
          </div>

          <div className={side}>
            <HomeCard icon={<FaBuildingColumns />} iconClassName={TONE.blue} title="Bank details" subtitle="Where salary is paid"
              action={employeeHasBankInfo ? <button type="button" onClick={openBankEdit} className={MINI}><FaPen aria-hidden /> Edit</button> : null}>
              <Notice done={bankFormOpen ? null : bankSuccess} error={bankFormOpen ? null : bankError} onClear={() => setBankSuccess(null)} />
              {employeeHasBankInfo ? (
                <dl className="space-y-2.5 text-[12.5px] leading-5">
                  {([["Account holder", asText(info?.account_holder_name)], ["Bank", asText(info?.bank_name)], ["Branch", asText(info?.bank_branch)], ["Account number", maskAccountNumber(info?.account_number)], ["IFSC", asText(info?.ifsc_code)], ["UAN", asText(info?.uan_number)]] as const).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4"><dt className="shrink-0 text-[#4a4d78]">{k}</dt><dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{v}</dd></div>
                  ))}
                </dl>
              ) : <AddTile icon={<FaBuildingColumns />} title="Add bank details" text="Needed to pay salary" onClick={openBankAdd} />}
            </HomeCard>

            <HomeCard icon={<FaClockRotateLeft />} iconClassName={TONE.yellow} title="Recent activity" subtitle="Leave, files, assets and punches">
              {activity.length ? (
                <ul className="max-h-[330px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                  {activity.map((a) => <Row key={a.key} icon={a.icon} tone={a.tone} title={a.title} sub={a.text} pill={<span className="shrink-0 text-[11.5px] text-[#4a4d78]">{a.when}</span>} />)}
                </ul>
              ) : <HomeEmpty>Nothing has happened yet.</HomeEmpty>}
            </HomeCard>
          </div>
        </div>
      ) : null}

      {view === "attendance" ? (
        <div className={columns}>
          <div className="grid min-w-0 gap-[14px]">
            {attendanceCard("md:hidden")}
            <HomeCard icon={<FaCalendarDay />} iconClassName={TONE.purple} title="Calendar" subtitle="Tap a day to see its record">
              <MonthCalendar year={attendanceYear} month={attendanceMonth} cells={calendarCells} selected={selectedCalendarDay}
                onSelect={(day) => setSelectedCalendarDay((d) => (d === day ? null : day))}
                onMonth={(m, y) => { setSelectedCalendarDay(null); setAttendanceMonth(m); setAttendanceYear(y); }} />
            </HomeCard>
            <HomeCard icon={<FaListUl />} iconClassName={TONE.blue} title="Day records" subtitle={selectedCalendarDay ? `${selectedCalendarDay} ${month}` : month}
              action={(
                <div className="flex gap-1.5">
                  {selectedCalendarDay ? <button type="button" onClick={() => setSelectedCalendarDay(null)} className={MINI}>Whole month</button> : null}
                  <button type="button" onClick={refreshAttendance} disabled={attendanceLoading || attendanceRefreshing} aria-label="Refresh attendance" className={`${MINI} w-8 px-0!`}><FaArrowRotateRight className={attendanceRefreshing ? "animate-spin" : ""} aria-hidden /></button>
                </div>
              )}>
              <Notice error={attendanceError} />
              {attendanceLoading ? <Loading rows={4} /> : records.length ? (
                <ul className="grid gap-2 md:max-h-[480px] md:grid-cols-2 md:overflow-y-auto md:[scrollbar-width:thin]">
                  {records.map((row, i) => (
                    <DayRecord key={String(row.attendance_id ?? i)} row={row} status={resolveCalculatedStatusForRow(
                      { date: row.attendance_date || row.attendance_history, check_in: row.check_in, check_out: row.check_out, working_time: row.working_time, status: row.attendance_status, policy_status: row.policy_status }, monthAttendance?.statusByDate ?? new Map(),
                    )} />
                  ))}
                </ul>
              ) : attendanceError ? null : <HomeEmpty>{selectedCalendarDay ? "No punches on this day." : "No attendance records this month."}</HomeEmpty>}
            </HomeCard>
          </div>

          <div className={side}>
            <HomeCard icon={<FaChartSimple />} iconClassName={TONE.green} title="Month totals" subtitle={month}>
              {monthFacts.length ? (
                <dl className="divide-y divide-[#efe8f3] text-[12.5px] leading-5">
                  {monthFacts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5 first:pt-0"><dt className="text-[#4a4d78]">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>)}
                </dl>
              ) : <HomeEmpty>No totals for this month.</HomeEmpty>}
              <AttendanceRules orgId={orgId} />
            </HomeCard>
            <div className="grid min-w-0 gap-[14px]">
              {data.attendance_logs.length ? (
                <HomeCard icon={<FaFingerprint />} iconClassName={TONE.red} title="Latest punches" subtitle="Last 20">
                  <ul className="max-h-[300px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                    {data.attendance_logs.slice(0, 20).map((r, i) => <Row key={String(r.id ?? i)} icon={/out/i.test(String(r.action_type)) ? <FaArrowRightFromBracket /> : <FaArrowRightToBracket />} tone={/out/i.test(String(r.action_type)) ? "red" : "green"} title={formatLabel(r.action_type)} sub={formatDateTime(r.timestamp_time)} />)}
                  </ul>
                </HomeCard>
              ) : null}
              <HomeCard icon={<FaPenToSquare />} iconClassName={TONE.orange} title="Correction requests" subtitle="About attendance">
                {data.attendance_related_queries.length ? (
                  <ul className="max-h-[300px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                    {data.attendance_related_queries.map((r, i) => <Row key={String(r.id ?? i)} icon={<FaPenToSquare />} tone="orange" title={formatLabel(r.category)} sub={formatDate(r.attendance_date)} pill={<Pill value={r.query_status} />} note={r.query_message ? asText(r.query_message) : null} />)}
                  </ul>
                ) : <HomeEmpty>No requests.</HomeEmpty>}
              </HomeCard>
            </div>
          </div>
        </div>
      ) : null}

      {view === "work" ? (
        <div className={columns}>
          <div className="grid min-w-0 gap-[14px]">
            <HomeCard icon={<FaClock />} iconClassName={TONE.blue} title="Shift" subtitle="Working hours and days">
              <Notice done={shiftAssignOpen || shiftUnassignTarget ? null : shiftSuccess} error={shiftAssignOpen || shiftUnassignTarget ? null : shiftError} onClear={() => setShiftSuccess(null)} />
              {shiftsLoading ? <Loading rows={1} /> : userShifts.length ? (
                <ul className="space-y-2">
                  {userShifts.map((s) => (
                    <Row key={s.id} icon={<FaClock />} tone="blue" title={asText(s.shift_name, "Unnamed shift")} sub={[hours(s.start_time, s.end_time), formatWorkingDays(s.working_days)].filter((x) => x && x !== "—").join(" · ")}
                      pill={s.is_night_shift ? <Pill value="Night" tone="purple" /> : null}
                      actions={<><button type="button" onClick={() => void openShiftAssign()} className={MINI}><FaPen aria-hidden /> Change</button><button type="button" onClick={() => { setShiftError(null); setShiftUnassignTarget(s); }} className={MINI_RED}><FaXmark aria-hidden /> Remove</button></>} />
                  ))}
                </ul>
              ) : <AddTile icon={<FaClock />} title="Assign a shift" text="Sets working hours and days" onClick={() => void openShiftAssign()} />}
            </HomeCard>

            <HomeCard icon={<FaWifi />} iconClassName={TONE.purple} title="Office networks" subtitle="IP addresses they can punch in from" action={data.ip_assignments.length ? add("Add", () => void openIpAssign()) : null}>
              <Notice done={ipAssignOpen || ipUnassignTarget ? null : ipSuccess} error={ipAssignOpen || ipUnassignTarget ? null : ipError} onClear={() => setIpSuccess(null)} />
              {data.ip_assignments.length ? (
                <ul className="grid gap-2 md:grid-cols-2">
                  {data.ip_assignments.map((r, i) => (
                    <Row key={String(r.id ?? i)} icon={<FaWifi />} title={asText(r.ip_address ?? r.org_ip_address)} sub={asText(r.ip_label ?? r.org_ip_label, "No label")}
                      pill={<button type="button" onClick={() => { setIpError(null); setIpUnassignTarget(r); }} className={MINI_RED}><FaXmark aria-hidden /> Remove</button>} />
                  ))}
                </ul>
              ) : <AddTile icon={<FaWifi />} title="Assign an office IP" text="Lets them mark attendance from that network" onClick={() => void openIpAssign()} />}
            </HomeCard>

            <HomeCard icon={<FaShieldHalved />} iconClassName={TONE.green} title="References" subtitle="Checks with previous employers" action={bgvReferences.length ? add("Add", openReferenceAdd) : null}>
              <Notice done={referencePopup ? null : referenceSuccess} error={referencePopup ? null : referenceError} onClear={() => setReferenceSuccess(null)} />
              {bgvLoading ? <Loading rows={1} /> : bgvReferences.length ? (
                <ul className="grid gap-2 md:grid-cols-2">
                  {bgvReferences.map((r) => (
                    <Row key={r.id} icon={<FaBuilding />} tone="green" title={r.previous_company_name} sub={<>{r.person_name} · {bgvPersonRoleLabel(r.person_role)}<br />{r.person_contact_email}</>} pill={<Pill value={bgvStatusLabel(r.verification_status)} />}
                      actions={(
                        <>
                          <button type="button" onClick={() => void openReferenceView(r)} className={MINI}><FaEye aria-hidden /> View</button>
                          <button type="button" onClick={() => openReferenceEdit(r)} className={MINI}><FaPen aria-hidden /> Edit</button>
                          {viewerCanManageExit && canShowBgvVerifyButton(r.verification_status) ? <button type="button" onClick={() => openReferenceVerify(r)} className={MINI}><FaUserCheck aria-hidden /> Update status</button> : null}
                        </>
                      )} />
                  ))}
                </ul>
              ) : <AddTile icon={<FaShieldHalved />} title="Add a reference" text="A previous employer we can contact" onClick={openReferenceAdd} />}
            </HomeCard>
          </div>

          <div className={side}>
            <HomeCard icon={<FaPlane />} iconClassName={TONE.green} title="Leave balance" subtitle="Days left">
              {data.leave_balance.length ? (
                <ul className="max-h-[300px] space-y-3 overflow-y-auto [scrollbar-width:thin]">
                  {data.leave_balance.map((r, i) => {
                    const total = asNumber(r.total_leaves), left = asNumber(r.remaining_leaves);
                    return (
                      <li key={String(r.id ?? i)}>
                        <div className="flex items-baseline justify-between gap-3 text-[12.5px] leading-5"><span className="truncate text-[#23265a]">{formatMonthYear(r.month, r.year)}</span><span className="shrink-0 tabular-nums text-[#4a4d78]"><b className="text-[13.5px] font-bold text-[#0b0b4f]">{left}</b> of {total}</span></div>
                        <div className="mt-1 h-[7px] overflow-hidden rounded-full bg-[#e6e2ee]"><div className="h-full rounded-full bg-[#0b9a55]" style={{ width: `${total ? Math.min(100, Math.max(0, (left / total) * 100)) : 0}%` }} /></div>
                      </li>
                    );
                  })}
                </ul>
              ) : <HomeEmpty>No leave balance yet.</HomeEmpty>}
            </HomeCard>
            <HomeCard icon={<FaCalendarDay />} iconClassName={TONE.yellow} title="Leave requests" subtitle={data.leave_queries.length ? `${data.leave_queries.length} so far` : "None so far"}>
              {data.leave_queries.length ? (
                <ul className="max-h-[360px] space-y-2 overflow-y-auto [scrollbar-width:thin]">
                  {data.leave_queries.map((r, i) => <Row key={String(r.id ?? i)} icon={<FaPlane />} tone="yellow" title={`${formatLabel(r.leave_type)} leave`} sub={`${formatDate(r.start_date)}${r.end_date ? ` – ${formatDate(r.end_date)}` : ""}`} pill={<Pill value={r.status} />} note={r.reason ? asText(r.reason) : null} />)}
                </ul>
              ) : <HomeEmpty>No leave requests.</HomeEmpty>}
            </HomeCard>
          </div>
        </div>
      ) : null}

      {view === "files" ? (
        <div className="grid items-start gap-[14px] xl:grid-cols-2">
          <HomeCard icon={<FaFileLines />} iconClassName={TONE.blue} title="Documents" subtitle={latestDocuments.length ? `${latestDocuments.length} on file` : "ID proof and certificates"} className="min-w-0" action={latestDocuments.length ? add("Add", () => openDocumentUpload(false)) : null}>
            <Notice done={documentPopup ? null : documentSuccess} onClear={() => setDocumentSuccess(null)} />
            {latestDocuments.length ? (
              <ul className="space-y-2">
                {latestDocuments.map((d, i) => {
                  const url = d.doc_url ? String(d.doc_url) : null;
                  const name = asText(d.document_name, "Document");
                  return (
                    <Row key={String(d.id ?? i)} icon={<FaFileLines />} tone="blue" title={name} sub={`${documentLabel(d.document_type)} · ${formatDate(d.created_at)}`}
                      actions={(
                        <>
                          {url ? <a href={url} target="_blank" rel="noopener noreferrer" className={MINI}><FaEye aria-hidden /> View</a> : null}
                          {url ? <a href={url} target="_blank" rel="noopener noreferrer" download className={MINI}><FaDownload aria-hidden /> Download</a> : null}
                          <button type="button" onClick={() => openDocumentUpdate(d)} className={MINI}><FaPen aria-hidden /> Replace</button>
                          <button type="button" onClick={() => openDocumentDelete(d)} aria-label={`Delete ${name}`} className={MINI_RED}><FaTrashCan aria-hidden /><span className="max-sm:hidden">Delete</span></button>
                        </>
                      )} />
                  );
                })}
              </ul>
            ) : <AddTile icon={<FaFileArrowUp />} title="Upload documents" text="ID proof, passbook, photos and certificates" onClick={() => openDocumentUpload(true)} />}
          </HomeCard>

          <HomeCard icon={<FaLaptop />} iconClassName={TONE.purple} title="Assets" subtitle={data.assets.length ? `${data.assets.length} on record` : "Laptops, phones and other equipment"} className="min-w-0" action={data.assets.length ? add("Add", openAssetAdd) : null}>
            <Notice done={assetPopup ? null : assetSuccess} error={assetPopup ? null : assetError} onClear={() => setAssetSuccess(null)} />
            {data.assets.length ? (
              <ul className="space-y-2">
                {data.assets.map((a, i) => {
                  const handover = handoverByAssetId.get(Number(a.id)) ?? null;
                  const canReturn = hasOpenExit && String(handover?.handover_status ?? "").toLowerCase() === "handover_completed" && !a.is_returned && String(a.asset_status ?? "").toLowerCase() === "active";
                  return (
                    <Row key={String(a.id ?? i)} title={asText(a.asset_name, "Asset")} sub={`${formatLabel(a.asset_type)} · Given ${formatDate(a.assigned_at ?? a.created_at)}`} note={a.asset_summary ? asText(a.asset_summary) : null} pill={<Pill value={a.asset_status} />}
                      picture={<AssetPicture type={a.asset_type ? String(a.asset_type) : null} url={a.asset_image_url ? String(a.asset_image_url) : null} name={asText(a.asset_name, "Asset")} className="h-10 w-10 shrink-0 rounded-xl" iconClassName="text-[16px]" />}
                      actions={(
                        <>
                          <button type="button" onClick={() => void openAssetView(a)} className={MINI}><FaEye aria-hidden /> View</button>
                          <button type="button" onClick={() => openAssetEdit(a)} className={MINI}><FaPen aria-hidden /> Edit</button>
                          <button type="button" onClick={() => openAssetStatus(a)} className={MINI}><FaArrowRotateRight aria-hidden /> Status</button>
                          {hasOpenExit ? <button type="button" onClick={() => void openAssetHandover(a)} className={MINI}><FaUserGroup aria-hidden /> {a.returned_to_id || handover ? "Handover" : "Assign handover"}</button> : null}
                          {canReturn ? <button type="button" onClick={() => openAssetReturnCompleted(a)} className={MINI}><FaCheck aria-hidden /> Return done</button> : null}
                        </>
                      )} />
                  );
                })}
              </ul>
            ) : <AddTile icon={<FaLaptop />} title="Assign assets" text="Laptop, phone or other equipment" onClick={openAssetAdd} />}
          </HomeCard>
        </div>
      ) : null}

      {photoZoom ? (
        <LeaveSheet icon={<FaImage />} title={photoZoom.alt} subtitle="Profile photo" onClose={() => setPhotoZoom(null)}><img src={photoZoom.imageUrl} alt={photoZoom.alt} className="max-h-[60dvh] w-full rounded-xl object-contain" /></LeaveSheet>
      ) : null}

      {completeOpen && exitRow ? (
        <LeaveSheet icon={<FaRightFromBracket />} title="Complete exit" subtitle="Only after assets and handovers are done" busy={completeBusy} onClose={() => setCompleteOpen(false)}
          footer={footer({ busy: completeBusy, onCancel: () => setCompleteOpen(false), onSave: () => void handleCompleteExitSubmit(), label: "Complete exit", doing: "Completing…" })}>
          <Notice error={completeError} />
          <Field label="Message" required><textarea rows={4} value={completeMessage} onChange={(e) => setCompleteMessage(e.target.value)} className={TEXT} /></Field>
        </LeaveSheet>
      ) : null}

      {addressAdding || addressEditing ? (
        <LeaveSheet icon={<FaHouse />} title={addressAdding ? "Add addresses" : "Edit addresses"} subtitle={employeeName} busy={addressSaving} onClose={cancelAddressForm}
          footer={footer({ busy: addressSaving, onCancel: cancelAddressForm, onSave: () => void (addressAdding ? submitAddressAdd() : submitAddressEdit()), label: "Save addresses", doing: "Saving…" })}>
          <Notice error={addressError} />
          <div className="space-y-4">
            {addressDrafts.map((d, i) => (
              <Fragment key={d.address_type}>
                <AddressForm draft={d} disabled={addressAdding && i === 1 && sameAsPermanent} onChange={(field, value) => updateAddressDraft(i, field, value)} />
                {addressAdding && i === 0 ? (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#f1ecff] px-3.5 py-2.5 text-[12.5px] font-semibold"><input type="checkbox" checked={sameAsPermanent} onChange={(e) => toggleSameAsPermanent(e.target.checked)} className="h-4 w-4 accent-[#5a34cb]" /> Current address is the same</label>
                ) : null}
              </Fragment>
            ))}
          </div>
        </LeaveSheet>
      ) : null}

      {bankFormOpen ? (
        <LeaveSheet icon={<FaBuildingColumns />} title={bankFormMode === "add" ? "Add bank details" : "Edit bank details"} subtitle={employeeName} busy={bankSaving} onClose={closeBankForm}
          footer={footer({ busy: bankSaving, onCancel: closeBankForm, onSave: () => void submitBankForm(), label: "Save bank details", doing: "Saving…" })}>
          <Notice error={bankError} />
          <BankFields form={bankForm} onChange={(patch) => setBankForm((f) => ({ ...f, ...patch }))} />
        </LeaveSheet>
      ) : null}

      {documentUploadOpen ? (
        <LeaveSheet icon={<FaFileArrowUp />} title={documentUploadInitial ? "Upload documents" : "Add documents"} subtitle="PNG, JPG or PDF, up to 5 MB each" busy={documentSaving} onClose={closeDocumentUpload}
          footer={footer({ busy: documentSaving, off: !documentUploadFields.length, onCancel: closeDocumentUpload, onSave: () => void submitDocumentUpload(), label: "Upload", doing: "Uploading…" })}>
          <Notice error={documentError} />
          {documentUploadFields.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {documentUploadFields.map((f) => (
                <FileField key={f.field} label={f.label} required={documentUploadInitial && f.requiredForInitial} hint={f.hint} file={docFiles[f.field]} disabled={documentSaving}
                  onPick={(file) => setDocFiles((prev) => { const next = { ...prev }; if (file) next[f.field] = file; else delete next[f.field]; return next; })} />
              ))}
            </div>
          ) : <HomeEmpty>Every document is already on file. Use Replace to change one.</HomeEmpty>}
        </LeaveSheet>
      ) : null}

      {documentUpdateTarget ? (
        <LeaveSheet icon={<FaPen />} title="Replace document" subtitle={`${documentLabel(documentUpdateTarget.document_type)} · ${asText(documentUpdateTarget.document_name, "Document")}`} busy={documentSaving} onClose={closeDocumentUpdate}
          footer={footer({ busy: documentSaving, onCancel: closeDocumentUpdate, onSave: () => void submitDocumentUpdate(), label: "Replace file", doing: "Saving…" })}>
          <Notice error={documentError} />
          <FileField label="New file" required hint="PNG, JPG or PDF. The current file is replaced" file={documentUpdateFile} onPick={setDocumentUpdateFile} disabled={documentSaving} />
        </LeaveSheet>
      ) : null}

      {documentDeleteTarget ? (
        <LeaveSheet icon={<FaTrashCan />} title="Delete document?" busy={documentSaving} onClose={closeDocumentDelete}
          footer={footer({ busy: documentSaving, danger: true, onCancel: closeDocumentDelete, onSave: () => void confirmDocumentDelete(), label: "Delete document", doing: "Deleting…" })}>
          <Notice error={documentError} />
          <p className="text-[13px] leading-6"><b>{asText(documentDeleteTarget.document_name, "This document")}</b> ({documentLabel(documentDeleteTarget.document_type)}) will be deleted for good.</p>
        </LeaveSheet>
      ) : null}

      {assetAddOpen ? (
        <LeaveSheet icon={<FaLaptop />} title="Assign assets" subtitle={employeeName} busy={assetSaving} onClose={closeAssetAdd}
          footer={footer({ busy: assetSaving, onCancel: closeAssetAdd, onSave: () => void submitAssetAdd(), label: "Assign", doing: "Saving…" })}>
          <Notice error={assetError} />
          <div className="space-y-3">
            {assetDraftRows.map((row, i) => (
              <section key={row.key} className="rounded-2xl border border-[#e9e0ee] bg-white/70 p-3.5">
                <header className="mb-3 flex items-center justify-between"><h3 className="text-[13px] font-bold">Asset {i + 1}</h3>
                  {assetDraftRows.length > 1 ? <button type="button" onClick={() => setAssetDraftRows((rows) => rows.filter((r) => r.key !== row.key))} className={MINI_RED}><FaTrashCan aria-hidden /> Remove</button> : null}</header>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Name" required full><input value={row.asset_name} onChange={(e) => setDraftRow(row.key, { asset_name: e.target.value })} placeholder="e.g. MacBook Pro 14" className={INPUT} /></Field>
                  <Field label="Type" required><select value={row.asset_type} onChange={(e) => setDraftRow(row.key, { asset_type: e.target.value })} className={INPUT}>{EMPLOYEE_ASSET_TYPES.map((t) => <option key={t} value={t}>{formatLabel(t)}</option>)}</select></Field>
                  <Field label="Handover date"><input type="datetime-local" value={row.handover_date_time} onChange={(e) => setDraftRow(row.key, { handover_date_time: e.target.value })} className={INPUT} /></Field>
                  <Field label="Notes" full><textarea rows={2} value={row.asset_summary} onChange={(e) => setDraftRow(row.key, { asset_summary: e.target.value })} placeholder="Serial number, condition, accessories" className={TEXT} /></Field>
                  <div className="sm:col-span-2"><FileField label="Photo or PDF" webp file={row.file} onPick={(file) => setDraftRow(row.key, { file })} disabled={assetSaving} /></div>
                </div>
              </section>
            ))}
            <button type="button" onClick={() => setAssetDraftRows((rows) => [...rows, createEmptyAssetDraft()])} className={`${BTN.plain} w-full`}><FaPlus aria-hidden /> Another asset</button>
          </div>
        </LeaveSheet>
      ) : null}

      {assetViewLoading || assetViewTarget ? (
        <LeaveSheet icon={<FaLaptop />} title={asText(assetViewTarget?.asset_name, "Asset")} subtitle={assetViewTarget ? formatLabel(assetViewTarget.asset_type) : "Loading…"} onClose={closeAssetView}>
          {assetViewLoading || !assetViewTarget ? <Loading rows={3} /> : (
            <div className="space-y-3">
              {assetViewTarget.asset_image_url ? (isPdf(assetViewTarget.asset_image_url)
                ? <a href={assetViewTarget.asset_image_url} target="_blank" rel="noopener noreferrer" className={LINK}><FaFileLines aria-hidden /> Open the attached PDF</a>
                : <img src={assetViewTarget.asset_image_url} alt="" className="max-h-52 w-full rounded-xl border border-[#e9e0ee] bg-white object-contain" />) : null}
              <dl className="grid gap-2.5 min-[420px]:grid-cols-2">
                <Fact label="Status" value={formatLabel(assetViewTarget.asset_status)} icon={<FaCheck />} tone="green" />
                <Fact label="Returned" value={assetViewTarget.is_returned ? "Yes" : "No"} icon={<FaArrowRotateRight />} tone="orange" />
                <Fact label="Handover date" value={formatDateTime(assetViewTarget.handover_date_time)} icon={<FaCalendarDay />} tone="purple" />
                <Fact label="Added" value={formatDateTime(assetViewTarget.created_at)} icon={<FaCalendarDay />} tone="blue" />
                <Fact label="Updated" value={formatDateTime(assetViewTarget.updated_at)} icon={<FaClockRotateLeft />} tone="yellow" />
              </dl>
              {assetViewTarget.asset_summary ? <p className="rounded-xl bg-[#f6f2ff] px-3.5 py-2.5 text-[12.5px] leading-5">{assetViewTarget.asset_summary}</p> : null}
            </div>
          )}
        </LeaveSheet>
      ) : null}

      {assetEditTarget ? (
        <LeaveSheet icon={<FaPen />} title="Edit asset" subtitle={asText(assetEditTarget.asset_name)} busy={assetSaving} onClose={() => setAssetEditTarget(null)}
          footer={footer({ busy: assetSaving, onCancel: () => setAssetEditTarget(null), onSave: () => void submitAssetEdit(), label: "Save changes", doing: "Saving…" })}>
          <Notice error={assetError} />
          <div className="space-y-3">
            <Field label="Name"><input value={assetEditDraft.asset_name} onChange={(e) => setAssetEditDraft((d) => ({ ...d, asset_name: e.target.value }))} className={INPUT} /></Field>
            <Field label="Type"><select value={assetEditDraft.asset_type} onChange={(e) => setAssetEditDraft((d) => ({ ...d, asset_type: e.target.value }))} className={INPUT}>{EMPLOYEE_ASSET_TYPES.map((t) => <option key={t} value={t}>{formatLabel(t)}</option>)}</select></Field>
            <Field label="Notes"><textarea rows={2} value={assetEditDraft.asset_summary} onChange={(e) => setAssetEditDraft((d) => ({ ...d, asset_summary: e.target.value }))} className={TEXT} /></Field>
            <FileField label="New photo or PDF" webp file={assetEditDraft.file} onPick={(file) => setAssetEditDraft((d) => ({ ...d, file }))} disabled={assetSaving} />
          </div>
        </LeaveSheet>
      ) : null}

      {assetStatusTarget ? (
        <LeaveSheet icon={<FaArrowRotateRight />} title="Asset status" subtitle={asText(assetStatusTarget.asset_name)} busy={assetSaving} onClose={() => setAssetStatusTarget(null)}
          footer={assetReturnable ? footer({ busy: assetSaving, onCancel: () => setAssetStatusTarget(null), onSave: () => void submitAssetStatus(), label: "Mark as returned", doing: "Saving…" }) : undefined}>
          <Notice error={assetError} />
          <p className="text-[13px] leading-6">It is now <b>{formatLabel(assetStatusTarget.asset_status).toLowerCase()}</b>. {assetReturnable ? "Marking it as returned records you as the person who received it." : "It cannot be made active again from here."}</p>
        </LeaveSheet>
      ) : null}

      {assetHandoverTarget ? (
        <LeaveSheet icon={<FaUserGroup />} title="Handover manager" subtitle={asText(assetHandoverTarget.asset_name)} busy={assetSaving} onClose={() => setAssetHandoverTarget(null)}
          footer={footer({ busy: assetSaving, off: assetManagersLoading, onCancel: () => setAssetHandoverTarget(null), onSave: () => void submitAssetHandover(), label: "Save handover", doing: "Saving…" })}>
          <Notice error={assetError} />
          <div className="space-y-3">
            <Field label="Who receives it"><select value={assetHandoverManagerId} disabled={assetManagersLoading} onChange={(e) => setAssetHandoverManagerId(e.target.value)} className={INPUT}><option value="">{assetManagersLoading ? "Loading…" : "Choose a manager"}</option>{assetManagers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
            <Field label="Remarks"><textarea rows={2} value={assetHandoverRemarks} onChange={(e) => setAssetHandoverRemarks(e.target.value)} className={TEXT} /></Field>
          </div>
        </LeaveSheet>
      ) : null}

      {assetReturnTarget ? (
        <LeaveSheet icon={<FaCheck />} title="Confirm return?" subtitle={asText(assetReturnTarget.asset_name)} busy={assetSaving} onClose={() => setAssetReturnTarget(null)}
          footer={footer({ busy: assetSaving, onCancel: () => setAssetReturnTarget(null), onSave: () => void confirmAssetReturnCompleted(), label: "Confirm return", doing: "Saving…" })}>
          <Notice error={assetError} />
          <p className="text-[13px] leading-6">Confirm that this asset was handed over and is back with the company.</p>
        </LeaveSheet>
      ) : null}

      {referenceAddOpen ? (
        <LeaveSheet icon={<FaShieldHalved />} title="Add a reference" subtitle={employeeName} busy={referenceSaving} onClose={closeReferenceAdd}
          footer={footer({ busy: referenceSaving, onCancel: closeReferenceAdd, onSave: () => void submitReferenceAdd(), label: "Save reference", doing: "Saving…" })}>
          <Notice error={referenceError} />
          <ReferenceFields form={referenceAddForm} onChange={(patch) => setReferenceAddForm((f) => ({ ...f, ...patch }))} />
        </LeaveSheet>
      ) : null}

      {referenceEditTarget && referenceEditForm ? (
        <LeaveSheet icon={<FaPen />} title="Edit reference" subtitle={referenceEditTarget.previous_company_name} busy={referenceSaving} onClose={closeReferenceEdit}
          footer={footer({ busy: referenceSaving, onCancel: closeReferenceEdit, onSave: () => void submitReferenceEdit(), label: "Save changes", doing: "Saving…" })}>
          <Notice error={referenceError} />
          <ReferenceFields form={referenceEditForm} onChange={(patch) => setReferenceEditForm((f) => (f ? { ...f, ...patch } : f))} />
        </LeaveSheet>
      ) : null}

      {!referenceAddOpen && (referenceViewLoading || referenceViewTarget) ? (
        <LeaveSheet icon={<FaBuilding />} title={referenceViewTarget?.previous_company_name ?? "Reference"} subtitle={referenceViewTarget ? bgvStatusLabel(referenceViewTarget.verification_status) : "Loading…"} busy={referenceViewLoading} onClose={closeReferenceView}>
          {referenceViewLoading || !referenceViewTarget ? <Loading rows={3} /> : (
            <div className="space-y-3">
              <dl className="grid gap-2.5 min-[420px]:grid-cols-2">
                <Fact label="Designation" value={asText(referenceViewTarget.designation)} icon={<FaBriefcase />} tone="orange" />
                <Fact label="Employee code there" value={asText(referenceViewTarget.employee_code)} icon={<FaIdBadge />} tone="purple" />
                <Fact label="Worked from" value={formatDate(referenceViewTarget.employment_start_date)} icon={<FaCalendarDay />} tone="green" />
                <Fact label="Worked until" value={formatDate(referenceViewTarget.employment_end_date)} icon={<FaCalendarDay />} tone="yellow" />
                <Fact label="Company email" value={asText(referenceViewTarget.company_email)} icon={<FaEnvelope />} tone="red" />
                <Fact label={bgvPersonRoleLabel(referenceViewTarget.person_role)} value={asText(referenceViewTarget.person_name)} icon={<FaUserGroup />} tone="green" />
                <Fact label="Phone" value={[referenceViewTarget.person_contact_number1, referenceViewTarget.person_contact_number2].filter(Boolean).join(" · ")} icon={<FaPhone />} tone="blue" />
                <Fact label="Contact email" value={asText(referenceViewTarget.person_contact_email)} icon={<FaEnvelope />} tone="red" />
                {referenceViewTarget.verification_by_name || referenceViewTarget.verified_at ? (
                  <><Fact label="Checked by" value={asText(referenceViewTarget.verification_by_name)} icon={<FaUserCheck />} tone="green" /><Fact label="Checked on" value={formatDateTime(referenceViewTarget.verified_at)} icon={<FaClock />} tone="blue" /></>
                ) : null}
              </dl>
              {referenceViewTarget.verification_notes ? <p className="rounded-xl bg-[#f6f2ff] px-3.5 py-2.5 text-[12.5px] leading-5">{referenceViewTarget.verification_notes}</p> : null}
            </div>
          )}
        </LeaveSheet>
      ) : null}

      {referenceVerifyTarget ? (
        <LeaveSheet icon={<FaUserCheck />} title="Update status" subtitle={referenceVerifyTarget.previous_company_name} busy={referenceSaving} onClose={closeReferenceVerify}
          footer={footer({ busy: referenceSaving, onCancel: closeReferenceVerify, onSave: () => void submitReferenceVerify(), label: "Update status", doing: "Saving…" })}>
          <Notice error={referenceError} />
          <div className="space-y-3">
            <Field label="Status"><select value={referenceVerifyStatus} onChange={(e) => setReferenceVerifyStatus(e.target.value as BackgroundVerificationStatus)} className={INPUT}>{BGV_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
            <Field label="Notes"><textarea rows={3} value={referenceVerifyNotes} onChange={(e) => setReferenceVerifyNotes(e.target.value)} placeholder="What the previous employer said" className={TEXT} /></Field>
          </div>
        </LeaveSheet>
      ) : null}

      {shiftAssignOpen ? (
        <LeaveSheet icon={<FaClock />} title={userShifts.length ? "Change shift" : "Assign a shift"} subtitle={employeeName} busy={shiftSaving} onClose={closeShiftAssign}
          footer={footer({ busy: shiftSaving, off: companyShiftsLoading || !companyShifts.length, onCancel: closeShiftAssign, onSave: () => void submitShiftAssign(), label: "Save shift", doing: "Saving…" })}>
          <Notice error={shiftError} />
          {companyShiftsLoading ? <Loading rows={3} /> : companyShifts.length ? (
            <PickList label="Shift" value={selectedShiftId} onChange={setSelectedShiftId} options={companyShifts.map((s) => ({ id: String(s.id), title: asText(s.shift_name, "Unnamed shift"), sub: [hours(s.start_time, s.end_time), formatWorkingDays(s.working_days)].filter((x) => x && x !== "—").join(" · ") }))} />
          ) : <HomeEmpty>No shifts yet. Create one in the organization settings first.</HomeEmpty>}
        </LeaveSheet>
      ) : null}

      {shiftUnassignTarget ? (
        <LeaveSheet icon={<FaClock />} title="Remove shift?" subtitle={employeeName} busy={shiftSaving} onClose={() => setShiftUnassignTarget(null)}
          footer={footer({ busy: shiftSaving, danger: true, onCancel: () => setShiftUnassignTarget(null), onSave: () => void confirmShiftUnassign(), label: "Remove shift", doing: "Removing…" })}>
          <Notice error={shiftError} />
          <p className="text-[13px] leading-6"><b>{asText(shiftUnassignTarget.shift_name, "This shift")}</b> and its attendance rules will no longer apply to {employeeName}.</p>
        </LeaveSheet>
      ) : null}

      {ipAssignOpen ? (
        <LeaveSheet icon={<FaWifi />} title="Assign an office IP" subtitle={employeeName} busy={ipSaving} onClose={closeIpAssign}
          footer={footer({ busy: ipSaving, off: companyIpsLoading || !availableCompanyIps.length, onCancel: closeIpAssign, onSave: () => void submitIpAssign(), label: "Assign IP", doing: "Saving…" })}>
          <Notice error={ipError} />
          {companyIpsLoading ? <Loading rows={3} /> : availableCompanyIps.length ? (
            <PickList label="Office IP" value={selectedIpId} onChange={setSelectedIpId} options={availableCompanyIps.map((ip) => ({ id: String(ip.id), title: ip.ip_address, sub: ip.label?.trim() || "No label" }))} />
          ) : <HomeEmpty>{companyIps.length ? "Every office IP is already assigned." : "No office IPs yet. Add one in the organization settings first."}</HomeEmpty>}
        </LeaveSheet>
      ) : null}

      {ipUnassignTarget ? (
        <LeaveSheet icon={<FaWifi />} title="Remove office IP?" subtitle={employeeName} busy={ipSaving} onClose={() => setIpUnassignTarget(null)}
          footer={footer({ busy: ipSaving, danger: true, onCancel: () => setIpUnassignTarget(null), onSave: () => void confirmIpUnassign(), label: "Remove IP", doing: "Removing…" })}>
          <Notice error={ipError} />
          <p className="text-[13px] leading-6">{employeeName} will no longer be able to punch in from <b>{asText(ipUnassignTarget.ip_address ?? ipUnassignTarget.org_ip_address)}</b>.</p>
        </LeaveSheet>
      ) : null}

      <ExportAttendanceHistoryModal open={exportOpen} onClose={() => setExportOpen(false)} orgId={orgId} employee={exportEmployee} />
    </div>
  );
}
