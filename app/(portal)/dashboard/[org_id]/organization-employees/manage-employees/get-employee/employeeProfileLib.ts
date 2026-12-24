import type {
  BackgroundVerificationInfoPayload, BackgroundVerificationPersonRole, BackgroundVerificationReferenceItem, BackgroundVerificationStatus, EmployeeOnboardingDocumentField,
} from "@/services/adminUser";

/** Formatting, empty forms and checks for one employee's profile. */

export const WEEKDAY_META = [
  { keys: ["monday", "mon"], label: "Monday" },
  { keys: ["tuesday", "tue"], label: "Tuesday" },
  { keys: ["wednesday", "wed"], label: "Wednesday" },
  { keys: ["thursday", "thu"], label: "Thursday" },
  { keys: ["friday", "fri"], label: "Friday" },
  { keys: ["saturday", "sat"], label: "Saturday" },
  { keys: ["sunday", "sun"], label: "Sunday" },
] as const;

export function asText(value: unknown, fallback = "—"): string {
  if (value == null || value === "") return fallback;
  return String(value);
}

export function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function formatDate(value: unknown): string {
  if (value == null || value === "") return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: unknown): string {
  if (value == null || value === "") return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatLabel(value: unknown): string {
  if (value == null || value === "") return "—";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function normalizeWeekdayIndex(token: string): number {
  const normalized = token.trim().toLowerCase().replace(/_/g, "");
  for (let i = 0; i < WEEKDAY_META.length; i += 1) {
    if (WEEKDAY_META[i].keys.some((key) => normalized === key || normalized.startsWith(key))) {
      return i;
    }
  }
  return -1;
}

export function formatWorkingDays(value: unknown): string {
  if (value == null || value === "") return "—";
  const raw = String(value).trim();
  if (/ to /i.test(raw) && !raw.includes(",")) {
    return raw.replace(/\s+to\s+/gi, " To ");
  }

  const indices = [
    ...new Set(
      raw
        .split(/[,;/|]+/)
        .map((part) => normalizeWeekdayIndex(part))
        .filter((index) => index >= 0),
    ),
  ].sort((a, b) => a - b);

  if (indices.length === 0) return formatLabel(raw);

  const ranges: string[] = [];
  let rangeStart = indices[0];
  let rangeEnd = indices[0];

  for (let i = 1; i < indices.length; i += 1) {
    if (indices[i] === rangeEnd + 1) {
      rangeEnd = indices[i];
    } else {
      ranges.push(
        rangeStart === rangeEnd
          ? WEEKDAY_META[rangeStart].label
          : `${WEEKDAY_META[rangeStart].label} To ${WEEKDAY_META[rangeEnd].label}`,
      );
      rangeStart = indices[i];
      rangeEnd = indices[i];
    }
  }

  ranges.push(
    rangeStart === rangeEnd
      ? WEEKDAY_META[rangeStart].label
      : `${WEEKDAY_META[rangeStart].label} To ${WEEKDAY_META[rangeEnd].label}`,
  );

  return ranges.join(", ");
}

export function formatMonthYear(month: unknown, year: unknown): string {
  const monthNum = asNumber(month, 0);
  const yearNum = asNumber(year, 0);
  if (monthNum <= 0 || yearNum <= 0) return "—";
  const d = new Date(yearNum, monthNum - 1, 1);
  if (Number.isNaN(d.getTime())) return `${monthNum}/${yearNum}`;
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatTime(value: unknown): string {
  if (value == null || value === "") return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatWorkingTime(minutesValue: unknown): string {
  if (minutesValue === undefined || minutesValue === null || minutesValue === "") return "—";
  const minutesNum = Number(minutesValue);
  if (Number.isNaN(minutesNum) || minutesNum < 0) return String(minutesValue);
  const hours = Math.floor(minutesNum / 60);
  const minutes = minutesNum % 60;
  return `${hours}h ${minutes}m`;
}

export function getEmployeeAttendanceHref(orgId: string, employeeUserId: string): string {
  return `/dashboard/${orgId}/attendance-management/manage-attendance/0?employee_id=${encodeURIComponent(employeeUserId)}`;
}

export function buildAddressSummary(row: Record<string, unknown>): string {
  const parts = [
    row.house_number,
    row.street,
    row.is_from_village === 1 || row.is_from_village === true ? row.village_name : null,
    row.city,
    row.district,
    row.state,
    row.country,
    row.zip_code,
  ]
    .map((part) => asText(part, ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

export type AddressDraft = {
  address_id: string;
  address_type: "permanent" | "current";
  country: string;
  state: string;
  district: string;
  city: string;
  is_from_village: boolean;
  village_name: string;
  street: string;
  house_number: string;
  zip_code: string;
};

export function makeAddressDraft(row: Record<string, unknown>): AddressDraft {
  const str = (v: unknown) => (v == null ? "" : String(v));
  return {
    address_id: str(row.id ?? row.address_id),
    address_type:
      String(row.address_type ?? "").toLowerCase() === "current" ? "current" : "permanent",
    country: str(row.country),
    state: str(row.state),
    district: str(row.district),
    city: str(row.city),
    is_from_village: row.is_from_village === 1 || row.is_from_village === true,
    village_name: str(row.village_name),
    street: str(row.street),
    house_number: str(row.house_number),
    zip_code: str(row.zip_code),
  };
}

export function makeEmptyAddressDraft(addressType: "permanent" | "current"): AddressDraft {
  return {
    address_id: "",
    address_type: addressType,
    country: "",
    state: "",
    district: "",
    city: "",
    is_from_village: false,
    village_name: "",
    street: "",
    house_number: "",
    zip_code: "",
  };
}

export function copyAddressFieldValues(
  source: AddressDraft,
): Pick<
  AddressDraft,
  | "country"
  | "state"
  | "district"
  | "city"
  | "is_from_village"
  | "village_name"
  | "street"
  | "house_number"
  | "zip_code"
> {
  return {
    country: source.country,
    state: source.state,
    district: source.district,
    city: source.city,
    is_from_village: source.is_from_village,
    village_name: source.village_name,
    street: source.street,
    house_number: source.house_number,
    zip_code: source.zip_code,
  };
}

export function validateAddressDrafts(drafts: AddressDraft[], requireIds: boolean): string | null {
  if (drafts.length !== 2) {
    return "Both permanent and current addresses are required.";
  }

  for (const draft of drafts) {
    const required: [keyof AddressDraft, string][] = [
      ["country", "Country"],
      ["state", "State"],
      ["district", "District"],
      ["city", "City"],
      ["street", "Street"],
      ["house_number", "House number"],
      ["zip_code", "PIN / ZIP"],
    ];
    for (const [field, label] of required) {
      if (!String(draft[field]).trim()) {
        return `${label} is required for the ${draft.address_type} address.`;
      }
    }
    if (draft.is_from_village && !draft.village_name.trim()) {
      return `Village name is required for the ${draft.address_type} address.`;
    }
    if (requireIds && !draft.address_id) {
      return "Address reference is missing. Please refresh and try again.";
    }
  }

  const hasPermanent = drafts.some((d) => d.address_type === "permanent");
  const hasCurrent = drafts.some((d) => d.address_type === "current");
  if (!hasPermanent || !hasCurrent) {
    return "Both permanent and current addresses are required.";
  }

  return null;
}

export function maskAccountNumber(value: unknown): string {
  if (value == null || value === "") return "—";
  const raw = String(value);
  if (raw.length <= 4) return raw;
  return `•••• ${raw.slice(-4)}`;
}

export type BankInfoForm = {
  account_holder_name: string;
  account_number: string;
  bank_name: string;
  bank_branch: string;
  ifsc_code: string;
  uan_number: string;
};

export function createEmptyBankForm(): BankInfoForm {
  return {
    account_holder_name: "",
    account_number: "",
    bank_name: "",
    bank_branch: "",
    ifsc_code: "",
    uan_number: "",
  };
}

export function bankInfoFromUserInfo(info: Record<string, unknown> | null | undefined): BankInfoForm {
  return {
    account_holder_name: info?.account_holder_name != null ? String(info.account_holder_name) : "",
    account_number: info?.account_number != null ? String(info.account_number) : "",
    bank_name: info?.bank_name != null ? String(info.bank_name) : "",
    bank_branch: info?.bank_branch != null ? String(info.bank_branch) : "",
    ifsc_code: info?.ifsc_code != null ? String(info.ifsc_code) : "",
    uan_number: info?.uan_number != null ? String(info.uan_number) : "",
  };
}

export function hasEmployeeBankInfo(info: Record<string, unknown> | null | undefined): boolean {
  if (!info) return false;
  return Boolean(
    String(info.account_holder_name ?? "").trim() ||
      String(info.bank_name ?? "").trim() ||
      String(info.account_number ?? "").trim() ||
      String(info.ifsc_code ?? "").trim(),
  );
}

export function isValidIfscCode(value: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(value.trim());
}

export const EMPLOYEE_DOC_UPLOAD_FIELDS: {
  field: EmployeeOnboardingDocumentField;
  label: string;
  hint: string;
  requiredForInitial: boolean;
}[] = [
  {
    field: "user_image",
    label: "Employee photo",
    hint: "Recent photo (PNG, JPG, or PDF).",
    requiredForInitial: true,
  },
  {
    field: "user_pan_card",
    label: "PAN card",
    hint: "PAN card scan or photo.",
    requiredForInitial: true,
  },
  {
    field: "user_aadhar_front",
    label: "Aadhaar — front",
    hint: "Front side of Aadhaar.",
    requiredForInitial: true,
  },
  {
    field: "user_aadhar_back",
    label: "Aadhaar — back",
    hint: "Back side of Aadhaar.",
    requiredForInitial: true,
  },
  {
    field: "user_passbook",
    label: "Bank passbook",
    hint: "Passbook page showing account details.",
    requiredForInitial: true,
  },
  {
    field: "user_passport_photo",
    label: "Passport-size photo",
    hint: "Passport-size photograph.",
    requiredForInitial: true,
  },
  {
    field: "user_resignation_letter",
    label: "Resignation letter",
    hint: "Previous company resignation (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_appointment_letter",
    label: "Appointment letter",
    hint: "Offer or appointment letter (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_previous_company_leaving_letter",
    label: "Leaving / relieving letter",
    hint: "From previous employer (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_10th_marksheet",
    label: "10th marksheet",
    hint: "Board exam certificate (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_12th_marksheet",
    label: "12th marksheet",
    hint: "Board exam certificate (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_higher_education_marksheet",
    label: "Higher education marksheet",
    hint: "Graduation or equivalent (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_other_certificate",
    label: "Other certificate",
    hint: "Any additional certificate (optional).",
    requiredForInitial: false,
  },
  {
    field: "user_other_document",
    label: "Other document",
    hint: "Any other supporting document (optional).",
    requiredForInitial: false,
  },
];

export const documentLabel = (type: unknown) => EMPLOYEE_DOC_UPLOAD_FIELDS.find((f) => f.field === type)?.label ?? formatLabel(type);

export const MAX_ASSET_FILE_BYTES = 5 * 1024 * 1024;

export type AssetDraftRow = {
  key: string;
  asset_name: string;
  asset_type: string;
  asset_summary: string;
  handover_date_time: string;
  file: File | null;
};

export function createEmptyAssetDraft(): AssetDraftRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    asset_name: "",
    asset_type: "other",
    asset_summary: "",
    handover_date_time: "",
    file: null,
  };
}

export function formatAssetFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function assetRowIsEmpty(row: AssetDraftRow) {
  return (
    row.asset_name.trim() === "" &&
    row.asset_summary.trim() === "" &&
    row.handover_date_time.trim() === "" &&
    !row.file
  );
}

export const BGV_STATUS_OPTIONS: { value: BackgroundVerificationStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "verified", label: "Verified" },
  { value: "failed", label: "Failed" },
  { value: "unable_to_contact", label: "Unable to contact" },
];

export type ReferenceEditForm = {
  previous_company_name: string;
  company_email: string;
  employee_code: string;
  designation: string;
  employment_start_date: string;
  employment_end_date: string;
  person_name: string;
  person_role: BackgroundVerificationPersonRole;
  person_contact_number1: string;
  person_contact_number2: string;
  person_contact_email: string;
};

export function createEmptyReferenceForm(): ReferenceEditForm {
  return {
    previous_company_name: "",
    company_email: "",
    employee_code: "",
    designation: "",
    employment_start_date: "",
    employment_end_date: "",
    person_name: "",
    person_role: "hr",
    person_contact_number1: "",
    person_contact_number2: "",
    person_contact_email: "",
  };
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function refItemToEditForm(ref: BackgroundVerificationReferenceItem): ReferenceEditForm {
  return {
    previous_company_name: ref.previous_company_name ?? "",
    company_email: ref.company_email ?? "",
    employee_code: ref.employee_code ?? "",
    designation: ref.designation ?? "",
    employment_start_date: toDateInputValue(ref.employment_start_date),
    employment_end_date: toDateInputValue(ref.employment_end_date),
    person_name: ref.person_name ?? "",
    person_role: ref.person_role ?? "hr",
    person_contact_number1: ref.person_contact_number1 ?? "",
    person_contact_number2: ref.person_contact_number2 ?? "",
    person_contact_email: ref.person_contact_email ?? "",
  };
}

export function editFormToReferencePayload(form: ReferenceEditForm): BackgroundVerificationInfoPayload {
  const payload: BackgroundVerificationInfoPayload = {
    previous_company_name: form.previous_company_name.trim(),
    person_name: form.person_name.trim(),
    person_role: form.person_role,
    person_contact_number1: form.person_contact_number1.trim(),
    person_contact_email: form.person_contact_email.trim(),
  };
  if (form.company_email.trim()) payload.company_email = form.company_email.trim();
  if (form.employee_code.trim()) payload.employee_code = form.employee_code.trim();
  if (form.designation.trim()) payload.designation = form.designation.trim();
  if (form.employment_start_date) payload.employment_start_date = form.employment_start_date;
  if (form.employment_end_date) payload.employment_end_date = form.employment_end_date;
  if (form.person_contact_number2.trim()) {
    payload.person_contact_number2 = form.person_contact_number2.trim();
  }
  return payload;
}

export function isValidReferenceEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function bgvPersonRoleLabel(role: string): string {
  if (role === "hr") return "HR";
  if (role === "reporting_manager") return "Reporting manager";
  return formatLabel(role);
}

export function bgvStatusLabel(status: string): string {
  const found = BGV_STATUS_OPTIONS.find((o) => o.value === String(status).toLowerCase());
  return found?.label ?? formatLabel(status);
}

export function canShowBgvVerifyButton(status: string): boolean {
  const s = String(status).toLowerCase();
  return s !== "verified" && s !== "failed";
}

export function ipAssignmentIpId(row: Record<string, unknown>): number | null {
  const id = Number(row.ip_id);
  return Number.isFinite(id) ? id : null;
}
