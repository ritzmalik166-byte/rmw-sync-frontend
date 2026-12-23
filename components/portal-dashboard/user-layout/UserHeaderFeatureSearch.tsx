"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { ArrowRight, Command, Search, X } from "lucide-react";
import {
  buildUserFeatureSearchCatalog,
  filterUserFeatureSearchCatalog,
  highlightUserSearchMatch,
  userNavIconTheme,
  type UserFeatureSearchEntry,
} from "@/lib/userDashboardNav";

function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = highlightUserSearchMatch(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={`${part.text}-${index}`}
            className="rounded bg-[#ffe3a8] px-0.5 font-semibold text-[#0b0b4f] not-italic"
          >
            {part.text}
          </mark>
        ) : (
          <span key={`${part.text}-${index}`}>{part.text}</span>
        ),
      )}
    </>
  );
}

function ResultRow({
  entry,
  query,
  active,
  onSelect,
  onHover,
}: {
  entry: UserFeatureSearchEntry;
  query: string;
  active: boolean;
  onSelect: () => void;
  onHover: () => void;
}) {
  const Icon = entry.icon;
  const theme = userNavIconTheme(entry.id);
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onMouseEnter={onHover}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition ${
        active ? "bg-[#ece5ff] ring-1 ring-[#7145e2]/25" : ""
      }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.activeBg} ${theme.text}`}>
        <Icon className="text-[17px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-[14px] font-semibold text-[#0b0b4f]">
          <HighlightedText text={entry.title} query={query} />
        </span>
        <span className="block truncate text-[12.5px] text-[#4a4d78]">
          <HighlightedText text={entry.subtitle} query={query} />
        </span>
      </span>
      <ArrowRight className={`h-4 w-4 shrink-0 ${active ? "text-[#5a34cb]" : "text-[#b9b3cf]"}`} aria-hidden />
    </button>
  );
}

export default function UserHeaderFeatureSearch({ entries, hint = "Jump to leaves, team, tasks, chat, and more." }: { entries?: UserFeatureSearchEntry[]; hint?: string }) {
  const router = useRouter();
  const params = useParams();
  const orgId = String(params?.org_id ?? "");

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const catalog = useMemo(
    () => entries ?? buildUserFeatureSearchCatalog(orgId),
    [entries, orgId],
  );

  const results = useMemo(
    // with nothing typed the popup lists every feature as quick links
    () => (query.trim() ? filterUserFeatureSearchCatalog(catalog, query) : catalog),
    [catalog, query],
  );

  const showPanel = open;

  const openSearch = useCallback((mobile = false) => {
    if (mobile) {
      setMobileOpen(true);
      window.setTimeout(() => mobileInputRef.current?.focus(), 50);
    } else {
      setOpen(true);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, []);

  const closeAll = useCallback(() => {
    setOpen(false);
    setMobileOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const navigateTo = useCallback(
    (entry: UserFeatureSearchEntry) => {
      closeAll();
      router.push(entry.href);
    },
    [closeAll, router],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isShortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (isShortcut) {
        event.preventDefault();
        if (window.innerWidth < 768) openSearch(true);
        else openSearch(false);
        return;
      }

      if (!showPanel && !mobileOpen) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeAll();
        return;
      }

      if (event.key === "Tab") {
        setOpen(false);
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev + 1) % results.length,
        );
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev - 1 + results.length) % results.length,
        );
        return;
      }

      if (event.key === "Enter" && results[activeIndex]) {
        event.preventDefault();
        navigateTo(results[activeIndex]);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, closeAll, mobileOpen, navigateTo, openSearch, results, showPanel]);

  useEffect(() => {
    if (!showPanel) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (inputRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [showPanel]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const mobileOverlay =
    mounted && mobileOpen
      ? createPortal(
          <div className="fixed inset-0 z-[100000] flex flex-col bg-[#fbf6f8] [font-family:var(--font-inter),system-ui,sans-serif]">
            <div className="hrms-popup-header px-3 py-3.5">
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden
                  />
                  <input
                    ref={mobileInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search your workspace features…"
                    className="w-full rounded-full bg-white py-2.5 pl-9 pr-3 text-[15px] text-[#0b0b4f] outline-none placeholder:text-[#5c5f82] focus:ring-2 focus:ring-[#ffb21a]"
                    autoComplete="off"
                    aria-label="Search features"
                  />
                </div>
                <button
                  type="button"
                  onClick={closeAll}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
                  aria-label="Close search"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-2 px-1 text-[12px] text-[#d9d2fa]">
                {hint}
              </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
              <SearchResultsBody
                query={query}
                results={results}
                activeIndex={activeIndex}
                setActiveIndex={setActiveIndex}
                onSelect={navigateTo}
              />
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div className="hidden min-w-0 flex-1 items-center justify-end md:flex">
        <div className="relative w-full max-w-[352px]">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3b3f72]"
            aria-hidden
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            placeholder="Search features…"
            className="h-[45px] w-full rounded-full border border-[#d8d5e8] bg-[#efebf0]/90 pl-[46px] pr-20 text-[14.5px] text-[#0b0b4f] outline-none transition placeholder:text-[#5c5f82] focus:border-[#6b42e0] focus:bg-white focus:ring-2 focus:ring-[#6b42e0]/20"
            autoComplete="off"
            aria-label="Search dashboard features"
            aria-expanded={showPanel}
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 hidden h-6 -translate-y-1/2 items-center gap-1.5 rounded-md border border-[#e2deec] bg-[#faf8fb] px-2 text-[13px] font-medium text-[#4a4d78] sm:inline-flex">
            <Command className="h-3.5 w-3.5" aria-hidden />
            K
          </span>
          {showPanel ? (
            <div
              ref={panelRef}
              className="hrms-popup notifications-panel-enter absolute right-0 top-[calc(100%+12px)] z-30 w-[420px]"
              role="listbox"
              aria-label="Feature search results"
            >
              <SearchResultsBody
                query={query}
                results={results}
                activeIndex={activeIndex}
                setActiveIndex={setActiveIndex}
                onSelect={navigateTo}
              />
            </div>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={() => openSearch(true)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e4deea] bg-[#fbf5f5] text-[#171a55] shadow-[0_2px_6px_rgba(60,45,120,0.1)] transition hover:text-[#5a34cb] md:hidden"
        aria-label="Search features"
      >
        <Search className="h-4 w-4" />
      </button>

      {mobileOverlay}
    </>
  );
}

function SearchResultsBody({
  query,
  results,
  activeIndex,
  setActiveIndex,
  onSelect,
}: {
  query: string;
  results: UserFeatureSearchEntry[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onSelect: (entry: UserFeatureSearchEntry) => void;
}) {
  if (results.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ece5ff] text-[#5a34cb]" aria-hidden><Search className="h-5 w-5" /></span>
        <p className="text-[14px] font-semibold text-[#0b0b4f]">No matching features</p>
        <p className="mt-1 text-[12.5px] text-[#4a4d78]">
          Try another keyword such as leave, team, or tasks.
        </p>
      </div>
    );
  }

  return (
    <div className="p-2 md:max-h-[min(70vh,440px)] md:overflow-y-auto">
      <p className="px-3 py-1.5 text-[12.5px] font-semibold text-[#5a34cb]">
        {query.trim() ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Quick links"}
      </p>
      <div className="space-y-0.5">
        {results.map((entry, index) => (
          <ResultRow
            key={entry.id}
            entry={entry}
            query={query}
            active={activeIndex === index}
            onHover={() => setActiveIndex(index)}
            onSelect={() => onSelect(entry)}
          />
        ))}
      </div>
    </div>
  );
}
