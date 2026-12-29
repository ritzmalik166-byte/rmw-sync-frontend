import { ArrowUpRight, Quote } from "lucide-react";
import Image from "next/image";

import { CUSTOMERS } from "../_lib/customers";

export default function Customers() {
  return (
    <section id="customers" className="band">
      <div className="wrap">
        <div className="max-w-3xl">
          <h2 className="t-h2">Companies that run on RMW-HR</h2>
          <p className="t-lead mt-4">From advertising agencies to a property platform and an AI film studio.</p>
        </div>
        <ul data-reveal-group className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {CUSTOMERS.map((c) => {
            const t = c.testimonial;
            return (
              <li key={c.name} className="card flex flex-col p-6 sm:p-8">
                <div className="flex items-center gap-5">
                  <span className={`flex h-20 w-28 flex-none items-center justify-center rounded-xl p-2.5 ${c.darkLogo ? "night" : "border border-[var(--line)] bg-white"}`}>
                    <Image src={c.logo} alt={`${c.name} logo`} unoptimized className="max-h-full w-auto object-contain" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="t-h3">{c.name}</h3>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="link t-sm inline-flex items-center gap-1 py-2.5">
                      Visit website <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </a>
                  </div>
                </div>
                <p className="t-body mt-5">{c.about}</p>
                {t.approved ? (
                  <figure className="mt-5 border-t border-[var(--line)] pt-5">
                    <Quote className="h-6 w-6 text-[var(--sun)]" fill="currentColor" aria-hidden />
                    <blockquote className="t-body mt-3 font-medium text-[var(--ink)]">{t.quote}</blockquote>
                    {t.person ? <figcaption className="t-sm mt-4"><b className="text-[var(--ink)]">{t.person}</b>, {t.role}, {c.name}</figcaption> : null}
                  </figure>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
