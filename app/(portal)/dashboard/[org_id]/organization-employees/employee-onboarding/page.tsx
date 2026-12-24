"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { FaBoxOpen, FaBriefcase, FaCalendarDays, FaCheck, FaFileLines, FaHeartPulse, FaIdBadge, FaLocationDot, FaUserPlus, FaUsers } from "react-icons/fa6";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssignAssetsFields, ScheduleLeaveFields, useSave } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
import OnboardingScene from "@/components/portal-dashboard/employees/manage/OnboardingScene";
import { AccountStep, AddressStep, DocumentsStep, EmergencyStep, PreviousCompanyStep, type Hire } from "@/components/portal-dashboard/employees/manage/OnboardingSteps";

type StepId = "basic" | "external" | "reference" | "leave" | "assets" | "documents" | "address";

const STEPS: { id: StepId; label: string; title: string; about: string; icon: ReactNode; optional?: boolean }[] = [
  { id: "basic", label: "Account", title: "Create their account", about: "They sign in with this email and password.", icon: <FaUserPlus /> },
  { id: "external", label: "Emergency", title: "Emergency contact", about: "Who should we call if something happens?", icon: <FaHeartPulse /> },
  { id: "reference", label: "Last job", title: "Previous company", about: "Used for the background check. Skip this if it is their first job.", icon: <FaBriefcase />, optional: true },
  { id: "leave", label: "Leave", title: "Leave days", about: "Choose how many leave days they get, and how often.", icon: <FaCalendarDays />, optional: true },
  { id: "assets", label: "Assets", title: "Company equipment", about: "Laptop, phone, ID card or anything else you are giving them.", icon: <FaBoxOpen />, optional: true },
  { id: "documents", label: "Documents", title: "Documents", about: "ID proof and education certificates.", icon: <FaFileLines /> },
  { id: "address", label: "Address", title: "Home address", about: "Permanent and current address.", icon: <FaLocationDot />, optional: true },
];

export default function EmployeeOnboardingPage() {
  return <Suspense fallback={<div className="h-[420px] animate-pulse rounded-[22px] bg-white/60" aria-busy="true" />}><Onboarding /></Suspense>;
}

