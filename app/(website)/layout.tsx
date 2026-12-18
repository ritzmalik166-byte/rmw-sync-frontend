import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import type { ReactNode } from "react";

import Footer from "@/components/website/layout/Footer";
import Navbar from "@/components/website/layout/Navbar";
import WebsiteAuthRedirect from "@/components/website/layout/WebsiteAuthRedirect";
import WebsiteMain from "@/components/website/layout/WebsiteMain";

import "./landing.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Why RMW-HR — Attendance, Leave & HR, finally in sync",
  description:
    "Why RMW-HR is the connected HR & attendance suite: biometric device sync, IP-safe check-in, leave, regularization, comp-off, tasks, team chat, payroll inputs and exit management. Free for up to 10 employees.",
};

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${sora.variable} ${jakarta.variable} lp-root flex min-h-screen flex-col font-body text-ink`}>
      <WebsiteAuthRedirect />
      <Navbar />
      <WebsiteMain>{children}</WebsiteMain>
      <Footer />
    </div>
  );
}
