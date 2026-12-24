import { CalendarCheck, ClipboardCheck, MessageCircle, UserPlus, Users, Wallet } from "lucide-react";

import attendance from "../_assets/screen-app-attendance.webp";
import home from "../_assets/screen-app-home.webp";
import manage from "../_assets/screen-app-manage.webp";
import { SITE } from "../_lib/site";
import { EnquireButton } from "./Enquiry";
import { Phone } from "./Screens";

const EMPLOYEES = [
  { icon: CalendarCheck, text: "See each day's punches, hours and late marks" },
  { icon: Wallet, text: "Check leave balance and salary, and apply for leave" },
  { icon: MessageCircle, text: "Get tasks and chat with the team" },
];
const MANAGERS = [
  { icon: Users, text: "See who is in, late, absent or on leave today" },
  { icon: ClipboardCheck, text: "Approve leave and attendance corrections" },
  { icon: UserPlus, text: "Add new hires, assign tasks and manage payroll" },
];

export default function AppSection() {
  const stores = [["Google Play", SITE.appLinks.android], ["App Store", SITE.appLinks.ios]].filter(([, url]) => url);
  return (
    <section id="app" className="on-dark night relative overflow-hidden">
      <span aria-hidden data-depth="90" className="glow -right-32 top-10 bg-[#ff8c6e]" />
      <span aria-hidden data-depth="-70" className="glow -left-40 bottom-0 bg-[#8b5cf6]" />
      <div className="wrap relative grid items-center gap-14 pt-20 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pt-0">
        <div className="lg:py-28">
          <h2 className="t-h2">The whole portal, on Android and iPhone</h2>
          <p className="t-lead mt-5 max-w-xl">The HRMS Portal app uses the same account and the same records as the website. HR decides which pages each person can open.</p>
          <div className="mt-10 grid gap-9 sm:grid-cols-2">
            {([["For employees", EMPLOYEES], ["For HR and managers", MANAGERS]] as const).map(([title, items]) => (
              <div key={title}>
                <h3 className="t-h4 border-b border-white/20 pb-3">{title}</h3>
                <ul data-reveal-group className="mt-4 space-y-4">
                  {items.map(({ icon: Icon, text }) => <li key={text} className="flex gap-3"><Icon className="mt-1 h-[1.125rem] w-[1.125rem] flex-none text-[var(--sun)]" strokeWidth={1.6} aria-hidden />{text}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            {stores.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="btn btn-light">{name}</a>)}
            <EnquireButton topic="Mobile app" className={stores.length ? "btn btn-ghost-dark" : "btn btn-light"}>Get the app for your team</EnquireButton>
          </div>
        </div>
        <div className="relative mx-auto h-[21rem] w-full max-w-[36rem] sm:h-[34rem] lg:h-[46rem]">
          <div data-depth="30" className="absolute left-0 top-[24%] w-[37%]"><Phone src={attendance} alt="Attendance screen in the app with the month's calendar" /></div>
          <div data-depth="30" className="absolute right-0 top-[24%] w-[37%]"><Phone src={manage} alt="Manager's home screen in the app with who came in today" /></div>
          <div data-depth="90" className="absolute left-1/2 top-[10%] w-[44%] -translate-x-1/2"><Phone src={home} alt="Employee home screen in the app with today's check-in" /></div>
        </div>
      </div>
    </section>
  );
}
