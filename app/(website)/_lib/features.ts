import {
  Activity, BadgeCheck, Building2, CalendarCheck, CalendarDays, ChartColumn, CircleDot, ClipboardList, Clock, Eye,
  FileSpreadsheet, FileText, Fingerprint, FolderLock, Gift, Handshake, History, IdCard, KeyRound, Landmark, Laptop,
  Layers, Link2, ListChecks, LogOut, MapPin, MessagesSquare, Moon, Paperclip, Repeat, ShieldCheck, Ticket, UserCheck,
  Users, UsersRound, Wallet, type LucideIcon,
} from "lucide-react";

export type GroupKey = "attendance" | "leave" | "people" | "teams" | "payroll" | "admin";

export type FeatureGroup = {
  key: GroupKey;
  icon: LucideIcon;
  name: string;
  /** One line, used in the menu and on the home page. */
  short: string;
  title: string;
  summary: string;
  how: string[];
  items: { icon: LucideIcon; title: string; text: string }[];
};

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: "attendance",
    icon: Fingerprint,
    name: "Attendance",
    short: "Biometric punches and office check-ins, turned into a daily status.",
    title: "Know who is in, late or absent without asking",
    summary:
      "Punches arrive from the biometric machines you already own, or from a browser check-in on your office network. Each one is compared with the employee's shift, and the day is marked.",
    how: [
      "An employee punches at the machine or checks in on the web.",
      "The punch is matched to the employee and their shift.",
      "The day is marked Present, Late, Half day, Short leave or Absent.",
    ],
    items: [
      { icon: Fingerprint, title: "Biometric machine sync", text: "Reads new punches from eSSL and eTimeTrack every 5 seconds. If the internet drops, it retries until they are uploaded." },
      { icon: MapPin, title: "Office-only web check-in", text: "Web check-in works only from the office internet connections you approve for each employee." },
      { icon: CalendarCheck, title: "Automatic daily status", text: "Late marks, half days and short leaves are worked out from punch times and hours worked." },
      { icon: Moon, title: "Shifts and holidays", text: "Set day or night shifts, late-after times, working days and your company holiday list." },
      { icon: ChartColumn, title: "Attendance charts", text: "See daily working hours and monthly activity for any employee." },
      { icon: FileSpreadsheet, title: "Monthly Excel sheet", text: "Download the month with your late and leave rules already applied." },
    ],
  },
  {
    key: "leave",
    icon: CalendarDays,
    name: "Leave and corrections",
    short: "Requests, approvals and balances that stay correct.",
    title: "Leave requests that do not get lost in chat",
    summary:
      "Employees apply from their own portal and see their balance before they ask. The right person approves, and the balance is updated for everyone.",
    how: [
      "The employee picks dates and a leave type, and sees what is left.",
      "Their assigned reviewer approves or rejects the request.",
      "The balance and attendance record reflect the decision.",
    ],
    items: [
      { icon: Layers, title: "Your own leave types", text: "Create paid, unpaid and custom leave types to match your company policy." },
      { icon: Repeat, title: "Automatic allocation", text: "Leave is credited on schedule, so HR does not update balances by hand." },
      { icon: UserCheck, title: "Assigned reviewers", text: "Choose who reviews whose leave. HR still sees every request in one list." },
      { icon: Ticket, title: "Missed-punch correction", text: "Each employee gets 2 correction requests a month, reviewed by the manager and then HR." },
      { icon: Gift, title: "Comp-off", text: "Employees claim a day off for a holiday worked. That day's attendance is attached as proof." },
      { icon: Eye, title: "Balances anyone can check", text: "Employees see what they have used and what they have left, without asking HR." },
    ],
  },
  {
    key: "people",
    icon: IdCard,
    name: "Employee records",
    short: "Profiles, documents and background checks in one file.",
    title: "One complete file for every employee",
    summary:
      "Contact details, bank information, documents and verification sit on a single profile. Nobody has to search through folders and email threads before an audit.",
    how: [
      "HR adds the employee and assigns a role, shift and leave schedule.",
      "Documents, bank details and references are added to the profile.",
      "Verification status is tracked until every check is complete.",
    ],
    items: [
      { icon: Users, title: "Employee directory", text: "Find anyone's role, contact details, address and photo in one place." },
      { icon: FolderLock, title: "Document storage", text: "Keep ID proofs, offer letters and certificates on the employee's profile." },
      { icon: BadgeCheck, title: "Background verification", text: "Record each check and follow its status for every employee." },
      { icon: Handshake, title: "Previous-employer references", text: "Save referees from past companies and record what they said." },
      { icon: ClipboardList, title: "Guided onboarding", text: "Add a new joiner step by step, including their first leave schedule." },
      { icon: Link2, title: "Biometric code matching", text: "Connect each employee to their code on the attendance machine." },
    ],
  },
  {
    key: "teams",
    icon: MessagesSquare,
    name: "Teams, tasks and chat",
    short: "Assign work and talk to the team in the same portal.",
    title: "Work and conversation next to attendance",
    summary:
      "Managers see their own team's attendance, assign tasks and message people from the same screen. There is no second app to buy or log in to.",
    how: [
      "Create a team and choose its leader.",
      "Assign tasks to one person, or to many people at once.",
      "Follow progress and discuss it in team chat.",
    ],
    items: [
      { icon: UsersRound, title: "Teams and leaders", text: "Build teams, change leaders and let each leader see their team's attendance." },
      { icon: ListChecks, title: "Task assignment", text: "Create tasks one by one or in bulk, then track status until they are done." },
      { icon: MessagesSquare, title: "Direct and group chat", text: "Message one colleague or a whole group, with replies, edits and read receipts." },
      { icon: CircleDot, title: "Who is online", text: "See which colleagues are active before you message them." },
      { icon: Paperclip, title: "File sharing", text: "Send images and files inside the conversation." },
      { icon: Activity, title: "Team activity", text: "Managers can review what has happened across their team." },
    ],
  },
  {
    key: "payroll",
    icon: Wallet,
    name: "Payroll data and exits",
    short: "Clean numbers for payday and a proper last day.",
    title: "Hand payroll the right numbers, and close exits properly",
    summary:
      "RMW-HR prepares the paid days, leaves and deductions your payroll needs. When someone leaves, it tracks the process and every asset they must return.",
    how: [
      "Salary and bank details are saved for each employee.",
      "At month end, export the sheet with paid days and deductions.",
      "When someone leaves, track the handover until it is complete.",
    ],
    items: [
      { icon: Wallet, title: "Salary details", text: "Register each employee's salary structure and update it when it changes." },
      { icon: Landmark, title: "Bank information", text: "Keep payout details on the employee's record." },
      { icon: LogOut, title: "Exit process", text: "Track each exit from start to completion, with corrections where needed." },
      { icon: Laptop, title: "Company assets", text: "Know which laptop, access card or device each person has." },
      { icon: Handshake, title: "Asset handover", text: "Assign a handover manager, raise questions and mark each item returned." },
      { icon: FileText, title: "Exit reports", text: "Open a full record of how each exit was handled." },
    ],
  },
  {
    key: "admin",
    icon: ShieldCheck,
    name: "Access and security",
    short: "Decide who can see, add, change or delete.",
    title: "Everyone sees only what they should",
    summary:
      "Set access for the company, for a role, and for one person when they need an exception. Menus adjust automatically, so people are not shown pages they cannot use.",
    how: [
      "Choose which modules the company uses.",
      "Decide what each role can view, add, update or delete.",
      "Grant or remove a permission for one person if needed.",
    ],
    items: [
      { icon: KeyRound, title: "Custom roles", text: "Create roles that match how your company works." },
      { icon: ShieldCheck, title: "Three levels of access", text: "Control permissions by company, by role and by individual employee." },
      { icon: Layers, title: "Menus that adapt", text: "Each person's menu shows only the features they can use." },
      { icon: Building2, title: "Several companies", text: "Run more than one company, each with its own staff, shifts and policies." },
      { icon: Clock, title: "Login codes", text: "Sign-in can ask for a one-time code sent by SMS or email." },
      { icon: History, title: "Activity logs", text: "Look back at what users and managers changed." },
    ],
  },
];