/** The person and the step live in the address, so a refresh carries on where it stopped. */
function Onboarding() {
  const params = useParams();
  const search = useSearchParams();
  const ctx = useManagementDashboardContext();
  const { navSections } = useManagementShell();
  const orgParam = String(params?.org_id ?? "");
  const orgId = Number(ctx?.organization?.id ?? orgParam);
  const base = `/dashboard/${orgParam}`;
  const can = (path: string) => navSections.some((s) => [s.path, ...s.children.map((c) => c.path)].includes(base + path));
  const [notice, setNotice] = useState<string | null>(null);

  const id = search.get("employee_id");
  const hire: Hire | null = id ? { id, name: search.get("employee_name")?.trim() || "this person" } : null;
  const asked = search.get("step");
  const finished = Boolean(hire) && asked === "done";
  // without a person only the first step makes sense; with one, the account already exists
  const index = !hire ? 0 : finished ? STEPS.length : Math.max(1, STEPS.findIndex((s) => s.id === asked));
  const step = STEPS[index] as (typeof STEPS)[number] | undefined;

  const skipped = (search.get("skipped") ?? "").split(",").filter(Boolean);

  function go(next: number, person: Hire | null, message: string | null, skip: string[] = []) {
    const q = person ? `?${new URLSearchParams({ employee_id: person.id, employee_name: person.name, step: STEPS[next]?.id ?? "done", ...(skip.length ? { skipped: skip.join(",") } : {}) })}` : "";
    window.history.replaceState(null, "", window.location.pathname + q);
    setNotice(message);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const next = (message: string | null) => go(index + 1, hire, message, message === null && step ? [...skipped, step.id] : skipped);
  const props = hire ? { orgId, hire, onNext: next, onSkip: () => next(null) } : null;
  const peopleHref = `${base}/organization-employees/manage-employees`;

  return (
    <div className="space-y-[14px] pb-2 text-[#0b0b4f]">
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-5 text-white shadow-[0_14px_30px_rgba(74,47,174,0.3)] sm:p-6 lg:min-h-[190px]">
        <span className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
        <span className="pointer-events-none absolute -bottom-24 left-1/4 h-52 w-52 rounded-full bg-[#8b5cf6]/35 blur-2xl" aria-hidden />
        <OnboardingScene idPrefix="ob" className="pointer-events-none absolute bottom-2 right-3 hidden h-[176px] md:block xl:right-10" />
        <OnboardingScene idPrefix="obp" className={`pointer-events-none relative -mt-1 mb-2 h-[116px] w-full md:hidden ${hire && !finished ? "hidden" : ""}`} />
        <div className="relative flex flex-col justify-center md:max-w-[52%] lg:max-w-[44%] lg:min-h-[142px] xl:max-w-[60%]">
          <h2 className="break-words text-[19.5px] font-bold leading-8 tracking-[-0.03em] sm:text-[22.5px] sm:leading-9">{finished ? `${hire!.name} is on board` : hire ? `Setting up ${hire.name}` : "Welcome someone new"}</h2>
          <p className="mt-1 max-w-[480px] text-[13px] leading-[21px] text-[#e6e0ff]">{finished ? "Everything you entered is saved." : hire ? "The account is ready. Fill in the rest one step at a time." : "Create their account first, then add the details in seven short steps."}</p>
          <div className="mt-4 max-w-[420px]">
            <p className="flex justify-between gap-3 text-[12px] font-semibold"><span>{step ? `Step ${index + 1} of ${STEPS.length}` : "All steps finished"}</span><span className="text-[#d9d2fa] lg:hidden">{step?.label}</span></p>
            <div className="mt-2 grid grid-cols-7 gap-1.5" role="progressbar" aria-label="Steps finished" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={index}>
              {STEPS.map((s, i) => <span key={s.id} className={`h-2 rounded-full transition-colors ${i < index ? (skipped.includes(s.id) ? "bg-[#ffb14d]" : "bg-[#2fe39b]") : i === index ? "bg-white" : "bg-white/20"}`} />)}
            </div>
          </div>
        </div>
      </section>

      <ol aria-label="Steps" className="hrms-card hidden grid-cols-7 gap-1 p-2 lg:grid">
        {STEPS.map((s, i) => {
          const now = i === index, missed = i < index && skipped.includes(s.id), done = i < index && !missed;
          return (
            <li key={s.id} aria-current={now ? "step" : undefined} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center xl:flex-row xl:gap-2.5 xl:px-2.5 xl:text-left ${now ? "bg-[#ece5ff]" : ""}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13.5px] ${done ? "bg-[#0b9a55] text-white" : now ? "bg-[#5a34cb] text-white" : "bg-[#efe9f5] text-[#5d608a]"}`} aria-hidden>{done ? <FaCheck /> : s.icon}</span>
              <span className="min-w-0"><span className={`block truncate text-[12px] leading-[18px] ${done || now ? "font-bold" : "font-semibold text-[#4a4d78]"}`}>{s.label}</span><span className="block text-[11.5px] leading-4 text-[#4a4d78]">{missed ? "Skipped" : done ? "Done" : now ? "Now" : s.optional ? "Optional" : "Needed"}</span></span>
            </li>
          );
        })}
      </ol>

      {notice ? <p role="status" className="success-banner-enter flex items-center gap-3 rounded-2xl border border-[#bfe6cb] bg-[#e2f6e6] px-4 py-3 text-[13px] font-medium text-[#0a5c36]"><FaCheck className="shrink-0" aria-hidden />{notice}</p> : null}

      {step ? (
        <HomeCard key={step.id} icon={step.icon} iconClassName="bg-[#e2d8fb] text-[15px] text-[#5a34cb]" title={step.title} subtitle={step.about} bodyClassName="pt-4!"
          action={step.optional ? <span className="rounded-lg bg-[#ffe6c4] px-2.5 py-1 text-[11.5px] font-semibold text-[#94480a]">Optional</span> : null}>
          {!props ? <AccountStep orgId={orgId} onCreated={(person) => go(1, person, `${person.name}'s account is created.`)} />
            : step.id === "external" ? <EmergencyStep {...props} />
            : step.id === "reference" ? <PreviousCompanyStep {...props} />
            : step.id === "leave" ? <LeaveStep orgId={orgId} hire={props.hire} onNext={next} leaveTypesHref={can("/organization-leave/manage-leave-types") ? `${base}/organization-leave/manage-leave-types` : undefined} />
            : step.id === "assets" ? <AssetsStep orgId={orgId} hire={props.hire} onNext={next} />
            : step.id === "documents" ? <DocumentsStep {...props} />
            : <AddressStep {...props} />}
        </HomeCard>
      ) : (
        <section className="hrms-card flex flex-col items-center px-4 py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0b9a55] text-[22px] text-white shadow-[0_8px_18px_rgba(11,154,85,0.35)]" aria-hidden><FaCheck /></span>
          <h2 className="mt-4 text-[17px] font-bold leading-7 tracking-[-0.02em]">All done</h2>
          <p className="mt-1 max-w-[420px] text-[13px] leading-[21px] text-[#4a4d78]">Share the email and first password with {hire?.name} so they can sign in.</p>
          <div className="mt-5 flex w-full flex-wrap justify-center gap-2.5 max-sm:*:w-full">
            <button type="button" className={`${BTN.primary} h-10!`} onClick={() => go(0, null, null)}><FaUserPlus aria-hidden /> Add another person</button>
            {can("/organization-employees/manage-employees") ? <><Link href={`${peopleHref}/get-employee?user_id=${encodeURIComponent(hire?.id ?? "")}`} className={`${BTN.plain} h-10!`}><FaIdBadge aria-hidden /> Open profile</Link><Link href={peopleHref} className={`${BTN.plain} h-10!`}><FaUsers aria-hidden /> All employees</Link></> : null}
          </div>
        </section>
      )}
    </div>
  );
}

type LaterStep = { orgId: number; hire: Hire; onNext: (message: string | null) => void };

function LeaveStep({ orgId, hire, onNext, leaveTypesHref }: LaterStep & { leaveTypesHref?: string }) {
  const save = useSave();
  return <ScheduleLeaveFields orgId={orgId} personId={hire.id} save={save} leaveTypesHref={leaveTypesHref} onCancel={() => onNext(null)} cancelLabel="Skip for now" submitLabel="Save and next" onSaved={() => onNext("Leave days saved.")} />;
}

function AssetsStep({ orgId, hire, onNext }: LaterStep) {
  const save = useSave();
  return <AssignAssetsFields orgId={orgId} personId={hire.id} save={save} onCancel={() => onNext(null)} cancelLabel="Nothing to give" submitLabel="Save and next" onSaved={(n) => onNext(`${n} asset${n === 1 ? "" : "s"} assigned.`)} />;
}
