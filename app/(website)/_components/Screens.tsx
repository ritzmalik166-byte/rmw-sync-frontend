import Image, { type StaticImageData } from "next/image";

import dashboard from "../_assets/screen-dashboard.webp";

/** Real product screens, captured with sample data. */
export function DashboardShot({ priority = false, className = "" }: { priority?: boolean; className?: string }) {
  return (
    <div className={`shot ${className}`}>
      <Image src={dashboard} alt="RMW HRMS Portal dashboard with today's attendance, monthly trend and leave balance" unoptimized priority={priority} className="block h-auto w-full" />
    </div>
  );
}

export function Phone({ src, alt, priority = false, className = "" }: { src: StaticImageData; alt: string; priority?: boolean; className?: string }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen"><Image src={src} alt={alt} unoptimized priority={priority} className="block h-auto w-full" /></div>
    </div>
  );
}
