import { Plus } from "lucide-react";

import { FAQS } from "../_lib/plans";
import { EnquireButton } from "./Enquiry";

export default function Faq() {
  return (
    <section id="faq" className="band">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <div>
          <h2 className="t-h2">Common questions</h2>
          <p className="t-body mt-4">If yours is not here, send it to us and we will answer it directly.</p>
          <EnquireButton topic="Something else" className="btn btn-outline mt-6">Ask a question</EnquireButton>
        </div>
        <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {FAQS.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0} className="group">
              <summary className="t-h4 flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus className="h-5 w-5 flex-none text-[var(--accent-2)] transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="t-body max-w-[65ch] pb-6">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
