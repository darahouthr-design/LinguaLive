import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Copy, Loader2, Search, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { getLanguageByCode } from "../data/languages";
import { UILang, UI_STRINGS } from "../data/uiStrings";
import { fetchTtsWavBase64, triggerBlobDownload, wavBase64ToBlob } from "../utils/audioPcm";
import { DownloadAudio3DIcon, History3DIcon, Speaker3DIcon } from "./Icons3D";
import { MotionButton, MotionCard, MotionListItem } from "./MotionPrimitives";
import { CircularProgressRing } from "./CircularProgressRing";

export interface HistoryItem {
  id: string;
  timestamp: number;
  sourceCode: string;
  targetCode: string;
  inputText: string;
  outputText: string;
  mode: "live-ai" | "text-online" | "camera-ocr";
}

interface HistoryViewProps {
  items: HistoryItem[];
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  uiLang: UILang;
  selectedVoice: string;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  onDeleteItem,
  onClearAll,
  uiLang,
  selectedVoice,
}) => {
  const t = UI_STRINGS[uiLang];
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "voice" | "text">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filterMode === "voice" && item.mode !== "live-ai") {
        return false;
      }
      if (filterMode === "text" && item.mode !== "text-online" && item.mode !== "camera-ocr") {
        return false;
      }
      if (!q) return true;
      return (
        item.inputText.toLowerCase().includes(q) ||
        item.outputText.toLowerCase().includes(q)
      );
    });
  }, [items, query, filterMode]);

  const speak = (text: string, code: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langObj = getLanguageByCode(code);
    utter.lang = langObj?.speechCode || code;
    window.speechSynthesis.speak(utter);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDownloadAudio = async (item: HistoryItem) => {
    if (!item.outputText.trim()) return;
    setErrorMsg(null);
    setDownloadingId(item.id);
    try {
      const base64 = await fetchTtsWavBase64(item.outputText, selectedVoice);
      triggerBlobDownload(
        wavBase64ToBlob(base64),
        `lingualive-${item.targetCode}-${item.timestamp}.wav`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to download audio.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <MotionCard className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <History3DIcon size={28} />
          <h2 className="text-base font-semibold text-slate-900">{t.historyTitle}</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            ({filtered.length})
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex items-center w-full sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter transcripts..."
              className="w-full min-h-[44px] sm:min-h-[38px] pl-10 pr-3 py-2 sm:py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-3 w-full sm:w-auto sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(["all", "voice", "text"] as const).map((m) => {
              const active = filterMode === m;
              return (
                <MotionButton
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`relative px-3 py-1.5 min-h-[40px] sm:min-h-[32px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? "text-blue-700 font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="historyFilterHighlight"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-xs ring-1 ring-blue-200/70"
                    />
                  )}
                  <span className="relative z-10">
                    {m === "all" ? "All" : m === "voice" ? "Voice" : "Text"}
                  </span>
                </MotionButton>
              );
            })}
          </div>

          {items.length > 0 && (
            <MotionButton
              type="button"
              onClick={onClearAll}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-red-600 bg-red-50/60 hover:bg-red-50 border border-red-200/70 rounded-xl transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t.clearHistory}</span>
            </MotionButton>
          )}
        </div>
      </div>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="mx-4 sm:mx-5 mt-4 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {filtered.length === 0 ? (
        <div className="px-6 py-14 text-center text-sm text-slate-500">
          {t.historyEmpty}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {filtered.map((item, idx) => {
              const src = item.sourceCode === "auto" ? null : getLanguageByCode(item.sourceCode);
              const tgt = getLanguageByCode(item.targetCode);
              const dt = new Date(item.timestamp).toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              const modeLabel =
                item.mode === "live-ai"
                  ? "Live Speech AI"
                  : item.mode === "camera-ocr"
                  ? "Camera OCR"
                  : "Neural Text";

              const isLatest = idx === 0;
              return (
                <MotionListItem
                  key={item.id}
                  index={idx}
                  className={`relative overflow-hidden px-4 sm:px-5 py-4 transition-colors ${
                    isLatest ? "bg-emerald-50/40 hover:bg-emerald-50/65" : "hover:bg-slate-50/70"
                  }`}
                >
                  {isLatest && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ opacity: 0.7, x: "-100%" }}
                      animate={{ opacity: 0, x: "110%" }}
                      transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-emerald-100/80 to-transparent"
                    />
                  )}
                  <div className="relative flex flex-wrap items-center justify-between gap-2.5 mb-2.5">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono tabular-nums">{dt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-blue-700 font-medium">
                        {modeLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">
                        {src?.name || "Auto"} → {tgt?.name || item.targetCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <CircularProgressRing
                        progress={100}
                        size={30}
                        strokeWidth={2.75}
                        animateFromZeroOnMount={isLatest}
                      />
                      <MotionButton
                        type="button"
                        onClick={() => speak(item.outputText, item.targetCode)}
                        title={t.listenBtn}
                        aria-label={t.listenBtn}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition-colors"
                      >
                        <Speaker3DIcon size={16} />
                      </MotionButton>
                      <MotionButton
                        type="button"
                        onClick={() => void handleDownloadAudio(item)}
                        disabled={downloadingId === item.id}
                        title={t.downloadAudio}
                        aria-label={t.downloadAudio}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition-colors disabled:opacity-50"
                      >
                        {downloadingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <DownloadAudio3DIcon size={16} />
                        )}
                      </MotionButton>
                      <MotionButton
                        type="button"
                        onClick={() => void handleCopy(item.id, `${item.inputText}\n${item.outputText}`)}
                        title={t.copyBtn}
                        aria-label={t.copyBtn}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </MotionButton>
                      <MotionButton
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        title="Delete"
                        aria-label="Delete"
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </MotionButton>
                    </div>
                  </div>

                  <div className="relative grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                    <p className="text-sm text-slate-700 leading-relaxed">{item.inputText}</p>
                    <div
                      className={`rounded-xl px-3 py-2 transition-colors ${
                        isLatest ? "bg-emerald-50/80 ring-1 ring-emerald-200/80" : ""
                      }`}
                    >
                      <p
                        dir={tgt?.rtl ? "rtl" : "ltr"}
                        className="text-sm font-semibold text-slate-900 leading-relaxed"
                      >
                        {item.outputText}
                      </p>
                    </div>
                  </div>
                </MotionListItem>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </MotionCard>
  );
};
