import { LIFECYCLE } from "./data";
import Reveal, { SectionHeading } from "./Reveal";

const pillars = [
  {
    icon: "◎",
    title: "Accurate by design",
    text: "Punches flow straight from devices and approved networks. No manual entry, no proxy attendance, no spreadsheet errors.",
  },
  {
    icon: "⚡",
    title: "Automatic everywhere",
    text: "Late marks, half days, leave allocation, monthly regularization tokens and backups all run on schedule without HR lifting a finger.",
  },
  {
    icon: "⛨",
    title: "Controlled & secure",
    text: "Decide exactly who sees what, at organisation, role and individual level, down to view, add, update and delete.",
  },
];

export default function About() {
  return (
    <section id="about" className="relative scroll-mt-20 bg-[#FAF7FF] py-24 sm:py-32">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Introducing RMWSync"
          title={
            <>
              One platform for the <span className="lp-gradient-text">entire employee journey</span>
            </>
          }
          text="RMWSync is a multi-organisation HR and attendance suite for web and Android. It replaces registers, Excel trackers and scattered tools with one connected system your HR team, managers and employees actually enjoy using."
        />

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {pillars.map((p, i) => (
            <Reveal key={p.title} delay={i * 100}>
              <div className="group relative h-full overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-8 transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(110,43,242,0.45)]">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 blur-2xl transition group-hover:bg-brand-2/20" />
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-2 text-xl text-white shadow-lg shadow-brand/30">
                  {p.icon}
                </span>
                <h3 className="mt-6 font-display text-xl font-semibold text-ink">{p.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* lifecycle timeline */}
        <div className="mt-24">
          <Reveal className="text-center">
            <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">From hello to goodbye, all handled</h3>
            <p className="mt-3 text-slate-600">Six stages, one employee record, zero hand-offs between tools.</p>
          </Reveal>
          <div className="relative mt-12">
            <div className="absolute left-0 right-0 top-7 hidden h-0.5 bg-gradient-to-r from-brand via-brand-2 to-mint lg:block" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
              {LIFECYCLE.map((s, i) => (
                <Reveal key={s.step} delay={i * 90} className="relative">
                  <div className="flex items-start gap-4 lg:flex-col lg:items-center lg:text-center">
                    <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white font-display text-sm font-semibold text-brand shadow-md">
                      {s.step}
                    </span>
                    <div>
                      <p className="font-display text-lg font-semibold text-ink lg:mt-4">{s.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{s.text}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
