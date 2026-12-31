import { CalendarX2 } from "lucide-react";
import { IconTile, StatusChip } from "@/components/portal-dashboard/kit";
import { type SandwichMonth, breakDates, dayCount } from "@/lib/sandwich";

/** Sandwich days of one month. Shows nothing when the organization has no sandwich policy. `mine` is false when HR looks at somebody else. */
export default function SandwichCard({ data, month, mine = true }: { data: SandwichMonth | undefined; month: string; mine?: boolean }) {
  if (!data) return null;
  return (
    <section aria-label="Sandwich days" className="hrms-card px-4 py-3.5 text-hr-ink sm:px-5">
      <div className="flex items-center gap-3">
        <IconTile icon={CalendarX2} tone={data.days ? "red" : "green"} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-semibold leading-5">Sandwich days in {month}</h2>
          <p className="text-[12px] leading-[18px] text-hr-muted">{data.days ? "Weekly offs and holidays that are not paid, because of an absence next to them" : `None. ${mine ? "Your" : "All"} weekly offs and holidays are paid.`}</p>
        </div>
        <p className={`shrink-0 text-[22px] font-semibold tabular-nums ${data.days ? "text-hr-absent-ink" : ""}`}>{data.days}</p>
      </div>
      {data.items.length ? (
        <ul className="mt-3 divide-y divide-hr-hairline border-t border-hr-hairline">
          {data.items.map((s) => (
            <li key={s.from} className="flex items-center justify-between gap-3 py-2.5 text-[13px] leading-5 last:pb-0">
              <span className="min-w-0"><b className="font-semibold">{breakDates(s)}</b><span className="block text-[12px] leading-[18px] text-hr-muted">{s.note}</span></span>
              <StatusChip tone={s.waived ? "green" : "red"}>{s.waived ? "Not charged" : `− ${dayCount(s.days)}`}</StatusChip>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
