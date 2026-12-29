"use client";

import { useBackToClose } from "./useBackToClose";

/** Put inside a popup that is not built with Modal or LeaveSheet: the back button closes it. */
export default function BackCloses({ onClose }: { onClose: () => void }) {
  useBackToClose(true, onClose);
  return null;
}
