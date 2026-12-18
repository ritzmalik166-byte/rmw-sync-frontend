/**
 * All landing-page copy and pricing configuration lives here.
 * Edit prices, plans, add-ons and FAQs in this one file.
 */

export const NAV_SECTIONS = [
  { id: "about", label: "Product" },
  { id: "features", label: "Features" },
  { id: "tour", label: "Tour" },
  { id: "compare", label: "Why RMW-HR" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact" },
] as const;

export const HERO_STATS = [
  { value: 5, suffix: "s", label: "Biometric sync interval" },
  { value: 16, suffix: "+", label: "HR modules in one suite" },
  { value: 3, suffix: "-level", label: "Permission control" },
  { value: 100, suffix: "%", label: "Web + Android ready" },
];

export const INDUSTRIES = [
  "IT & Software",
  "Manufacturing",
  "Real Estate",
  "Media & Agencies",
  "Healthcare",
  "Retail Chains",
  "Logistics",
  "Education",
  "BFSI",
  "Hospitality",
  "Startups",
  "Consulting",
];

export const LIFECYCLE = [
  { step: "01", title: "Onboard", text: "Profiles, documents, background checks and references in one place." },
  { step: "02", title: "Attend", text: "Biometric punches and IP-safe web check-ins land in real time." },
  { step: "03", title: "Time-off", text: "Leave, comp-off and regularization with multi-level approvals." },
  { step: "04", title: "Collaborate", text: "Teams, tasks and built-in chat keep work moving." },
  { step: "05", title: "Payroll", text: "Payroll-ready attendance sheets, salary and bank details." },
  { step: "06", title: "Exit", text: "Structured offboarding with tracked asset handover." },
];

export type FeatureGroup = {
  key: string;
  label: string;
  tagline: string;
  items: { title: string; text: string }[];
};

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: "attendance",
    label: "Attendance",
    tagline: "Every punch, every status, calculated automatically.",
    items: [
      { title: "Biometric device sync", text: "eSSL / eTimeTrack punches stream to the cloud every 5 seconds through a secure on-prem agent." },
      { title: "IP-restricted web check-in", text: "Employees check in from browser or app only from whitelisted office networks." },
      { title: "Smart status engine", text: "Present, Late, Half Day, Short Leave and Absent detected from punches and worked hours." },
      { title: "Shift & holiday calendars", text: "Day and night shifts, late-after rules, working days and company holidays." },
      { title: "Attendance analytics", text: "Daily-hours and monthly-activity charts for every employee." },
      { title: "Payroll-ready Excel export", text: "Monthly sheets with lates-to-leave conversion and payroll exceptions applied." },
    ],
  },
  {
    key: "timeoff",
    label: "Leave & Time-off",
    tagline: "Policies that run themselves.",
    items: [
      { title: "Custom leave types", text: "Paid, unpaid and custom leave types per organisation." },
      { title: "Auto leave allocation", text: "Scheduled allocation engine keeps balances accurate." },
      { title: "Multi-level approvals", text: "Assigned reviewers approve or reject with full history." },
      { title: "Regularization tokens", text: "Monthly tokens for missed punches with manager + HR review." },
      { title: "Comp-off management", text: "Claim comp-off for a worked holiday with attendance as proof." },
      { title: "Self-service balances", text: "Employees always see what they have left." },
    ],
  },
  {
    key: "people",
    label: "People",
    tagline: "A complete, verified record for every employee.",
    items: [
      { title: "Employee directory", text: "Profiles, roles, contact, address and photo in one view." },
      { title: "Document vault", text: "Secure cloud storage for IDs, offer letters and certificates." },
      { title: "Background verification", text: "Track verification checks and status per employee." },
      { title: "Previous-company references", text: "Capture and review referees during hiring." },
      { title: "Onboarding wizard", text: "Guided setup including the initial leave schedule." },
      { title: "Biometric code mapping", text: "Link portal users to device employee codes in a click." },
    ],
  },
  {
    key: "work",
    label: "Teams & Work",
    tagline: "Structure, tasks and conversation, together.",
    items: [
      { title: "Teams & team leads", text: "Create teams, assign leaders and see team attendance." },
      { title: "Task management", text: "Assign tasks individually or in bulk and track completion." },
      { title: "Sync Connection chat", text: "Real-time 1-to-1 and group chat with read receipts." },
      { title: "Online presence", text: "See who is active, with typing indicators." },
      { title: "Media sharing", text: "Share files and images inside conversations." },
      { title: "Team activity", text: "Activity feed and exit reports per team member." },
    ],
  },
  {
    key: "payroll",
    label: "Payroll & Exit",
    tagline: "Clean inputs in, clean exits out.",
    items: [
      { title: "Salary structures", text: "Register and update salary for each employee." },
      { title: "Bank information", text: "Store bank details securely for payouts." },
      { title: "Exit workflow", text: "In Process → Completed / Cancelled, with corrections." },
      { title: "Asset tracking", text: "Know which laptop, card or device each person holds." },
      { title: "Handover manager", text: "Assign a manager and resolve handover queries." },
      { title: "Exit reports", text: "A full audit trail of every offboarding." },
    ],
  },
  {
    key: "admin",
    label: "Admin & Security",
    tagline: "Enterprise-grade control, small-team simplicity.",
    items: [
      { title: "Custom roles", text: "Create any role your organisation needs." },
      { title: "3-level permissions", text: "Organisation, role and employee-level access with sub-feature actions." },
      { title: "Dynamic menus", text: "Every user sees only what they are allowed to use." },
      { title: "Multi-organisation", text: "Run several companies from a single platform." },
      { title: "JWT + bcrypt security", text: "Token-based auth, hashed passwords and transactional writes." },
      { title: "Activity logs", text: "Track user and management actions for audits." },
    ],
  },
];

