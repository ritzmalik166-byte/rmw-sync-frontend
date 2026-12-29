"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

export const signedIn = () => {
  const t = localStorage.getItem("token");
  if (!t) throw new Error("You are not signed in.");
  return t;
};
export const messageOf = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export type Loaded<T> = { rows: T[] | null; error: string | null; /** The server says this person may not see the list. */ blocked: boolean; busy: boolean; reload: () => Promise<void> };

/** Loads a list for the organization. The last good list stays on screen while it loads again. */
export function useOrgList<T>(orgId: number, fetcher: (token: string, orgId: number) => Promise<T[]>): Loaded<T> {
  const [state, setState] = useState<Omit<Loaded<T>, "reload">>({ rows: null, error: null, blocked: false, busy: true });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, busy: true }));
    try {
      if (!orgId) throw new Error("This organization could not be found.");
      const rows = await fetcher(signedIn(), orgId);
      setState({ rows, error: null, blocked: false, busy: false });
    } catch (e) {
      const blocked = (e as { status?: number })?.status === 403;
      setState((s) => ({ rows: blocked ? null : s.rows, error: blocked ? null : messageOf(e, "Could not load this."), blocked, busy: false }));
    }
  }, [orgId, fetcher]);
  useEffect(() => { void Promise.resolve().then(reload); }, [reload]);
  return { ...state, reload };
}

export function EmptyBox({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-hr-field bg-white/40 px-4 py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-half-soft text-[20px] text-hr-primary" aria-hidden>{icon}</span>
      <p className="mt-3 text-[13.5px] font-semibold">{title}</p>
      {children ? <p className="mt-0.5 max-w-[360px] text-[12px] leading-[18px] text-hr-muted">{children}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export const LoadingRows = () => (
  <div className="grid gap-2.5 md:grid-cols-2 min-[1500px]:grid-cols-3" aria-busy="true" aria-label="Loading">
    {[0, 1, 2].map((i) => <div key={i} className="h-[132px] animate-pulse rounded-xl bg-hr-fill" />)}
  </div>
);

export const CARD_GRID = "grid gap-2.5 md:grid-cols-2 min-[1500px]:grid-cols-3";
export const TILE = "flex min-w-0 flex-col rounded-xl border border-hr-line bg-white p-3.5 transition hover:border-hr-primary/40";
export const ICON_BTN = "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[12px] transition";
export const EDIT_BTN = `${ICON_BTN} bg-hr-half-soft text-hr-primary hover:bg-hr-primary hover:text-white`;
export const DELETE_BTN = `${ICON_BTN} bg-hr-absent-soft text-hr-absent-ink hover:bg-hr-absent hover:text-white`;
