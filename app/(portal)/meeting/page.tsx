import { Suspense } from "react";
import MeetingEntry from "@/components/meetings/room/MeetingEntry";

/** /meeting?org=1&code=abc: the address in every invitation, the same for employees and management. */
export default function MeetingPage() {
  return <Suspense fallback={null}><MeetingEntry /></Suspense>;
}
