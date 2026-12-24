"use client";

import type { ReactNode } from "react";
import { FaRotateRight } from "react-icons/fa6";

export type HeroFact = { label: string; value: ReactNode; icon: ReactNode };

/**
 * Purple page header in the style of the home page's app card. Phones: title beside the artwork, then the facts, then the buttons.
 * Tablets: title and buttons on the left, artwork on the right, facts along the bottom. Desktop drops the facts unless `keepFacts`,
 * because the page shows them as stat cards there.
 */
export function PageHero({ eyebrow, title, text, art, facts, actions, keepFacts = false }: {
  eyebrow: ReactNode; title: ReactNode; text: ReactNode; art: ReactNode; facts: HeroFact[]; actions: ReactNode; keepFacts?: boolean;
}) {
  return (
    <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-4 text-white shadow-[0_14px_30px_rgba(74,47,174,0.35)] sm:p-6 lg:rounded-[22px]">
      <span className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#ff8c6e]/30 blur-2xl" aria-hidden />
      <span className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-[#8b5cf6]/35 blur-2xl" aria-hidden />
      <svg className="pointer-events-none absolute -right-16 -top-24 h-[340px] w-[340px] sm:h-[420px] sm:w-[420px]" viewBox="0 0 400 400" fill="none" stroke="#fff" aria-hidden>
        <circle cx="200" cy="200" r="90" strokeOpacity=".12" /><circle cx="200" cy="200" r="135" strokeOpacity=".09" strokeDasharray="3 9" /><circle cx="200" cy="200" r="185" strokeOpacity=".07" />
      </svg>

      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-4 sm:gap-x-6">
        <div className="min-w-0 sm:self-end">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-semibold leading-4 ring-1 ring-white/20"><span className="truncate">{eyebrow}</span></span>
          <h2 className="mt-2 line-clamp-3 break-words text-[18.5px] font-bold leading-7 tracking-[-0.03em] sm:text-[23.5px] sm:leading-9">{title}</h2>
          <p className="mt-1 text-[12.5px] leading-5 text-[#e6e0ff] sm:text-[13px] sm:leading-[21px]">{text}</p>
        </div>
        <div className="flex items-center justify-center gap-5 self-center sm:row-span-2">{art}</div>
        <dl className={`col-span-2 grid grid-flow-col auto-cols-fr rounded-[20px] bg-white/10 py-3 ring-1 ring-white/15 sm:order-last ${keepFacts ? "" : "lg:hidden"}`}>
          {facts.map((f) => (
            <div key={f.label} className="flex min-w-0 flex-col items-center gap-1.5 px-1.5 text-center not-first:border-l not-first:border-white/15 sm:flex-row sm:justify-center sm:gap-3 sm:px-3 sm:text-left">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/15 text-[13px] sm:h-9 sm:w-9 sm:rounded-xl sm:text-[15px]" aria-hidden>{f.icon}</span>
              <div className="flex min-w-0 max-w-full flex-col-reverse">
                <dt className="text-[11px] leading-4 text-[#d9d2fa] sm:text-[11.5px]">{f.label}</dt>
                <dd className="truncate text-[16px] font-bold leading-5 tracking-[-0.02em] tabular-nums sm:text-[16px] sm:leading-6">{f.value}</dd>
              </div>
            </div>
          ))}
        </dl>
        <div className="col-span-2 flex gap-2.5 sm:col-span-1 sm:self-start">{actions}</div>
      </div>
    </section>
  );
}

export function HeroButton({ icon, children, onClick, disabled }: { icon: ReactNode; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex h-10 items-center justify-center gap-2.5 rounded-xl bg-white px-3 text-[13px] min-[360px]:px-5 font-bold text-[#4a2fae] transition hover:bg-[#f1ecff] active:scale-[0.98] disabled:opacity-55 max-sm:flex-1">
      <span aria-hidden>{icon}</span> {children}
    </button>
  );
}

export function HeroRefresh({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} aria-label="Refresh" title="Refresh" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 transition hover:bg-white/25 disabled:opacity-50">
      <FaRotateRight className={busy ? "animate-spin" : ""} aria-hidden />
    </button>
  );
}

const ART = "h-auto w-[108px] min-[400px]:w-[128px] sm:w-[220px] lg:w-[250px]";

/** A wall calendar with a gift and party flags. */
export function HolidayScene() {
  return (
    <svg viewBox="0 0 240 170" className={ART} aria-hidden>
      <defs>
        <linearGradient id="hs-page" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#ddd4f7" /></linearGradient>
        <linearGradient id="hs-bar" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#ff8c6e" /><stop offset="1" stopColor="#ffb14d" /></linearGradient>
      </defs>
      <path d="M4 14c50 26 180 26 232 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
      <path d="M22 21l18 7-12 14z" fill="#2fe39b" /><path d="M62 31l19 3-10 16z" fill="#ffb14d" /><path d="M160 34l19-3-9 18z" fill="#4aa8ff" /><path d="M200 28l18-7-6 20z" fill="#ff8c6e" />
      <ellipse cx="120" cy="160" rx="100" ry="8" fill="#140d40" opacity=".3" />
      <rect x="50" y="44" width="122" height="112" rx="16" fill="url(#hs-page)" />
      <path d="M50 60a16 16 0 0 1 16-16h90a16 16 0 0 1 16 16v14H50z" fill="url(#hs-bar)" />
      <rect x="78" y="36" width="8" height="20" rx="4" fill="#2a1f6b" /><rect x="136" y="36" width="8" height="20" rx="4" fill="#2a1f6b" />
      {[0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => <rect key={`${c}-${r}`} x={64 + c * 25} y={84 + r * 22} width="18" height="15" rx="5" fill={c === 1 && r === 1 ? "#5a34cb" : "#cfc4ee"} />))}
      <path d="m98 107 1.9 3.8 4.1.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-.6z" fill="#ffb14d" />
      <rect x="158" y="112" width="56" height="44" rx="7" fill="#22c98d" /><rect x="153" y="102" width="66" height="16" rx="6" fill="#2fe39b" /><rect x="181" y="102" width="10" height="54" fill="#fff" opacity=".9" />
      <path d="M186 102c-20 0-22-20-10-20 8 0 10 12 10 20zm0 0c20 0 22-20 10-20-8 0-10 12-10 20z" fill="none" stroke="#fff" strokeWidth="5" />
      <circle cx="28" cy="84" r="5" fill="#ffb14d" /><circle cx="34" cy="126" r="4" fill="#ff8c6e" /><circle cx="210" cy="66" r="5" fill="#b9a5ff" />
    </svg>
  );
}

