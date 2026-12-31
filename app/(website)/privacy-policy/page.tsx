import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import ContactDetails from "../_components/ContactDetails";
import { SITE } from "../_lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What personal data RMW-HR collects on its website, HR portal and mobile app, why it is used, who can see it and how to ask for it to be corrected or deleted.",
  alternates: { canonical: "https://hr.ritzmediaworld.com/privacy-policy" },
};

/** Change this date whenever the text below changes. */
const UPDATED = "30 December 2026";

const mail = <a href={`mailto:${SITE.email}?subject=Privacy%20request`} className="link break-words">{SITE.email}</a>;

const List = ({ items }: { items: [string, string][] }) => (
  <ul className="list-disc space-y-2 pl-5 marker:text-[var(--accent-2)]">
    {items.map(([name, text]) => <li key={name}><strong className="text-[var(--ink)]">{name}:</strong> {text}</li>)}
  </ul>
);

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "scope",
    title: "Who this policy covers",
    body: (
      <>
        <p>This policy covers the RMW-HR website at hr.ritzmediaworld.com, the HR portal and the RMW-HR mobile app. &ldquo;We&rdquo; means Ritz Media World, which runs RMW-HR.</p>
        <p>If you use RMW-HR as an employee, your employer decides which of your records are kept, why they are needed and who can open them. We process those records on your employer&apos;s behalf. For website enquiries and for the accounts of people who register a company, we decide how the data is used.</p>
      </>
    ),
  },
  {
    id: "data",
    title: "Information we collect",
    body: (
      <>
        <p>What is held about you depends on how you use RMW-HR and which features your employer has turned on.</p>
        <List
          items={[
            ["Enquiries", "your name, email, phone number, company, team size and message."],
            ["Account and profile", "name, email, phone number, password, photo, address, role, department and team. Passwords are stored in hashed form."],
            ["Attendance", "punch times, shifts, working hours, corrections, and the employee code and device number sent by the attendance machine."],
            ["Leave", "leave requests, reasons, balances, comp-off claims and approval decisions."],
            ["Identity and education documents", "files such as Aadhaar, PAN, passport-size photos, marksheets, certificates and offer letters."],
            ["Salary and bank details", "salary structure, payslips, deductions, bank account number, IFSC code and UAN."],
            ["Other people's details", "your emergency contact, and referees at previous employers used for background verification."],
            ["Work records", "tasks, company assets assigned to you, and resignation or exit records."],
            ["Chat and meetings", "messages, shared files, online status, and meeting details."],
            ["Technical data", "IP address used to approve web check-ins, activity logs, and the device name, platform and app version of phones signed in to the app."],
          ]}
        />
        <p>We receive this from you, from your employer&apos;s HR team and managers, and from your employer&apos;s attendance system. If you give us someone else&apos;s details, please let them know first.</p>
      </>
    ),
  },
  {
    id: "biometrics",
    title: "Biometric attendance machines",
    body: <p>Fingerprint and face matching happens on your employer&apos;s own attendance system. RMW-HR receives the resulting punch record, such as the employee code, time and device number. Our sync program does not upload fingerprint or face templates to RMW-HR.</p>,
  },
  {
    id: "permissions",
    title: "Mobile app permissions",
    body: (
      <>
        <p>The app uses these phone features:</p>
        <List
          items={[
            ["Camera", "to take a profile, chat or asset photo, and to show your video in meetings."],
            ["Microphone", "to let you speak in meetings."],
            ["Photos and files", "to upload the items you choose."],
            ["Screen sharing", "to show your screen in a meeting, only after you start it."],
            ["Bluetooth and audio settings", "to use your headset or speaker in meetings."],
          ]}
        />
        <p>You can turn off camera, microphone and photo access in your phone settings. The related feature will stop working, but the rest of the app will not be affected. The app does not ask for your GPS location or your phone contacts.</p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use information",
    body: (
      <>
        <ul className="list-disc space-y-2 pl-5 marker:text-[var(--accent-2)]">
          <li>To create accounts, sign people in and send one-time login codes.</li>
          <li>To run the features your employer uses, including attendance, leave, payroll, documents, tasks, chat and meetings.</li>
          <li>To send service messages, such as codes and work notifications.</li>
          <li>To answer enquiries and give support.</li>
          <li>To protect accounts, investigate misuse and fix faults.</li>
          <li>To meet legal obligations.</li>
        </ul>
        <p>We process data with your consent, on your employer&apos;s instructions, or where the law otherwise allows or requires it. We do not sell personal data or use employee records for advertising.</p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who can see it",
    body: (
      <>
        <List
          items={[
            ["Your employer", "administrators, HR, managers and other colleagues, according to the access your employer gives them."],
            ["Service providers", "companies that help us run RMW-HR, including server hosting, Cloudinary for storing uploaded images and documents, and SMS and email delivery services."],
            ["Authorities", "courts, regulators or government bodies, when the law requires it."],
            ["A new owner", "if the RMW-HR business is merged or sold, subject to this policy."],
          ]}
        />
        <p>Some service providers may store or process data outside India. Where they do, we follow the applicable rules on such transfers.</p>
      </>
    ),
  },
  {
    id: "storage",
    title: "Cookies and browser storage",
    body: <p>RMW-HR uses cookies and your browser&apos;s storage to keep you signed in, remember your company and display choices, and load pages faster. The mobile app keeps its sign-in details in your phone&apos;s secure storage. We do not use advertising or third-party analytics cookies. Clearing this storage signs you out.</p>,
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <>
        <p>Employee records are kept while your employer uses RMW-HR and needs them, including after you leave if employment, tax or other laws require it. Enquiries are kept for as long as we need them to respond and follow up.</p>
        <p>When data is no longer needed, or a valid deletion request is accepted, we delete it unless the law requires us to keep it. Copies in backups may remain for a limited time after that.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: <p>We use encrypted connections, hashed passwords, one-time login codes, role-based access and activity logs. No system is completely secure, so please keep your password and codes private and tell us quickly if you suspect misuse. If a personal data breach occurs, we will notify affected people and authorities as the law requires.</p>,
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: (
      <>
        <p>Subject to applicable law, including India&apos;s Digital Personal Data Protection Act, 2023, you can ask to:</p>
        <ul className="list-disc space-y-2 pl-5 marker:text-[var(--accent-2)]">
          <li>see the personal data held about you and how it is used;</li>
          <li>correct, complete or update it;</li>
          <li>delete it, or close your account;</li>
          <li>withdraw consent you gave earlier;</li>
          <li>nominate someone to act for you if you die or cannot act yourself;</li>
          <li>have a complaint looked into.</li>
        </ul>
        <p>Employees should contact their HR team first, because the employer controls those records. You can also write to us at {mail} from your registered email address. We may need to confirm your identity, and we will pass requests about employee records to your employer.</p>
        <p>If you are not satisfied with our answer, you may complain to the Data Protection Board of India, where the law provides for it.</p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <p>RMW-HR is a workplace service and is not meant for anyone under 18. If you believe a child&apos;s data has been given to us, write to {mail} and we will look into it.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>We may update this policy when RMW-HR or the law changes. The latest version will always be on this page with its date. If a change is significant, we will take reasonable steps to tell users.</p>,
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <section className="scene">
        <div className="wrap py-14 sm:py-20">
          <h1 className="t-h1">Privacy Policy</h1>
          <p className="t-lead mt-5 max-w-2xl">What personal data RMW-HR holds, why it is needed, who can see it and what you can ask us to do with it.</p>
          <p className="t-sm mt-5">Last updated: {UPDATED}</p>
        </div>
      </section>

      <div className="wrap grid gap-10 py-14 sm:py-20 lg:grid-cols-[16rem_1fr] lg:gap-16">
        <nav aria-label="On this page" className="self-start lg:sticky lg:top-28">
          <h2 className="t-h4">On this page</h2>
          <ul className="t-sm mt-2">
            {[...SECTIONS, { id: "contact", title: "Contact us" }].map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="inline-block py-1 hover:text-[var(--accent)] hover:underline">{s.title}</a></li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-[70ch] space-y-12">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id}>
              <h2 className="t-h3">{s.title}</h2>
              <div className="t-body mt-3 space-y-4">{s.body}</div>
            </section>
          ))}
          <section id="contact">
            <h2 className="t-h3">Contact us</h2>
            <p className="t-body mb-6 mt-3">For privacy questions, requests or complaints, use the details below or our <Link href="/contact" className="link">contact page</Link>.</p>
            <ContactDetails />
          </section>
        </div>
      </div>
    </>
  );
}
