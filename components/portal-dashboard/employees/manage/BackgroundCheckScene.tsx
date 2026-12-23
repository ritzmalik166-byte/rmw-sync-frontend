import { Face } from "./employeesUi";

/** Banner artwork: a reference letter under a magnifier, with a shield. `idPrefix` keeps each copy's gradients its own. */
export default function BackgroundCheckScene({ className, idPrefix }: { className: string; idPrefix: string }) {
  const id = (n: string) => `${idPrefix}-${n}`, url = (n: string) => `url(#${idPrefix}-${n})`;
  return (
    <svg viewBox="0 0 420 200" className={className} aria-hidden>
      <defs>
        <linearGradient id={id("card")} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#ddd4f7" /></linearGradient>
        <linearGradient id={id("bar")} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8f6bff" /><stop offset="1" stopColor="#ff8c6e" /></linearGradient>
        <linearGradient id={id("shield")} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#3cf0a8" /><stop offset="1" stopColor="#0b9a55" /></linearGradient>
      </defs>
      <ellipse cx="212" cy="187" rx="178" ry="10" fill="#140d40" opacity=".28" />
      {/* previous office */}
      <rect x="34" y="70" width="78" height="114" rx="9" fill="#ffb14d" /><rect x="26" y="62" width="94" height="13" rx="6" fill="#ff8c6e" />
      {[88, 110, 132].map((y) => [46, 66, 86].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="13" height="13" rx="3" fill={x === 66 && y === 110 ? "#fff" : "#fff0dc"} opacity={x === 66 && y === 110 ? 1 : 0.8} />))}
      <rect x="62" y="156" width="22" height="28" rx="4" fill="#2a1f6b" />
      <path d="M124 104h28" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
      {/* reference letter */}
      <rect x="150" y="18" width="128" height="166" rx="16" fill={url("card")} /><path d="M150 34a16 16 0 0 1 16-16h96a16 16 0 0 1 16 16v22H150z" fill={url("bar")} />
      <Face id={id("face")} x={186} y={70} r={21} skin="#f3b98d" hair="#3b2430" shirt="#5a34cb" />
      <rect x="216" y="66" width="48" height="7" rx="3.5" fill="#2a1f6b" /><rect x="216" y="79" width="34" height="5" rx="2.5" fill="#a99bd8" />
      {[108, 130, 152].map((y, i) => (
        <g key={y}>
          <circle cx="172" cy={y} r="8" fill={i < 2 ? "#2fc98a" : "#e0d6f6"} />{i < 2 ? <path d={`m168 ${y} 3 3 5-6`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /> : null}
          <rect x="188" y={y - 3} width={i === 1 ? 52 : 70} height="6" rx="3" fill={i < 2 ? "#a99bd8" : "#d3c8ee"} />
        </g>
      ))}
      {/* shield and magnifier */}
      <path d="M338 38l42 14v36c0 30-18 50-42 60-24-10-42-30-42-60V52z" fill={url("shield")} stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      <path d="m320 92 13 14 24-28" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m284 164 20 18" stroke="#ffb14d" strokeWidth="11" strokeLinecap="round" /><circle cx="266" cy="146" r="23" fill="#d3e6fd" fillOpacity=".45" stroke="#fff" strokeWidth="6" />
      <circle cx="134" cy="36" r="5" fill="#2fe39b" /><circle cx="296" cy="26" r="4" fill="#ffb14d" /><circle cx="394" cy="150" r="5" fill="#b9a5ff" />
    </svg>
  );
}
