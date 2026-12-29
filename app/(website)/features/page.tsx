import type { Metadata } from "next";

import AppSection from "../_components/AppSection";
import CtaBand from "../_components/CtaBand";
import { EnquireButton } from "../_components/Enquiry";
import FeatureNav from "../_components/FeatureNav";
import { GroupPreview } from "../_components/GroupPreview";
import { ExitPreview, MonthPreview } from "../_components/Previews";
import { FEATURE_GROUPS } from "../_lib/features";

export const metadata: Metadata = {
  title: "Features",
  description: "Every RMW-HR feature explained in plain language: biometric attendance, leave, employee records, tasks, chat, payroll data, exits and access control.",
};

export default function FeaturesPage() {
  return (
    <>
      <section className="wrap pb-12 pt-14 sm:pb-16 sm:pt-20">
        <h1 className="t-h1 max-w-3xl">Every feature, and what it does for you</h1>
        <p className="t-lead mt-5 max-w-2xl">Six areas, explained in plain words. Each one shows how it works, the screen you would use and what is included.</p>
      </section>
      <FeatureNav />
      {FEATURE_GROUPS.map((g, index) => (
        <section key={g.key} id={`group-${g.key}`} aria-labelledby={`${g.key}-title`} className={`band ${index % 2 ? "bg-[var(--tint)]" : ""}`}>
          <div className="wrap">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={index % 2 ? "lg:order-2" : ""}>
                <p className="flex items-center gap-3"><span className="tile"><g.icon className="h-5 w-5" aria-hidden /></span><span className="t-h4">{g.name}</span></p>
                <h2 id={`${g.key}-title`} className="t-h2 mt-5">{g.title}</h2>
                <p className="t-lead mt-4">{g.summary}</p>
                <h3 className="t-h4 mt-7">How it works</h3>
                <ol className="mt-3 space-y-3">
                  {g.how.map((step, i) => (
                    <li key={step} className="flex gap-3.5">
                      <span className="t-sm flex h-7 w-7 flex-none items-center justify-center rounded-full border border-[var(--accent-2)] font-medium text-[var(--ink)]">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="scene rounded-3xl p-5 sm:p-8">
                <div data-reveal>{g.key === "attendance" ? <MonthPreview /> : <GroupPreview group={g.key} />}</div>
              </div>
            </div>
            <ul data-reveal-group className="mt-14 grid gap-x-10 gap-y-9 border-t border-[var(--line)] pt-10 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <Icon className="mt-0.5 h-6 w-6 flex-none text-[var(--accent-2)]" strokeWidth={1.75} aria-hidden />
                  <div><h3 className="t-h4">{title}</h3><p className="t-body mt-1">{text}</p></div>
                </li>
              ))}
            </ul>
            {g.key === "payroll" ? (
              <div className="card mt-12 grid items-center gap-8 bg-white p-5 sm:p-8 lg:grid-cols-2 lg:gap-14">
                <div>
                  <h3 className="t-h3">When someone leaves</h3>
                  <p className="t-body mt-2">Every company item they hold is listed. The handover manager marks each one as it comes back, so nothing is discovered missing months later.</p>
                  <EnquireButton className="btn btn-outline mt-5">See this in a demo</EnquireButton>
                </div>
                <ExitPreview />
              </div>
            ) : null}
          </div>
        </section>
      ))}
      <AppSection />
      <CtaBand />
    </>
  );
}
