"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type FormEvent, useState } from "react";
import { FaEye, FaEyeSlash, FaFileInvoice, FaLock, FaPiggyBank, FaWallet } from "react-icons/fa6";
import { T } from "./salaryUi";

const HIDDEN = [
  { icon: <FaWallet />, tone: T.green, title: "Take-home", note: "Salary for each month" },
  { icon: <FaPiggyBank />, tone: T.orange, title: "Provident fund", note: "Your share and your employer's" },
  { icon: <FaFileInvoice />, tone: T.blue, title: "Payslips", note: "PDF and Excel downloads" },
];

/** Asks for the login password before any salary figure is loaded. */
export default function SalaryGate({ orgId, note, onUnlock }: {
  orgId: string; /** Why it is locked again, if it was open. */ note: string | null; onUnlock: (password: string) => Promise<void>;
}) {
  const dashboard = (usePathname() ?? "").startsWith("/dashboard/") ? "dashboard" : "user-dashboard";
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setError("Enter your password.");
    setBusy(true);
    setError(null);
    try {
      await onUnlock(password); // on success the page replaces this screen
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open your salary. Try again.");
      setPassword("");
      setBusy(false);
    }
  }

  const message = error ?? note;
  return (
    <div className="space-y-[14px] text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif]">
      <section className="hrms-card flex flex-col gap-4 p-4 sm:p-6 xl:flex-row xl:items-center xl:justify-between xl:gap-8" aria-labelledby="salary-gate-title">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px] ${T.purple}`} aria-hidden><FaLock /></span>
          <div className="min-w-0">
            <h2 id="salary-gate-title" className="text-[16.5px] font-bold leading-7 tracking-[-0.03em]">Confirm it&apos;s you</h2>
            <p className="text-[12.5px] leading-5 text-[#4a4d78]">Enter your login password to view your salary.</p>
          </div>
        </div>
        <form onSubmit={submit} noValidate className="w-full xl:max-w-[500px]">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <input id="salary-password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Login password" aria-label="Login password" autoComplete="off" autoFocus disabled={busy}
                aria-invalid={Boolean(error)} aria-describedby={message ? "salary-password-note" : undefined}
                className={`h-10 w-full rounded-xl border bg-white px-3.5 pr-11 text-[16px] outline-none transition placeholder:text-[#6b6e92] focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20 disabled:opacity-70 sm:text-[13px] ${error ? "border-[#e0375b]" : "border-[#ddd3e8]"}`} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#5a34cb]">{show ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}</button>
            </div>
            <button type="submit" disabled={busy} className="h-10 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-5 text-[13px] font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70 sm:min-w-[128px]">{busy ? "Checking…" : "View salary"}</button>
          </div>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-[12px] leading-5">
            {message ? <p id="salary-password-note" role={error ? "alert" : "status"} className={error ? "font-medium text-[#b80f36]" : "text-[#4a4d78]"}>{message}</p> : null}
            <Link href={`/${dashboard}/${orgId}/my-info`} className="font-semibold text-[#5a34cb] hover:underline">Forgot password?</Link>
          </div>
        </form>
      </section>

      <ul className="grid gap-[14px] md:grid-cols-3">
        {HIDDEN.map((x) => (
          <li key={x.title} className="hrms-card flex items-center gap-3.5 p-4 sm:px-5 sm:py-[18px]">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${x.tone}`} aria-hidden>{x.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-5">{x.title}</p>
              <p className="text-[11.5px] leading-[18px] text-[#4a4d78]">{x.note}</p>
            </div>
            <span className="shrink-0 text-[16px] md:max-xl:hidden tracking-[0.12em] text-[#a9a3c4]" aria-hidden>••••</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
