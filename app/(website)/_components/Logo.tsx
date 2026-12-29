import Image from "next/image";

/** The RMW HR logo. `dark` is the version for navy backgrounds. */
export default function Logo({ dark = false }: { dark?: boolean }) {
  return <Image src={dark ? "/brand/rmw-hr-logo-dark-bg.svg" : "/brand/rmw-hr-logo.svg"} alt="RMW HR, Ritz Media World" width={136} height={44} unoptimized loading="eager" className="h-10 w-auto sm:h-11" />;
}
