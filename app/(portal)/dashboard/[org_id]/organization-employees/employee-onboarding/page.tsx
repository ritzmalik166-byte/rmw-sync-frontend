"use client";

import { PageHero } from "@/components/portal-dashboard/home/PageHero";
import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { FaBoxOpen, FaBriefcase, FaCalendarDays, FaCheck, FaFileLines, FaHeartPulse, FaIdBadge, FaLocationDot, FaUserPlus, FaUsers } from "react-icons/fa6";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { AssignAssetsFields, ScheduleLeaveFields, useSave } from "@/components/portal-dashboard/employees/manage/EmployeeForms";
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
  return <Suspense fallback={<div className="h-[420px] animate-pulse rounded-xl bg-white" aria-busy="true" />}><Onboarding /></Suspense>;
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
    <div className="space-y-[14px] pb-2 text-hr-ink">
      <PageHero title={finished ? `${hire!.name} is on board` : hire ? `Setting up ${hire.name}` : "Welcome someone new"} text={finished ? "Everything you entered is saved." : hire ? "The account is ready. Fill in the rest one step at a time." : "Create their account first, then add the details in seven short steps."}>
        <p className="flex justify-between gap-3 text-[12px] font-semibold"><span>{step ? `Step ${index + 1} of ${STEPS.length}` : "All steps finished"}</span><span className="text-hr-muted lg:hidden">{step?.label}</span></p>
        <div className="mt-2 grid grid-cols-7 gap-1.5" role="progressbar" aria-label="Steps finished" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={index}>
          {STEPS.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full transition-colors ${i < index ? (skipped.includes(s.id) ? "bg-hr-late" : "bg-hr-success") : i === index ? "bg-hr-primary" : "bg-hr-track"}`} />)}
        </div>
      </PageHero>

      <ol aria-label="Steps" className="hrms-card hidden grid-cols-7 gap-1 p-2 lg:grid">
        {STEPS.map((s, i) => {
          const now = i === index, missed = i < index && skipped.includes(s.id), done = i < index && !missed;
          return (
            <li key={s.id} aria-current={now ? "step" : undefined} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center xl:flex-row xl:gap-2.5 xl:px-2.5 xl:text-left ${now ? "bg-hr-half-soft" : ""}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13.5px] ${done ? "bg-hr-success text-white" : now ? "bg-hr-primary text-white" : "bg-hr-fill text-hr-muted"}`} aria-hidden>{done ? <FaCheck /> : s.icon}</span>
              <span className="min-w-0"><span className={`block truncate text-[12px] leading-[18px] ${done || now ? "font-semibold" : "font-semibold text-hr-muted"}`}>{s.label}</span><span className="block text-[11.5px] leading-4 text-hr-muted">{missed ? "Skipped" : done ? "Done" : now ? "Now" : s.optional ? "Optional" : "Needed"}</span></span>
            </li>
          );
        })}
      </ol>

      {notice ? <p role="status" className="success-banner-enter flex items-center gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-3 text-[13px] font-medium text-hr-success-ink"><FaCheck className="shrink-0" aria-hidden />{notice}</p> : null}

      {step ? (
        <HomeCard key={step.id} icon={step.icon} iconClassName="bg-hr-half-soft text-[15px] text-hr-primary" title={step.title} subtitle={step.about} bodyClassName="pt-4!"
          action={step.optional ? <span className="rounded-lg bg-hr-late-soft px-2.5 py-1 text-[11.5px] font-semibold text-hr-late-ink">Optional</span> : null}>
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
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-hr-success text-[22px] text-white" aria-hidden><FaCheck /></span>
          <h2 className="mt-4 text-[17px] font-semibold leading-7">All done</h2>
          <p className="mt-1 max-w-[420px] text-[13px] leading-[21px] text-hr-muted">Share the email and first password with {hire?.name} so they can sign in.</p>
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
