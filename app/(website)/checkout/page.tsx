"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Checkout links go to the pricing page, where a plan is chosen. */
export default function CheckoutPage() {
  const router = useRouter();
  useEffect(() => router.replace("/pricing"), [router]);
  return <p className="wrap py-24 text-center">Opening pricing. <Link className="link" href="/pricing">Continue</Link></p>;
}
