import type { ReactNode } from "react";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";

/** The first block of both home pages. `lines`: short facts under the greeting. */
export default function GreetingBanner({ name, image, loading, lines, children }: { name: string; image: string | null; loading?: boolean; lines: ReactNode[]; /** Buttons. */ children?: ReactNode }) {
  const h = new Date().getHours();
  return (
    <section className="hrms-banner flex flex-wrap items-center gap-4 rounded-xl px-4 py-4 text-white sm:px-6 sm:py-5">
      <UserAvatar initials={2} name={name} image={image} loading={loading} className="h-14 w-14 rounded-full !bg-white text-[18px] !text-hr-nav" />
      <div className="min-w-0 flex-1 basis-[200px]">
        <h1 className="text-[20px] font-semibold leading-7 tracking-[-0.01em] sm:text-[22px]">{h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, {name.split(/\s+/)[0]}</h1>
        {lines.map((line, i) => (line ? <p key={i} className="text-[13px] leading-5 text-hr-nav-text">{line}</p> : null))}
      </div>
      {children ? <div className="flex flex-wrap gap-2 max-md:w-full max-md:[&>*]:flex-1">{children}</div> : null}
    </section>
  );
}
