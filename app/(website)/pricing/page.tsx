import type { Metadata } from "next";

import CtaBand from "../_components/CtaBand";
import Faq from "../_components/Faq";
import PricingCalculator from "../_components/PricingCalculator";

export const metadata: Metadata = {
  title: "Pricing",
  description: "RMW-HR is free for up to 10 employees. Compare paid plans, choose add-on modules and estimate your monthly price in rupees.",
};

export default function PricingPage() {
  return (
    <>
      <section className="wrap pt-14 sm:pt-20">
        <h1 className="t-h1 max-w-3xl">Pay for your team size and the modules you use</h1>
        <p className="t-lead mt-5 max-w-2xl">Start free with up to 10 employees. Paid plans have one monthly price for the whole company.</p>
      </section>
      <PricingCalculator />
      <div className="border-t border-[var(--line)]"><Faq /></div>
      <CtaBand />
    </>
  );
}
