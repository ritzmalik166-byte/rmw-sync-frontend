import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { DashboardShot } from "./Screens";

type AuthShellProps = { title: string; subtitle: string; panelTitle: string; points: string[]; children: ReactNode; footer: ReactNode };

/** Two-panel layout for login and registration. */
export default function AuthShell({ title, subtitle, panelTitle, points, children, footer }: AuthShellProps) {
  return (
    <div className="card mx-auto grid w-full max-w-5xl overflow-hidden lg:grid-cols-[1fr_1.1fr]">
      <aside className="on-dark hidden flex-col night lg:flex">
        <div className="overflow-hidden pl-10 pt-10"><DashboardShot priority className="w-[150%]" /></div>
        <div className="p-10">
          <h2 className="t-h2">{panelTitle}</h2>
          <ul className="mt-6 space-y-3">
            {points.map((p) => <li key={p} className="flex gap-3"><Check className="mt-1 h-4 w-4 flex-none text-[var(--sun)]" aria-hidden />{p}</li>)}
          </ul>
        </div>
      </aside>
      <section className="self-center p-5 py-8 sm:p-12">
        <h1 className="t-h1">{title}</h1>
        <p className="t-body mt-2">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-7 border-t border-[var(--line)] pt-6">{footer}</p>
      </section>
    </div>
  );
}
