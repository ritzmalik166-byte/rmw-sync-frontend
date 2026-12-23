"use client";

import { useMemo, useState } from "react";
import { MdClose, MdSearch } from "react-icons/md";
import { COMMON_EMOJIS, EMOJI_CATEGORIES } from "./emojiData";

type EmojiPickerProps = {
  onSelect: (emoji: string) => void;
  onClose: () => void;
};

export default function EmojiPicker({
  onSelect,
  onClose,
}: EmojiPickerProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Smileys");

  const filteredEmojis = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return COMMON_EMOJIS.filter(
        (item) =>
          item.name.includes(q) ||
          item.emoji.includes(q) ||
          item.category.toLowerCase().includes(q),
      );
    }
    return COMMON_EMOJIS.filter((item) => item.category === activeCategory);
  }, [query, activeCategory]);

  return (
    <div
      className="absolute bottom-full left-0 z-40 mb-2 w-full rounded-2xl border border-[#e2d8ee] bg-white shadow-[0_16px_40px_rgba(40,24,110,0.22)] sm:w-[380px]"
      role="dialog"
      aria-label="Emoji picker"
    >
      <div className="flex items-center justify-between border-b border-[#e9e0ee] px-3 py-2">
        <span className="text-sm font-semibold text-[#0b0b4f]">Emoji</span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[#4a4d78] outline-none hover:bg-[#f1ecff]"
          aria-label="Close emoji picker"
        >
          <MdClose className="text-lg" />
        </button>
      </div>

      <div className="border-b border-[#e9e0ee] px-3 py-2">
        <div className="relative">
          <MdSearch className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-lg text-[#5d6086]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emoji"
            className="w-full rounded-lg border border-[#e9e0ee] bg-[#faf7ff] py-2 pl-9 pr-3 text-sm text-[#0b0b4f] outline-none placeholder:text-[#5d6086] focus:border-[#5a34cb]"
            aria-label="Search emoji"
          />
        </div>
      </div>

      {!query.trim() && (
        <div className="flex gap-1 overflow-x-auto border-b border-[#e9e0ee] px-2 py-1.5 [scrollbar-width:thin]">
          {EMOJI_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 cursor-pointer rounded-full border-0 px-2.5 py-1 text-[12.5px] font-semibold outline-none transition ${
                activeCategory === category
                  ? "bg-[#5a34cb] text-white"
                  : "bg-[#f1ecff] text-[#4a4d78] hover:bg-[#e2d8ff]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      <div className="grid max-h-52 grid-cols-8 gap-0.5 overflow-y-auto p-2 [scrollbar-width:thin]">
        {filteredEmojis.length === 0 ? (
          <p className="col-span-8 py-6 text-center text-sm text-[#5d6086]">
            No emoji found
          </p>
        ) : (
          filteredEmojis.map((item) => (
            <button
              key={`${item.emoji}-${item.name}`}
              type="button"
              onClick={() => onSelect(item.emoji)}
              className="flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-xl outline-none transition hover:bg-[#f1ecff] active:scale-95"
              aria-label={item.name}
            >
              {item.emoji}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