export type CompareValue = "yes" | "partial" | "no";

export const COMPARE_COLUMNS = ["Why RMW-HR", "Registers & Excel", "Typical HRMS"] as const;

export const COMPARE_ROWS: { feature: string; values: [CompareValue, CompareValue, CompareValue] }[] = [
  { feature: "Real-time biometric device sync", values: ["yes", "no", "partial"] },
  { feature: "IP-restricted web & mobile check-in", values: ["yes", "no", "partial"] },
  { feature: "Automatic late / half-day / short-leave rules", values: ["yes", "no", "yes"] },
  { feature: "Regularization tokens with 2-step approval", values: ["yes", "no", "partial"] },
  { feature: "Comp-off with attendance proof", values: ["yes", "no", "partial"] },
  { feature: "Exit & asset handover workflow", values: ["yes", "no", "partial"] },
  { feature: "Built-in team chat & presence", values: ["yes", "no", "no"] },
  { feature: "Organisation + role + employee permissions", values: ["yes", "no", "partial"] },
  { feature: "Android app included", values: ["yes", "no", "partial"] },
  { feature: "Free plan for small teams", values: ["yes", "yes", "no"] },
  { feature: "Setup in under a day", values: ["yes", "yes", "no"] },
];

export const DIFFERENTIATORS = [
  { title: "Hardware meets cloud", text: "Your existing biometric devices keep working. We sync them, you stop exporting CSVs." },
  { title: "One suite, not five tools", text: "Attendance, leave, tasks, chat, payroll inputs and exits share one employee record." },
  { title: "Priced for Indian teams", text: "Start free, pay in rupees and only switch on the modules you actually use." },
];

/* ------------------------------------------------------------------ */
/* Pricing                                                              */
/* ------------------------------------------------------------------ */

export type PlanKey = "basic" | "medium" | "pro" | "proplus";

export type Plan = {
  key: PlanKey;
  name: string;
  monthly: number; // INR per month, billed monthly
  maxEmployees: number | null; // null = unlimited
  blurb: string;
  highlight?: boolean;
  includes: string[];
  includedAddOns: AddOnKey[];
};

export type AddOnKey = "biometric" | "payroll" | "exit" | "chat" | "android" | "support";

export type AddOn = { key: AddOnKey; name: string; monthly: number; text: string };

/** Yearly billing discount (0.2 = 20% off). */
export const YEARLY_DISCOUNT = 0.2;

