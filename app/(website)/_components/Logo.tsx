import Image from "next/image";

import mark from "../_assets/logo-mark.webp";

/** The portal's own logo, laid out as it is in the portal sidebar. */
export default function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <Image src={mark} alt="" unoptimized priority className="h-11 w-auto" />
      <span className="logo-text"><span>RMW</span><span>HRMS Portal</span></span>
    </span>
  );
}
