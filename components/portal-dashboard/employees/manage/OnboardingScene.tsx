import { Face } from "./employeesUi";

/** Banner artwork: a new joiner's ID badge, checklist and first-day laptop. `idPrefix` keeps each copy's gradients its own. */
export default function OnboardingScene({ className, idPrefix }: { className: string; idPrefix: string }) {
  const id = (n: string) => `${idPrefix}-${n}`, url = (n: string) => `url(#${idPrefix}-${n})`;
  return (
    <svg viewBox="0 0 420 200" className={className} aria-hidden>
      <defs>
        <linearGradient id={id("card")} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#ddd4f7" /></linearGradient>
        <linearGradient id={id("bar")} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8f6bff" /><stop offset="1" stopColor="#ff8c6e" /></linearGradient>
        <linearGradient id={id("screen")} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#37d7c4" /><stop offset="1" stopColor="#2f6df0" /></linearGradient>
      </defs>
      <ellipse cx="212" cy="187" rx="184" ry="10" fill="#140d40" opacity=".28" />
      {/* checklist */}
      <g transform="rotate(-6 84 112)">
        <rect x="36" y="44" width="98" height="132" rx="13" fill="#ffb14d" /><rect x="44" y="56" width="82" height="112" rx="7" fill="#fffaf3" /><rect x="66" y="37" width="38" height="17" rx="7" fill="#2a1f6b" />
        {[74, 96, 118, 140].map((y, i) => (
          <g key={y}>
            <rect x="52" y={y - 7} width="15" height="15" rx="5" fill={i < 3 ? "#2fc98a" : "#e6ddf8"} />{i < 3 ? <path d={`m55.5 ${y} 3 3.5 5.5-6`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /> : null}
            <rect x="74" y={y - 3} width={i % 2 ? 34 : 44} height="6" rx="3" fill={i < 3 ? "#a99bd8" : "#d9cff0"} />
          </g>
        ))}
      </g>
      {/* badge on its lanyard */}
      <path d="M182 0 208 46M242 0 216 46" stroke="#ff8c6e" strokeWidth="9" strokeLinecap="round" /><rect x="201" y="38" width="22" height="16" rx="5" fill="#e6ddf8" />
      <rect x="156" y="50" width="112" height="130" rx="16" fill={url("card")} /><path d="M156 66a16 16 0 0 1 16-16h80a16 16 0 0 1 16 16v24H156z" fill={url("bar")} /><rect x="197" y="57" width="30" height="7" rx="3.5" fill="#fff" opacity=".8" />
      <Face id={id("face")} x={212} y={98} r={24} skin="#f3b98d" hair="#3b2430" shirt="#22c98d" />
      <rect x="180" y="134" width="64" height="8" rx="4" fill="#2a1f6b" /><rect x="191" y="147" width="42" height="6" rx="3" fill="#a99bd8" />
      {[182, 188, 196, 201, 209, 214, 222, 230, 236].map((x, i) => <rect key={x} x={x} y="160" width={i % 3 ? 2.5 : 4.5} height="12" fill="#2a1f6b" />)}
      {/* laptop */}
      <rect x="294" y="96" width="98" height="68" rx="8" fill="#2a2168" /><rect x="300" y="102" width="86" height="55" rx="4" fill={url("screen")} /><path d="M282 164h122l9 11a5 5 0 0 1-4 8H277a5 5 0 0 1-4-8z" fill={url("card")} />
      <path d="M326 130c4-9 14-10 17-2 3-8 13-7 17 2 2 8-17 20-17 20s-19-12-17-20z" fill="#fff" opacity=".95" />
      <circle cx="292" cy="62" r="17" fill="#2fe39b" /><path d="M292 54v16M284 62h16" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="350" cy="52" r="5" fill="#ffb14d" /><circle cx="384" cy="74" r="4" fill="#b9a5ff" /><circle cx="140" cy="28" r="5" fill="#b9a5ff" /><path d="m330 30 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" opacity=".85" />
    </svg>
  );
}
