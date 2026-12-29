import Image, { type StaticImageData } from "next/image";

import dashboardSmall from "../_assets/screen-dashboard-small.webp";
import dashboard from "../_assets/screen-dashboard.webp";

/** A product screen in a browser window. Every screen is the real product, captured with sample data. */
export function Browser({ src, small, alt, eager = false, className = "" }: { src: StaticImageData; /** A closer crop for phones. */ small?: StaticImageData; alt: string; eager?: boolean; className?: string }) {
  return (
    <div className={`shot ${className}`}>
      <div className="shot-bar" aria-hidden><i /><i /><i /></div>
      <picture>
        {small ? <source media="(max-width: 639px)" srcSet={small.src} width={small.width} height={small.height} /> : null}
        <Image src={src} alt={alt} unoptimized loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className="block h-auto w-full" />
      </picture>
    </div>
  );
}

export function DashboardShot({ priority = false, small = false, className = "" }: { priority?: boolean; small?: boolean; className?: string }) {
  return <Browser src={dashboard} small={small ? dashboardSmall : undefined} alt="RMW HR dashboard with today's attendance, the last six working days and people present by department" eager={priority} className={className} />;
}

export function Phone({ src, alt, priority = false, className = "" }: { src: StaticImageData; alt: string; priority?: boolean; className?: string }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen"><Image src={src} alt={alt} unoptimized loading={priority ? "eager" : "lazy"} className="block h-auto w-full" /></div>
    </div>
  );
}