export const PLANS: Plan[] = [
  {
    key: "basic",
    name: "Basic",
    monthly: 0,
    maxEmployees: 10,
    blurb: "For small teams getting off paper registers.",
    includes: ["Up to 10 employees", "Web check-in with IP control", "Leave & holiday calendar", "Shifts & attendance history", "Email support"],
    includedAddOns: [],
  },
  {
    key: "medium",
    name: "Medium",
    monthly: 499,
    maxEmployees: 50,
    blurb: "For growing offices that need approvals and reports.",
    includes: ["Up to 50 employees", "Everything in Basic", "Regularization & comp-off", "Teams & task management", "Excel attendance export"],
    includedAddOns: ["android"],
  },
  {
    key: "pro",
    name: "Pro",
    monthly: 999,
    maxEmployees: 200,
    blurb: "For companies running HR end-to-end on Why RMW-HR.",
    highlight: true,
    includes: ["Up to 200 employees", "Everything in Medium", "Biometric device sync", "Sync Connection chat", "Advanced analytics & roles"],
    includedAddOns: ["android", "biometric", "chat"],
  },
  {
    key: "proplus",
    name: "Pro+",
    monthly: 1999,
    maxEmployees: null,
    blurb: "For multi-site and multi-company operations.",
    includes: ["Unlimited employees", "Everything in Pro", "Payroll & exit management", "Multi-organisation control", "Dedicated success manager"],
    includedAddOns: ["android", "biometric", "chat", "payroll", "exit", "support"],
  },
];

export const ADD_ONS: AddOn[] = [
  { key: "biometric", name: "Biometric device sync", monthly: 299, text: "eSSL / eTimeTrack live punch sync agent" },
  { key: "payroll", name: "Payroll inputs", monthly: 249, text: "Salary, bank details, payroll sheet" },
  { key: "exit", name: "Exit & asset handover", monthly: 149, text: "Offboarding and asset return workflow" },
  { key: "chat", name: "Sync Connection chat", monthly: 149, text: "Real-time 1-to-1 and group chat" },
  { key: "android", name: "Android app", monthly: 199, text: "Branded mobile app for employees" },
  { key: "support", name: "Priority support", monthly: 499, text: "Phone + WhatsApp, 4-hour response" },
];

export const PLAN_TABLE: { group: string; rows: { label: string; values: (boolean | string)[] }[] }[] = [
  {
    group: "Core",
    rows: [
      { label: "Employees", values: ["10", "50", "200", "Unlimited"] },
      { label: "Web & IP-restricted check-in", values: [true, true, true, true] },
      { label: "Shifts, holidays & leave types", values: [true, true, true, true] },
      { label: "Attendance history & charts", values: [true, true, true, true] },
    ],
  },
  {
    group: "Workflows",
    rows: [
      { label: "Regularization & comp-off", values: [false, true, true, true] },
      { label: "Teams & task management", values: [false, true, true, true] },
      { label: "Excel attendance export", values: [false, true, true, true] },
      { label: "Biometric device sync", values: ["Add-on", "Add-on", true, true] },
      { label: "Sync Connection chat", values: ["Add-on", "Add-on", true, true] },
      { label: "Payroll inputs", values: ["Add-on", "Add-on", "Add-on", true] },
      { label: "Exit & asset handover", values: ["Add-on", "Add-on", "Add-on", true] },
    ],
  },
  {
    group: "Admin & Support",
    rows: [
      { label: "Custom roles & 3-level permissions", values: [false, true, true, true] },
      { label: "Android app", values: ["Add-on", true, true, true] },
      { label: "Multi-organisation", values: [false, false, false, true] },
      { label: "Support", values: ["Email", "Email + chat", "Priority", "Dedicated manager"] },
    ],
  },
];

export const FAQS = [
  { q: "Do we need to replace our biometric machines?", a: "No. Why RMW-HR works with eSSL / eTimeTrack devices you already own. A lightweight agent on an office PC reads new punches and syncs them to the cloud every 5 seconds." },
  { q: "Can employees mark attendance from home?", a: "Only if you allow it. Web and app check-ins are validated against the office IP addresses you assign to each employee, so remote punching is blocked by default." },
  { q: "How is pricing calculated?", a: "Choose a plan based on your team size, then switch on only the add-ons you need. Yearly billing saves 20%. You can change plans or add-ons at any time." },
  { q: "Is there a free plan?", a: "Yes. The Basic plan is free forever for up to 10 employees, with no credit card required." },
  { q: "Is our data secure?", a: "Access is protected with JWT authentication, bcrypt-hashed passwords and permission checks at organisation, role and employee level. Documents are stored on secure cloud storage." },
  { q: "Can we run multiple companies?", a: "Yes. Why RMW-HR is multi-organisation. Each company keeps its own employees, roles, shifts and policies, managed from one login on the Pro+ plan." },
  { q: "Is there a mobile app?", a: "Yes. An Android app is included from the Medium plan and available as an add-on on Basic." },
];
