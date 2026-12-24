"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { lockScroll } from "../_lib/scroll";
import { sendEnquiry, type Enquiry, type EnquiryResult } from "../_lib/site";
import ContactDetails from "./ContactDetails";

export const TOPICS = ["Product demo", "Pricing and plans", "Biometric machine setup", "Mobile app", "Something else"] as const;
export type Topic = (typeof TOPICS)[number];

const TEAM_SIZES = ["1 to 10", "11 to 50", "51 to 200", "More than 200"];
const PROMPT_KEY = "rmw_enquiry_prompt_seen";
const MARKETING_PATHS = new Set(["/", "/features", "/pricing", "/about"]);

const RESULT_TEXT: Record<EnquiryResult, { title: string; text: string }> = {
  sent: { title: "Enquiry sent", text: "Thank you. Our team will contact you using the details you shared." },
  whatsapp: { title: "One more step", text: "WhatsApp has opened with your enquiry filled in. Press send there to reach us." },
  email: { title: "One more step", text: "Your email app has opened with your enquiry filled in. Press send there to reach us." },
};

/** Shared by the popup and the contact page. */
export function EnquiryForm({ topic = "Product demo", idPrefix = "enquiry" }: { topic?: Topic; idPrefix?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<EnquiryResult | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as unknown as Enquiry;
    setBusy(true);
    setError("");
    try {
      setResult(await sendEnquiry(data));
    } catch (e) {
      setError(e instanceof TypeError ? "We could not reach the server. Check your connection and try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 py-6">
        <CircleCheck className="h-10 w-10 text-emerald-600" aria-hidden />
        <p className="t-h3">{RESULT_TEXT[result].title}</p>
        <p className="t-body">{RESULT_TEXT[result].text}</p>
        <button type="button" className="link t-sm" onClick={() => setResult(null)}>
          Send another enquiry
        </button>
      </div>
    );
  }

  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="field-label" htmlFor={id("name")}>Full name</label>
        <input className="field" id={id("name")} name="name" autoComplete="name" required />
      </div>
      <div>
        <label className="field-label" htmlFor={id("company")}>Company</label>
        <input className="field" id={id("company")} name="company" autoComplete="organization" required />
      </div>
      <div>
        <label className="field-label" htmlFor={id("email")}>Work email</label>
        <input className="field" id={id("email")} name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="field-label" htmlFor={id("phone")}>Phone number</label>
        <input className="field" id={id("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9+\-\s\(\)]{8,18}" title="Enter a phone number with 8 or more digits" required />
      </div>
      <div>
        <label className="field-label" htmlFor={id("size")}>Number of employees</label>
        <select className="field" id={id("size")} name="teamSize" defaultValue="" required>
          <option value="" disabled>Select</option>
          {TEAM_SIZES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="field-label" htmlFor={id("topic")}>I want to talk about</label>
        <select className="field" id={id("topic")} name="topic" defaultValue={topic}>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={id("message")}>Anything we should know? (optional)</label>
        <textarea className="field" id={id("message")} name="message" rows={3} />
      </div>
      {error ? (
        <p role="alert" className="t-sm flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-red-800 sm:col-span-2">
          <CircleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
          {error}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Sending…" : "Send enquiry"}
        </button>
        <p className="t-sm mt-3 text-[var(--muted)]">We use these details only to reply to your enquiry.</p>
      </div>
    </form>
  );
}

const EnquiryContext = createContext<(topic?: Topic) => void>(() => {});

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState<Topic>("Product demo");
  const [session, setSession] = useState(0);
  const [prompt, setPrompt] = useState(false);
  const pathname = usePathname();

  const open = useCallback((next: Topic = "Product demo") => {
    setTopic(next);
    setSession((n) => n + 1); // fresh form each time
    setPrompt(false);
    sessionStorage.setItem(PROMPT_KEY, "1");
  }, []);

  // Open after the fresh form has rendered, so keyboard focus lands inside it.
  useEffect(() => {
    if (session > 0 && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
      lockScroll(true);
    }
  }, [session]);

  const dismissPrompt = () => {
    setPrompt(false);
    sessionStorage.setItem(PROMPT_KEY, "1");
  };

  // Offer help once per visit, after the visitor has read past half the page.
  useEffect(() => {
    if (!MARKETING_PATHS.has(pathname)) return;
    const onScroll = () => {
      if (sessionStorage.getItem(PROMPT_KEY)) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max > 0.5) {
        sessionStorage.setItem(PROMPT_KEY, "1");
        setPrompt(true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const showPrompt = prompt && MARKETING_PATHS.has(pathname);

  return (
    <EnquiryContext.Provider value={open}>
      {children}

      {showPrompt ? (
        <aside aria-label="Book a demo" className="card rise fixed inset-x-4 bottom-4 z-40 p-5 shadow-2xl sm:left-auto sm:right-6 sm:bottom-6 sm:w-[22rem]">
          <button type="button" onClick={dismissPrompt} aria-label="Close" className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--tint)]">
            <X className="h-5 w-5" aria-hidden />
          </button>
          <p className="t-h3 pr-9">See it with your own shifts</p>
          <p className="t-sm mt-1.5">Tell us your team size and machine model, and we will show you how it would work.</p>
          <button type="button" className="btn btn-primary btn-compact mt-4 w-full" onClick={() => open("Product demo")}>
            Book a demo
          </button>
        </aside>
      ) : null}

      <dialog
        ref={dialogRef}
        className="dialog"
        data-lenis-prevent
        onClose={() => lockScroll(false)}
        aria-labelledby="enquiry-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="relative grid overflow-hidden rounded-2xl bg-white md:grid-cols-[17rem_1fr]">
          <div className="on-dark hidden flex-col night md:flex">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div>
                <p className="t-h4">In a demo you will see</p>
                <ul className="t-sm mt-3 space-y-2.5">
                  <li>A punch becoming a daily status</li>
                  <li>A leave request being approved</li>
                  <li>The month-end sheet for payroll</li>
                </ul>
              </div>
              <ContactDetails compact />
            </div>
          </div>
          <div className="p-5 sm:p-8">
            <h2 id="enquiry-title" className="t-h3 pr-12">Talk to our team</h2>
            <p className="t-sm mb-5 mt-1 pr-12">Share a few details so the right person can reply.</p>
            <EnquiryForm key={session} topic={topic} idPrefix="popup" />
          </div>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close enquiry form" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--tint)]">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </dialog>
    </EnquiryContext.Provider>
  );
}

export function EnquireButton({ topic, className = "btn btn-primary", children }: { topic?: Topic; className?: string; children: ReactNode }) {
  const open = useContext(EnquiryContext);
  return (
    <button type="button" className={className} onClick={() => open(topic)}>
      {children}
    </button>
  );
}
