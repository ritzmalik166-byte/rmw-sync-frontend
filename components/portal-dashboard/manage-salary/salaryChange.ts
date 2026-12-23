import { MONTH_LONG, type SalaryStructure } from "@/services/payroll";

export const monthName = (date: string) => `${MONTH_LONG[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

/** The salary used for the month of `date`. `history` is newest first. */
export const salaryOn = (history: SalaryStructure[], date: string) => history.find((h) => h.effective_from.slice(0, 7) <= date.slice(0, 7)) ?? null;
