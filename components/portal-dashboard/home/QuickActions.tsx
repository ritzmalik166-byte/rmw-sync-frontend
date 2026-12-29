import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { IconTile, SectionCard, type Tone } from "@/components/portal-dashboard/kit";

export type QuickAction = { href: string; label: string; icon: LucideIcon; tone: Tone };

export default function QuickActions({ actions }: { actions: QuickAction[] }) {
  if (!actions.length) return null;
  return (
    <SectionCard title="Quick actions">
      <nav className="mt-3.5 grid grid-cols-3 gap-2" aria-label="Quick actions">
        {actions.map(({ href, label, icon, tone }) => (
          <Link key={label} href={href} className="flex min-w-0 flex-col items-center gap-2 rounded-[10px] border border-hr-line px-1 py-3 text-center text-[12px] font-semibold leading-4 transition-colors hover:border-hr-primary hover:bg-hr-half-soft">
            <IconTile icon={icon} tone={tone} />{label}
          </Link>
        ))}
      </nav>
    </SectionCard>
  );
}
