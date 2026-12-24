import { Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { mapHref, SITE, telHref, whatsappHref } from "../_lib/site";

/** Phone, email and office address, read from _lib/site.ts. */
export default function ContactDetails({ compact = false }: { compact?: boolean }) {
  const rows: { icon: LucideIcon; label: string; content: ReactNode }[] = [
    { icon: Phone, label: "Call us", content: SITE.phones.map((p) => <a key={p} href={telHref(p)} className="link block w-fit">{p}</a>) },
    ...(SITE.whatsapp ? [{ icon: MessageCircle, label: "WhatsApp", content: <a href={whatsappHref()} className="link">Chat with us</a> }] : []),
    { icon: Mail, label: "Write to us", content: <a href={`mailto:${SITE.email}`} className="link break-all">{SITE.email}</a> },
    { icon: MapPin, label: "Visit us", content: <a href={mapHref} target="_blank" rel="noopener noreferrer" className="hover:underline">{SITE.address}</a> },
  ];

  return (
    <ul className={compact ? "space-y-3" : "space-y-6"}>
      {rows.map(({ icon: Icon, label, content }) =>
        compact ? (
          <li key={label} className="t-sm flex items-start gap-2.5">
            <Icon className="mt-0.5 h-4 w-4 flex-none text-[var(--accent-2)]" aria-hidden />
            <div><span className="sr-only">{label}: </span>{content}</div>
          </li>
        ) : (
          <li key={label} className="flex items-start gap-4">
            <span className="tile"><Icon className="h-5 w-5" aria-hidden /></span>
            <div><p className="t-h4">{label}</p>{content}</div>
          </li>
        ),
      )}
    </ul>
  );
}
