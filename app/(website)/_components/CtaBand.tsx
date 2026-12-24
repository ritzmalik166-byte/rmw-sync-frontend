import Link from "next/link";

import { EnquireButton } from "./Enquiry";

export default function CtaBand() {
  return (
    <section className="on-dark night relative overflow-hidden">
      <span aria-hidden data-depth="60" className="glow -right-20 -top-24 bg-[#ff8c6e]" />
      <div className="wrap relative flex flex-col gap-8 py-14 sm:py-20 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="t-h2">Start with your next working day</h2>
          <p className="t-lead mt-3">Create a free account for up to 10 employees, or see it in a demo first.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <EnquireButton className="btn btn-light">Book a demo</EnquireButton>
          <Link href="/register?plan=basic" className="btn btn-ghost-dark">Create free account</Link>
        </div>
      </div>
    </section>
  );
}
