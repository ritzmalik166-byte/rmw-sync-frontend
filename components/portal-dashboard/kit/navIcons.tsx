import type { LucideIcon } from "lucide-react";
import {
  Banknote, BriefcaseBusiness, Building2, CalendarCheck, CalendarDays, CalendarX2, ChartColumn, ClipboardList, Clock, Coins, Fingerprint, FileCheck, Gift, History, KeyRound, LayoutDashboard, Laptop, Leaf,
  ListChecks, LogOut, MapPin, MessageSquare, Network, PanelsTopLeft, Plane, ReceiptIndianRupee, Scale, Send, ShieldCheck, User, UserCheck, UserPlus, UserRoundCog, Users, Video, Wallet,
} from "lucide-react";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";

/** Lucide icons that follow the text size, like the icons they replace, so every menu can use them unchanged. */
const nav = (Icon: LucideIcon): SidebarIcon => {
  const NavIcon: SidebarIcon = (props) => <Icon size="1em" strokeWidth={1.8} {...props} />;
  return NavIcon;
};

export const NavDashboard = nav(LayoutDashboard);
export const NavPeople = nav(Users);
export const NavPerson = nav(User);
export const NavNewHire = nav(UserPlus);
export const NavCheck = nav(ShieldCheck);
export const NavRequests = nav(CalendarCheck);
export const NavTeams = nav(Network);
export const NavTeamSettings = nav(UserRoundCog);
export const NavRoles = nav(BriefcaseBusiness);
export const NavTasks = nav(ListChecks);
export const NavTaskList = nav(ClipboardList);
export const NavAssign = nav(UserCheck);
export const NavAttendance = nav(Fingerprint);
export const NavPunchPlaces = nav(MapPin);
export const NavCalendar = nav(CalendarDays);
export const NavLeaveTypes = nav(Plane);
export const NavShifts = nav(Clock);
export const NavHolidays = nav(Gift);
export const NavPayroll = nav(Wallet);
export const NavSandwich = nav(CalendarX2);
export const NavShiftAttendance = nav(FileCheck);
export const NavShiftSalary = nav(Coins);
export const NavOrganization = nav(Building2);
export const NavAccess = nav(KeyRound);
export const NavDashboards = nav(PanelsTopLeft);
export const NavRules = nav(Scale);
export const NavChat = nav(MessageSquare);
export const NavMeetings = nav(Video);
export const NavAssets = nav(Laptop);
export const NavHistory = nav(History);
export const NavAnalytics = nav(ChartColumn);
export const NavLeaves = nav(Leaf);
export const NavSalary = nav(ReceiptIndianRupee);
export const NavPay = nav(Banknote);
export const NavApply = nav(Send);
export const NavExit = nav(LogOut);
