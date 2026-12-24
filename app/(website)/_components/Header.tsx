"use client";

import { ArrowRight, ChevronDown, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { FEATURE_GROUPS } from "../_lib/features";
import { lockScroll } from "../_lib/scroll";
import { SITE, telHref } from "../_lib/site";
import { useNavActions } from "../_lib/useNavActions";
import { EnquireButton } from "./Enquiry";
import Logo from "./Logo";

const LINKS = [
  { label: "Mobile app", href: "/#app" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const pathname = usePathname();
  const { isLoading, actions, isAuthenticated } = useNavActions();
  const [menuOpen, setMenuOpen] = useState(false);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const featuresRef = useRef<HTMLDivElement>(null);

  const closeAll = () => {
    setMenuOpen(false);
    setFeaturesOpen(false);
  };

  useEffect(() => {
    lockScroll(menuOpen);
    return () => lockScroll(false);
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    const onPointer = (e: PointerEvent) => {
      if (!featuresRef.current?.contains(e.target as Node)) setFeaturesOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const navClass = (active: boolean) =>
    `t-sm rounded-lg px-3 py-2.5 font-medium transition-colors hover:text-[var(--accent)] ${active ? "text-[var(--accent)]" : "text-[var(--ink)]"}`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-white/85 backdrop-blur-xl">
      <div className="wrap flex h-[4.5rem] items-center gap-6">
        <Link href="/" onClick={closeAll} className="flex-none">
          <Logo />
          <span className="sr-only"> home</span>
        </Link>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          <div ref={featuresRef}>
            <button type="button" aria-expanded={featuresOpen} onClick={() => setFeaturesOpen((v) => !v)} className={`${navClass(pathname === "/features")} inline-flex items-center gap-1`}>
              Features
              <ChevronDown className={`h-4 w-4 transition-transform ${featuresOpen ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {featuresOpen ? (
              <div className="wrap absolute inset-x-0 top-full pt-2">
                <div className="card p-4 shadow-2xl">
                  <ul className="grid grid-cols-3 gap-1">
                    {FEATURE_GROUPS.map(({ key, icon: Icon, name, short }) => (
                      <li key={key}>
                        <Link href={`/features#group-${key}`} onClick={closeAll} className="flex h-full gap-3.5 rounded-xl p-3.5 hover:bg-[var(--tint)]">
                          <span className="tile"><Icon className="h-5 w-5" aria-hidden /></span>
                          <span>
                            <span className="t-h4 block">{name}</span>
                            <span className="t-sm block">{short}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href="/features" onClick={closeAll} className="link t-sm ml-3.5 mt-3 inline-flex items-center gap-1.5 py-2">
                    See all features explained <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={closeAll} aria-current={pathname === l.href ? "page" : undefined} className={navClass(pathname === l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <a href={telHref(SITE.phones[0])} className={`${navClass(false)} hidden items-center gap-2 xl:inline-flex`}>
            <Phone className="h-4 w-4" aria-hidden /> {SITE.phones[0]}
          </a>
          <div className="hidden min-w-16 justify-end lg:flex">
            {!isLoading && actions.map((a) => (
              <Link key={a.href} href={a.href} className={a.primary ? "btn btn-outline btn-compact" : navClass(pathname === a.href)}>{a.label}</Link>
            ))}
          </div>
          {!isAuthenticated ? <EnquireButton className="btn btn-primary btn-compact hidden sm:inline-flex">Book a demo</EnquireButton> : null}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--tint)] lg:hidden"
          >
            {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav aria-label="Mobile" data-lenis-prevent className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-[var(--line)] bg-white lg:hidden">
          <div className="wrap pb-10 pt-4">
            <Link href="/features" onClick={closeAll} className="t-h3 block py-3">Features</Link>
            <ul className="mb-3 grid gap-x-4 sm:grid-cols-2">
              {FEATURE_GROUPS.map(({ key, icon: Icon, name }) => (
                <li key={key}>
                  <Link href={`/features#group-${key}`} onClick={closeAll} className="flex min-h-12 items-center gap-3 text-[var(--text)]">
                    <Icon className="h-5 w-5 text-[var(--accent-2)]" aria-hidden /> {name}
                  </Link>
                </li>
              ))}
            </ul>
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={closeAll} className="t-h3 block border-t border-[var(--line)] py-4">{l.label}</Link>
            ))}
            <div className="grid gap-3 border-t border-[var(--line)] pt-6 sm:grid-cols-2">
              {actions.map((a) => (
                <Link key={a.href} href={a.href} onClick={closeAll} className="btn btn-outline">{a.label}</Link>
              ))}
              {!isAuthenticated ? <EnquireButton>Book a demo</EnquireButton> : null}
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
