import { COMPARE_COLUMNS, COMPARE_ROWS, DIFFERENTIATORS, type CompareValue } from "./data";
import Reveal, { SectionHeading } from "./Reveal";

const WITHOUT = [
  "HR exports biometric data to Excel every month and fixes it by hand",
  "Proxy punches and missed check-ins go unnoticed",
  "Leave balances live in spreadsheets and WhatsApp threads",
  "Approvals get lost between managers and HR",
  "Laptops and access cards walk out with exiting employees",
];

const WITH = [
  "Biometric punches sync to the cloud every 5 seconds, automatically",
  "Check-ins only from approved office networks",
  "Leave, comp-off and regularization balances update instantly",
  "Every request routes to the right reviewer with a full history",
  "Structured exits with tracked asset handover",
];

function Mark({ value, highlight }: { value: CompareValue; highlight?: boolean }) {
  if (value === "yes") {
    return (
      <span
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
          highlight ? "bg-gradient-to-br from-brand to-brand-2 text-white shadow-md shadow-brand/30" : "bg-emerald-50 text-emerald-600"
        }`}
      >
        ✓
      </span>
    );
  }
  if (value === "partial") {
    return <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-600">Partial</span>;
  }
  return <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-sm text-slate-400">✕</span>;
}

export default function Compare() {
  return (
    <section id="compare" className="relative scroll-mt-20 bg-white py-24 sm:py-32">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why RMWSync"
          title={
            <>
              The difference is <span className="lp-gradient-text">in the details</span>
            </>
          }
          text="Most teams juggle registers, Excel and a generic HRMS that ignores their biometric machines. RMWSync was built to close exactly those gaps."
        />

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {DIFFERENTIATORS.map((d, i) => (
            <Reveal key={d.title} delay={i * 100}>
              <div className="relative h-full overflow-hidden rounded-3xl bg-ink p-7 text-white">
                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand/40 blur-2xl" />
                <p className="font-display text-4xl font-semibold text-white/15">0{i + 1}</p>
                <h3 className="mt-3 font-display text-xl font-semibold">{d.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{d.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Without vs With */}
        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          <Reveal variant="left">
            <div className="h-full rounded-3xl border border-rose-100 bg-rose-50/50 p-8">
              <p className="font-display text-xl font-semibold text-ink">Without RMWSync</p>
              <ul className="mt-6 space-y-4">
                {WITHOUT.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[10px] font-bold text-rose-500">✕</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal variant="right">
            <div className="lp-border-glow relative h-full overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-2 p-8 text-white">
              <div aria-hidden className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full border-[30px] border-white/10" />
              <p className="relative font-display text-xl font-semibold">With RMWSync</p>
              <ul className="relative mt-6 space-y-4">
                {WITH.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm leading-6 text-white/95">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-brand">✓</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-14">
          <div className="overflow-x-auto rounded-3xl border border-slate-200 shadow-[0_30px_80px_-40px_rgba(16,12,60,0.35)]">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-5 text-sm font-semibold text-slate-500">Capability</th>
                  {COMPARE_COLUMNS.map((c, i) => (
                    <th key={c} className={`px-4 py-5 text-center text-sm font-semibold ${i === 0 ? "relative text-brand" : "text-slate-500"}`}>
                      {i === 0 ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand to-brand-2 px-4 py-1.5 font-display text-white">
                          {c}
                        </span>
                      ) : (
                        c
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.feature} className="border-t border-slate-100 transition hover:bg-brand/[0.03]">
                    <td className="px-6 py-4 text-sm font-medium text-ink">{row.feature}</td>
                    {row.values.map((v, i) => (
                      <td key={i} className={`px-4 py-4 text-center ${i === 0 ? "bg-brand/[0.04]" : ""}`}>
                        <Mark value={v} highlight={i === 0} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            &ldquo;Typical HRMS&rdquo; reflects common capabilities of generic HR software; features vary by vendor and plan.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
