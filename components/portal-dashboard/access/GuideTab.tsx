"use client";

import type { ReactNode } from "react";
import { FaArrowRight, FaCircleCheck, FaCircleQuestion, FaListOl, FaScaleBalanced, FaSliders, FaWandMagicSparkles } from "react-icons/fa6";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import type { AccessData, Category } from "@/lib/featureAccess";
import { CATEGORY, LEVEL_TEXT, ServiceIcon } from "./accessUi";

const STEPS = [
  ["Choose a person", "Open People & features and pick someone from the list. Search by name, team or role."],
  ["Switch features on or off", "Employee features are for daily work. Management features open company pages."],
  ["Choose how much they can do", "For management features, pick View, Edit or Full. It starts with View."],
  ["Save", "The right dashboard is set for you. The person sees it when they sign in or refresh the portal."],
];
const RULES: ReactNode[] = [
  <><b>Employee features are on for everyone.</b> Switch one off only when somebody should not see it.</>,
  <><b>Management features are off for everyone.</b> Switch on only what the person needs.</>,
  <><b>The dashboard follows by itself.</b> One management feature is enough for the management dashboard. Without any, the person is back on the employee dashboard.</>,
  <><b>Nothing personal is lost.</b> People on the management dashboard can open their employee dashboard from the menu under their photo.</>,
  <><b>Managers always have the management dashboard,</b> because of their role. The features still decide which pages they see.</>,
  <><b>The owner and admins have everything.</b> Their access cannot be changed here.</>,
  <><b>Nobody can change their own access.</b> Ask another admin or someone in HR.</>,
  <><b>People with Feature Access</b> who are not in HR can only give what they have themselves.</>,
  <><b>Some pages work together.</b> Assign task needs All tasks, so both are switched on, and both go off when All tasks does.</>,
];
const QUESTIONS = [
  ["Do I have to assign a dashboard first?", "No. Switch on the feature and save. The dashboard comes with it."],
  ["I switched something on, but the person does not see it.", "Ask them to refresh the page, or to sign out and in again."],
  ["What does Sensitive mean?", "The page shows private details, such as salaries, or decides over other people's access. Give it to as few people as possible."],
  ["What happens when a new feature is added to the portal?", "It shows up here by itself. New employee features are on for everyone, new management features stay off until you switch them on."],
];

/** How the page is used and the rules behind it. */
export default function GuideTab({ data, onStart }: { data: AccessData; onStart: () => void }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <HomeCard icon={<FaListOl />} iconClassName="bg-[#deecfd] text-[#0b62c8] text-[16px]!" title="How to give access" subtitle="Four short steps">
        <ol className="space-y-3.5">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6b42e0] to-[#5a34cb] text-[15px] font-bold text-white">{i + 1}</span>
              <div className="min-w-0"><p className="text-[14.5px] font-semibold leading-5">{title}</p><p className="text-[13.5px] leading-[19px] text-[#4a4d78]">{text}</p></div>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onStart} className={`${primaryBtn} mt-5 max-sm:w-full`}>Choose a person <FaArrowRight aria-hidden /></button>
      </HomeCard>

      <HomeCard icon={<FaSliders />} iconClassName="bg-[#ffe6c4] text-[#c85a00] text-[16px]!" title="View, Edit and Full" subtitle="What somebody can do on a management page">
        <dl className="space-y-2.5">
          {(["view", "edit", "full"] as const).map((l) => (
            <div key={l} className="flex items-center gap-3.5 rounded-xl border border-[#ebe2ee] bg-white/80 p-3">
              <dt className="w-[58px] shrink-0 rounded-lg bg-[#ece5ff] py-1.5 text-center text-[13px] font-bold text-[#5a34cb]">{LEVEL_TEXT[l].label}</dt>
              <dd className="text-[13.5px] leading-[19px] text-[#33366b]">{LEVEL_TEXT[l].meaning}.</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[13px] leading-[18px] text-[#4a4d78]">Some features have only a switch, because there is nothing to choose.</p>
      </HomeCard>

      <HomeCard icon={<FaScaleBalanced />} iconClassName="bg-[#ece5ff] text-[#5a34cb] text-[16px]!" title="Rules" subtitle="The portal keeps these by itself" className="xl:col-span-2">
        <ul className="grid gap-x-6 gap-y-3 md:grid-cols-2">
          {RULES.map((r, i) => <li key={i} className="flex gap-3 text-[13.5px] leading-[20px] text-[#33366b]"><FaCircleCheck className="mt-[3px] shrink-0 text-[#0b9a55]" aria-hidden /><span className="[&>b]:font-semibold [&>b]:text-[#0b0b4f]">{r}</span></li>)}
        </ul>
      </HomeCard>

      {(["employee", "management"] as Category[]).map((c) => (
        <HomeCard key={c} icon={CATEGORY[c].icon} iconClassName={`${CATEGORY[c].tile} text-[16px]!`} title={`${CATEGORY[c].short} features`} subtitle={c === "employee" ? "Pages about the person's own work" : "Pages about the company and other people"} className="xl:col-span-2">
          <ul className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-3 min-[1500px]:grid-cols-4">
            {data.services.filter((s) => s.category === c).map((s) => (
              <li key={s.id} className="flex items-start gap-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${CATEGORY[c].tile}`} aria-hidden><ServiceIcon id={s.id} /></span>
                <span className="min-w-0"><span className="block text-[13.5px] font-semibold leading-[18px]">{s.label}</span><span className="block text-[12.5px] leading-[17px] text-[#4a4d78]">{s.description}</span></span></li>
            ))}
          </ul>
        </HomeCard>
      ))}

      <HomeCard icon={<FaCircleQuestion />} iconClassName="bg-[#fdd9de] text-[#d3123f] text-[17px]!" title="Questions" className="xl:col-span-2">
        <dl className="grid gap-x-6 gap-y-4 md:grid-cols-2">
          {QUESTIONS.map(([q, a]) => <div key={q}><dt className="text-[14px] font-semibold leading-5">{q}</dt><dd className="mt-0.5 text-[13.5px] leading-[19px] text-[#4a4d78]">{a}</dd></div>)}
        </dl>
        <p className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#f4effe] px-3.5 py-2.5 text-[13px] text-[#3d2596]"><FaWandMagicSparkles className="shrink-0" aria-hidden />Every change is written down with who made it and when.</p>
      </HomeCard>
    </div>
  );
}
