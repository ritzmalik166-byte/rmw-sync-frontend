import About from "@/components/website/landing/About";
import Compare from "@/components/website/landing/Compare";
import { Contact, Faq } from "@/components/website/landing/FaqContact";
import Features from "@/components/website/landing/Features";
import Hero from "@/components/website/landing/Hero";
import Pricing from "@/components/website/landing/Pricing";
import ProductSlider from "@/components/website/landing/ProductSlider";
import Roles from "@/components/website/landing/Roles";

export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <Features />
      <ProductSlider />
      <Compare />
      <Roles />
      <Pricing />
      <Faq />
      <Contact />
    </>
  );
}
