import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { LANGUAGES, LanguageOption } from "../data/languages";
import { MotionButton } from "./MotionPrimitives";

interface LanguageSelectorProps {
  value: string;
  onChange: (code: string) => void;
  allowAuto?: boolean;
  autoLabel?: string;
  label: string;
  searchPlaceholder?: string;
  disabled?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  value,
  onChange,
  allowAuto = false,
  autoLabel = "Auto-detect",
  label,
  searchPlaceholder = "Search 85+ languages...",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const selectedLang: LanguageOption | undefined = useMemo(
    () => LANGUAGES.find((l) => l.code === value),
    [value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
    );
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<string, LanguageOption[]>();
    for (const lang of filtered) {
      const list = map.get(lang.region) ?? [];
      list.push(lang);
      map.set(lang.region, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const pickerContent = (
    <>
      <div className="p-3 border-b border-slate-100">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[42px] pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
        </div>
      </div>

      <div className="max-h-[55vh] sm:max-h-72 overflow-y-auto py-1.5">
        {allowAuto && !query.trim() && (
          <button
            type="button"
            onClick={() => {
              onChange("auto");
              setOpen(false);
            }}
            className={`w-full min-h-[46px] sm:min-h-[38px] px-4 py-2 text-left text-sm flex items-center justify-between transition-colors ${
              value === "auto"
                ? "bg-blue-50 text-blue-700 font-semibold"
                : "text-slate-800 hover:bg-slate-50"
            }`}
          >
            <span>{autoLabel}</span>
            {value === "auto" && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
          </button>
        )}

        {grouped.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-slate-500">
            No matching language found
          </div>
        ) : (
          grouped.map(([region, langs]) => (
            <div key={region} className="py-1">
              <div className="px-4 py-1 text-xs font-medium text-slate-400">
                {region}
              </div>
              {langs.map((lang) => {
                const active = lang.code === value;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      onChange(lang.code);
                      setOpen(false);
                    }}
                    className={`w-full min-h-[46px] sm:min-h-[38px] px-4 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? "bg-blue-50 text-blue-700 font-semibold"
                        : "text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2 truncate">
                      <span className="truncate">{lang.name}</span>
                      <span className="text-slate-400 text-xs truncate">{lang.nativeName}</span>
                    </div>
                    {active && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1 sm:flex-initial sm:min-w-[240px]">
      <MotionButton
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border rounded-xl text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[46px] sm:min-h-[44px] ${
          open
            ? "border-blue-500 ring-2 ring-blue-500/15"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 shrink-0">{label}</span>
          <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
          <span className="text-sm font-semibold text-slate-900 truncate">
            {value === "auto"
              ? autoLabel
              : selectedLang
              ? `${selectedLang.name} (${selectedLang.nativeName})`
              : value}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-blue-600" : ""
          }`}
        />
      </MotionButton>

      <AnimatePresence>
        {open && (
          <>
            {/* Desktop Dropdown Popover */}
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="hidden sm:block absolute left-0 w-[340px] z-40 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
            >
              {pickerContent}
            </motion.div>

            {/* Mobile Bottom Sheet */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="sm:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs"
              onClick={() => setOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl overflow-hidden pb-safe"
              >
                <div className="pt-3 pb-1 flex flex-col items-center">
                  <div className="w-10 h-1.5 bg-slate-300 rounded-full mb-2" />
                  <span className="text-xs font-semibold text-slate-500">{label}</span>
                </div>
                {pickerContent}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