/** Three leave cards fanned out: beach, health and home. */
export function LeaveTypesScene() {
  const card = "drop-shadow(0 6px 8px rgba(20,13,64,.3))";
  return (
    <svg viewBox="0 0 240 170" className={ART} aria-hidden>
      <ellipse cx="120" cy="158" rx="96" ry="8" fill="#140d40" opacity=".3" />
      <g transform="rotate(-14 70 100)" style={{ filter: card }}>
        <rect x="26" y="42" width="84" height="106" rx="15" fill="#d5e8fd" /><circle cx="68" cy="82" r="22" fill="#4aa8ff" />
        <path d="M68 71v22M57 82h22" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><rect x="44" y="118" width="48" height="7" rx="3.5" fill="#0b62c8" opacity=".7" /><rect x="52" y="131" width="32" height="5" rx="2.5" fill="#0b62c8" opacity=".35" />
      </g>
      <g transform="rotate(14 170 100)" style={{ filter: card }}>
        <rect x="130" y="42" width="84" height="106" rx="15" fill="#d9f3e0" /><circle cx="172" cy="82" r="22" fill="#22c98d" />
        <path d="m160 83 12-11 12 11v11h-24z" fill="#fff" /><rect x="148" y="118" width="48" height="7" rx="3.5" fill="#0a7040" opacity=".7" /><rect x="156" y="131" width="32" height="5" rx="2.5" fill="#0a7040" opacity=".35" />
      </g>
      <g style={{ filter: card }}>
        <rect x="74" y="24" width="92" height="120" rx="17" fill="#fff" /><circle cx="120" cy="68" r="27" fill="#ffb14d" />
        <path d="M120 56c-11 0-18 7-19 16h38c-1-9-8-16-19-16z" fill="#fff" /><path d="M120 53v32" stroke="#5a34cb" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="92" y="108" width="56" height="8" rx="4" fill="#5a34cb" /><rect x="102" y="123" width="36" height="6" rx="3" fill="#b9a5ff" />
      </g>
      <circle cx="166" cy="26" r="14" fill="#2fe39b" /><path d="M166 19v14M159 26h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="22" cy="36" r="5" fill="#ff8c6e" /><circle cx="222" cy="44" r="4" fill="#ffb14d" /><circle cx="52" cy="16" r="4" fill="#b9a5ff" />
    </svg>
  );
}

/** A suitcase under a palm tree, with a plane overhead. */
export function TimeOffScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} aria-hidden>
      <circle cx="78" cy="66" r="30" fill="#ffb14d" /><circle cx="78" cy="66" r="42" fill="#ffb14d" opacity=".2" />
      <path d="M20 40c50-30 110-34 166-10" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" />
      <path d="m186 30 24-14c5-3 9 2 5 6l-22 20-3 17-6-2-2-12-12-2-1-6z" fill="#fff" />
      <ellipse cx="124" cy="154" rx="104" ry="12" fill="#ffe0bd" /><path d="M170 152c2-34 0-52-8-72" fill="none" stroke="#c98455" strokeWidth="8" strokeLinecap="round" />
      <path d="M162 80c-10-16-28-16-38-4 14-2 26 0 38 4zm0 0c-16-2-28 10-26 26 6-14 14-20 26-26zm0 0c8-18 26-20 38-8-14 0-26 2-38 8zm0 0c16 0 28 12 24 28-6-14-12-22-24-28z" fill="#22c98d" />
      <rect x="62" y="98" width="72" height="54" rx="10" fill="#ff8c6e" /><path d="M84 98v-9a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v9" fill="none" stroke="#fff" strokeWidth="5" />
      <path d="M78 98v54M118 98v54" stroke="#fff" strokeOpacity=".55" strokeWidth="5" /><circle cx="98" cy="125" r="7" fill="#fff" opacity=".9" />
    </svg>
  );
}
