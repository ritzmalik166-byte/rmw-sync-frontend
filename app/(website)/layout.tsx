import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import type { ReactNode } from "react";

import WebsiteAuthRedirect from "@/components/website/layout/WebsiteAuthRedirect";

import DemoBar from "./_components/DemoBar";
import { EnquiryProvider } from "./_components/Enquiry";
import Footer from "./_components/Footer";
import Header from "./_components/Header";
import Main from "./_components/Main";
import SmoothScroll from "./_components/SmoothScroll";
import "./landing.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  icons: { icon: "/brand/rmw-hr-app-icon.png", apple: "/brand/rmw-hr-app-icon.png" },
  title: { default: "RMW-HR | Attendance, leave and HR software", template: "%s | RMW-HR" },
  description:
    "RMW-HR connects your biometric attendance machines with leave, employee records, tasks and payroll data. Free for up to 10 employees.",
};

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${sora.variable} ${jakarta.variable} site flex min-h-screen flex-col`}>
      <WebsiteAuthRedirect />
      <SmoothScroll />
      <EnquiryProvider>
        <Header />
        <Main>{children}</Main>
        <Footer />
        <DemoBar />
      </EnquiryProvider>
    </div>
  );
}
