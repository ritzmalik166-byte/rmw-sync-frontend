/** Shared presentation tokens — clean, light dashboard aesthetic. */

export const dashPageCls =
  "mx-auto flex w-full max-w-[min(100%,1880px)] flex-col gap-6 px-3 py-1 sm:px-5 lg:gap-7 xl:px-6";

export const dashCardCls =
  "card-fade-in overflow-hidden rounded-xl border border-hr-field/80 bg-white";

export const dashPanelCls =
  "flex h-[320px] min-h-0 flex-col overflow-hidden border border-hr-field/80 bg-white";

/** @deprecated Use section headers instead — kept for gradual migration */
export const dashCardAccent = "hidden";

export const dashSectionHeadCls =
  "flex items-center gap-3 border-b border-hr-line px-5 py-4";

export const dashSectionBodyCls = "px-5 py-4";

export const dashSectionTitleCls =
  "text-[13.5px] font-semibold tracking-tight text-hr-ink";

export const dashSectionMetaCls = "text-[12px] text-hr-muted";

export const dashLabelCls = "text-[11px] font-medium text-hr-muted";

export const dashValueCls = "text-[13px] font-semibold text-hr-ink";

export const mobileLabelCls = dashLabelCls;
export const mobileCaptionCls = "text-[12px] leading-relaxed text-hr-muted";

export function iconBadgeCls(variant: "blue" | "amber" | "emerald" | "violet" | "slate" = "blue") {
  const map = {
    blue: "bg-hr-half-soft text-hr-primary",
    amber: "bg-hr-late-soft text-hr-late-ink",
    emerald: "bg-hr-success-soft text-hr-success-ink",
    violet: "bg-hr-leave-soft text-hr-leave-ink",
    slate: "bg-hr-fill text-hr-muted",
  };
  return `flex h-8 w-8 shrink-0 items-center justify-center ${map[variant]}`;
}

export function statBoxCls(accent?: "sky" | "amber" | "emerald" | "default") {
  const bg =
    accent === "sky"
      ? "bg-hr-half-soft/60"
      : accent === "amber"
        ? "bg-hr-late-soft/60"
        : accent === "emerald"
          ? "bg-hr-success-soft/60"
          : "bg-hr-subtle/80";
  return ` ${bg} px-3.5 py-3`;
}

export function btnPrimaryCls(full = false) {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-hr-nav px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-hr-primary disabled:pointer-events-none disabled:opacity-40 ${full ? "w-full" : ""}`;
}

export function btnBrandCls(full = false) {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-hr-primary px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-hr-primary-dark disabled:pointer-events-none disabled:opacity-40 ${full ? "w-full" : ""}`;
}

export function btnDangerCls(full = false) {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-hr-absent px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-hr-absent disabled:pointer-events-none disabled:opacity-40 ${full ? "w-full" : ""}`;
}

export function btnGhostCls(full = false) {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-hr-field bg-white px-4 py-2 text-[12px] font-medium text-hr-muted transition-colors hover:border-hr-field hover:bg-hr-subtle disabled:pointer-events-none disabled:opacity-40 ${full ? "w-full flex-1" : ""}`;
}

export const mobilePrimaryBtnCls = btnBrandCls;
export const mobileDangerBtnCls = btnDangerCls;
export const mobileSecondaryBtnCls = btnGhostCls;
export const mobileGoldBtnCls = btnPrimaryCls;

export function homePageTabCls(active: boolean) {
  return `relative flex min-w-0 flex-1 items-center justify-center gap-2 px-3 py-3.5 text-[12px] font-semibold transition sm:px-4 sm:text-[13px] ${
    active
      ? "text-hr-primary after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-hr-primary sm:after:inset-x-4"
      : "text-hr-muted hover:text-hr-ink"
  }`;
}

export function roleBadgeClass(roleKey: string): string {
  const base =
    "inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em]";
  if (roleKey === "admin") return `${base} bg-hr-late-soft text-hr-late-ink ring-1 ring-inset ring-hr-late/25`;
  if (roleKey === "hr") return `${base} bg-hr-half-soft text-hr-primary ring-1 ring-inset ring-hr-line`;
  if (roleKey === "manager" || roleKey === "manger")
    return `${base} bg-hr-fill text-hr-text ring-1 ring-hr-late/25`;
  return `${base} bg-hr-fill text-hr-muted`;
}

export function userInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export function avatarCls(size: "sm" | "md" = "md"): string {
  return size === "sm"
    ? "flex h-8 w-8 shrink-0 items-center justify-center bg-hr-primary text-xs font-semibold uppercase text-white"
    : "flex h-10 w-10 shrink-0 items-center justify-center bg-hr-primary text-sm font-semibold uppercase text-white";
}
