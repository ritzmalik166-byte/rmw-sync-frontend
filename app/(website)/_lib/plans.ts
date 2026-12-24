/** Plans, add-ons and FAQs. Prices are in INR per month. */
export type PlanKey = "basic" | "medium" | "pro" | "proplus";
export type AddOnKey = "biometric" | "payroll" | "exit" | "chat" | "android" | "support";

export type Plan = {
  key: PlanKey;
  name: string;
  monthly: number;
  maxEmployees: number | null;
  blurb: string;
  highlight?: boolean;
  includes: string[];
  includedAddOns: AddOnKey[];
};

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
    blurb: "For companies running HR on RMW-HR.",
    highlight: true,
    includes: ["Up to 200 employees", "Everything in Medium", "Biometric device sync", "Team chat", "Advanced analytics & roles"],
    includedAddOns: ["android", "biometric", "chat"],
  },
  {
    key: "proplus",
    name: "Pro+",
    monthly: 1999,
    maxEmployees: null,
    blurb: "For multi-site and multi-company operations.",
    includes: ["Unlimited employees", "Everything in Pro", "Payroll data & exit management", "Multi-organisation control", "Dedicated success manager"],
    includedAddOns: ["android", "biometric", "chat", "payroll", "exit", "support"],
  },
];

export const ADD_ONS: { key: AddOnKey; name: string; monthly: number; text: string }[] = [
  { key: "biometric", name: "Biometric machine sync", monthly: 299, text: "Live punches from eSSL and eTimeTrack" },
  { key: "payroll", name: "Payroll data", monthly: 249, text: "Salary, bank details and payroll sheet" },
  { key: "exit", name: "Exit and asset handover", monthly: 149, text: "Exit steps and asset returns" },
  { key: "chat", name: "Team chat", monthly: 149, text: "Direct and group messages" },
  { key: "android", name: "Mobile app", monthly: 199, text: "For employees and managers" },
  { key: "support", name: "Priority support", monthly: 499, text: "Phone and WhatsApp, 4-hour response" },
];

export const PLAN_TABLE: { group: string; rows: { label: string; values: (boolean | string)[] }[] }[] = [
  {
    group: "Core",
    rows: [
      { label: "Employees", values: ["10", "50", "200", "Unlimited"] },
      { label: "Office-only web check-in", values: [true, true, true, true] },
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
      { label: "Biometric machine sync", values: ["Add-on", "Add-on", true, true] },
      { label: "Team chat", values: ["Add-on", "Add-on", true, true] },
      { label: "Payroll data", values: ["Add-on", "Add-on", "Add-on", true] },
      { label: "Exit & asset handover", values: ["Add-on", "Add-on", "Add-on", true] },
    ],
  },
  {
    group: "Admin & Support",
    rows: [
      { label: "Custom roles & permission levels", values: [false, true, true, true] },
      { label: "Mobile app", values: ["Add-on", true, true, true] },
      { label: "Several companies", values: [false, false, false, true] },
      { label: "Support", values: ["Email", "Email + chat", "Priority", "Dedicated manager"] },
    ],
  },
];

export const FAQS = [
  { q: "Do we need to buy new biometric machines?", a: "No, if you use eSSL or eTimeTrack. A small program on an office computer reads new punches from your existing setup every 5 seconds and uploads them to RMW-HR." },
  { q: "Can employees mark attendance from home?", a: "Only if you allow it. Web check-ins are accepted only from the internet connections you approve for each employee." },
  { q: "Does RMW-HR calculate and pay salaries?", a: "RMW-HR prepares the data payroll needs: salary details, bank information, paid days, leaves and deductions. You export the sheet and complete the payment in your own payroll or banking process." },
  { q: "Is there a free plan?", a: "Yes. The Basic plan is free for up to 10 employees and does not ask for a credit card." },
  { q: "How is the price calculated?", a: "Choose a plan by team size, then add only the modules you need. Yearly billing costs 20% less than paying monthly." },
  { q: "Can we manage more than one company?", a: "Yes, on the Pro+ plan. Each company keeps its own employees, roles, shifts and policies, and you open them all from one login." },
  { q: "Is there a mobile app?", a: "Yes, for Android and iPhone. Employees see attendance, leave, salary, tasks and chat, and managers approve requests from it. It is included from the Medium plan and can be added to Basic." },
  { q: "Who can see employee information?", a: "Only people you give access to. Permissions are set by company, by role and by individual employee, and passwords are stored in hashed form, never as plain text." },
];

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const monthlyPrice = (price: number, yearly: boolean) => (yearly ? Math.round(price * (1 - YEARLY_DISCOUNT)) : price);
