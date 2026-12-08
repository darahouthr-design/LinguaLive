import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Download,
  Globe,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { LANGUAGES } from "./data/languages";
import { UILang, UI_STRINGS } from "./data/uiStrings";
import { LanguageSelector } from "./components/LanguageSelector";
import { LiveInterpreterView, LiveTurnItem } from "./components/LiveInterpreterView";
import { TextDictationView, TextHistoryPayload } from "./components/TextDictationView";
import { HistoryItem, HistoryView } from "./components/HistoryView";
import { PrivacyPolicyView } from "./components/PrivacyPolicyView";
import { usePWAInstall } from "./hooks/usePWAInstall";
import {
  CameraScan3DIcon,
  History3DIcon,
  LiveVoice3DIcon,
  PrivacyShield3DIcon,
  TextDictation3DIcon,
} from "./components/Icons3D";
import { MotionButton } from "./components/MotionPrimitives";
import { CameraScanResult, CameraScannerModal } from "./components/CameraScannerModal";

type ActiveTab = "live" | "text" | "history" | "privacy";

const HISTORY_STORAGE_KEY = "lingualive_history_v1";

interface VoiceOption {
  id: string;
  display_name: string;
  gender?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("live");
  const [uiLang, setUiLang] = useState<UILang>("km");
  const [sourceLang, setSourceLang] = useState<string>("auto");
  const [targetLang, setTargetLang] = useState<string>("km");
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [voices, setVoices] = useState<VoiceOption[]>([
    { id: "Kore", display_name: "Kore", gender: "female" },
    { id: "Zephyr", display_name: "Zephyr", gender: "female" },
    { id: "Puck", display_name: "Puck", gender: "male" },
    { id: "Charon", display_name: "Charon", gender: "male" },
    { id: "Fenrir", display_name: "Fenrir", gender: "male" },
  ]);
  const [selectedVoice, setSelectedVoice] = useState<string>("mirror");
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
    } catch {
      return [];
    }
  });
  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);
  const [swapTick, setSwapTick] = useState(0);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [pendingCameraScan, setPendingCameraScan] = useState<(CameraScanResult & { id: string }) | null>(null);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const t = UI_STRINGS[uiLang];

  useEffect(() => {
    const onOnline = () => setIsNetworkOnline(true);
    const onOffline = () => setIsNetworkOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!isNetworkOnline) return;
    fetch("/api/voices")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.voices && Array.isArray(data.voices) && data.voices.length > 0) {
          setVoices(data.voices);
        }
      })
      .catch(() => {
        // retain defaults
      });
  }, [isNetworkOnline]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 250)));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const handleAddHistory = useCallback((item: LiveTurnItem | TextHistoryPayload) => {
    setHistory((prev) => [item, ...prev].slice(0, 250));
  }, []);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleSwapLanguages = () => {
    setSwapTick((n) => n + 1);
    if (sourceLang === "auto") {
      setSourceLang(targetLang);
      setTargetLang("en");
      return;
    }
    const prevSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(prevSource);
  };

  const handleExportLog = () => {
    const lines = history.map((h) => {
      const time = new Date(h.timestamp).toISOString();
      return `[${time}] (${h.sourceCode} -> ${h.targetCode} | ${h.mode})\nInput:  ${h.inputText}\nOutput: ${h.outputText}\n`;
    });
    const content =
      lines.length > 0
        ? lines.join("\n")
        : "LinguaLive Translation Log\nNo translation turns recorded yet.\n";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lingualive-transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: "live", label: t.navLive, icon: <LiveVoice3DIcon size={18} /> },
    { id: "text", label: t.navText, icon: <TextDictation3DIcon size={18} /> },
    { id: "history", label: t.navHistory, icon: <History3DIcon size={18} /> },
    { id: "privacy", label: t.navPrivacy, icon: <PrivacyShield3DIcon size={18} /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("live")}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 font-display min-h-[44px] pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl"
          >
            <img
              src="/assets/aistudio/Live_Speech___Translation_Studio_1e1567b9.png"
              alt="LinguaLive Logo"
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
            />
            <span>{t.brand}</span>
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none flex items-center gap-2 ${
                    active
                      ? "text-blue-700 font-semibold"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="desktopNavUnderline"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <MotionButton
              type="button"
              onClick={handleExportLog}
              className="min-h-[40px] px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {t.exportLog}
            </MotionButton>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-8 space-y-5 sm:space-y-6">
        {/* Workspace Control Bar: Mode Switch, Language Pair, UI Language, PWA Install */}
        <section className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="bg-white border border-slate-200/80 rounded-2xl px-2.5 py-1.5 shadow-xs shrink-0">
                <img
                  src="/assets/aistudio/Live_Speech___Translation_Studio_1e1567b9.png"
                  alt="LinguaLive Translation Studio"
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-950 text-balance leading-snug">
                  {uiLang === "km"
                    ? "ស្ទូឌីយោបកប្រែសំឡេង និងកាមេរ៉ា ៨៥+ ភាសា"
                    : "Live Speech & Camera Translation Studio"}
                </h1>
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span>{LANGUAGES.length} languages</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {isNetworkOnline ? (
                    <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span className={isNetworkOnline ? "text-slate-600" : "text-amber-700 font-medium"}>
                    {isNetworkOnline ? t.networkOnline : t.networkOffline}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setActiveTab("privacy")}
                  className="font-mono tabular-nums text-slate-600 hover:text-blue-700 transition-colors"
                >
                  v1.0.0
                </button>
              </div>
              </div>
            </div>

            {/* Workspace Toolbar Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* UI Language Toggle (EN / ខ្មែរ) */}
              <div
                role="group"
                aria-label="Interface Language"
                className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-xl shrink-0"
              >
                <MotionButton
                  type="button"
                  onClick={() => setUiLang("km")}
                  className={`relative min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    uiLang === "km"
                      ? "text-blue-700"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {uiLang === "km" && (
                    <motion.span
                      layoutId="uiLangHighlight"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 bg-white rounded-lg shadow-sm ring-1 ring-blue-200/90"
                    />
                  )}
                  <span className="relative">ខ្មែរ</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => setUiLang("en")}
                  className={`relative min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    uiLang === "en"
                      ? "text-blue-700"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {uiLang === "en" && (
                    <motion.span
                      layoutId="uiLangHighlight"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 bg-white rounded-lg shadow-sm ring-1 ring-blue-200/90"
                    />
                  )}
                  <Globe className="relative w-3 h-3" />
                  <span className="relative">EN</span>
                </MotionButton>
              </div>

              {/* Install PWA App Button */}
              {!isInstalled && (isInstallable || isIOS) && (
                <MotionButton
                  type="button"
                  onClick={() => {
                    if (isInstallable) {
                      void install();
                    } else if (isIOS) {
                      setShowIOSInstallModal(true);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.installApp}</span>
                </MotionButton>
              )}
            </div>
          </div>

          {/* Language Pair Bar (shown on Live & Text views) */}
          {(activeTab === "live" || activeTab === "text") && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
              <LanguageSelector
                label={t.sourceLanguage}
                value={sourceLang}
                onChange={setSourceLang}
                allowAuto={true}
                autoLabel={t.autoDetect}
                searchPlaceholder={t.searchLanguages}
              />

              <MotionButton
                type="button"
                onClick={handleSwapLanguages}
                title="Swap languages"
                aria-label="Swap source and target languages"
                className="self-center min-h-[44px] min-w-[44px] p-2.5 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 rounded-xl text-slate-600 hover:text-blue-700 transition-colors shrink-0 flex items-center justify-center"
              >
                <motion.div
                  animate={{ rotate: swapTick * 180 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ArrowLeftRight className="w-4 h-4 rotate-90 sm:rotate-0" />
                </motion.div>
              </MotionButton>

              <LanguageSelector
                label={t.targetLanguage}
                value={targetLang}
                onChange={setTargetLang}
                allowAuto={false}
                searchPlaceholder={t.searchLanguages}
              />

              <MotionButton
                type="button"
                onClick={() => setIsCameraModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] sm:min-h-[44px] px-4 py-2 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/70 rounded-xl text-xs font-semibold text-slate-800 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <CameraScan3DIcon size={20} />
                <span>{t.cameraScanBtn}</span>
              </MotionButton>
            </div>
          )}
        </section>

        {/* Active Workspace View with Smooth Tab Transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === "live" && (
              <LiveInterpreterView
                sourceLang={sourceLang}
                targetLang={targetLang}
                uiLang={uiLang}
                voices={voices}
                selectedVoice={selectedVoice}
                onSelectVoice={setSelectedVoice}
                onAddHistoryTurn={handleAddHistory}
              />
            )}

            {activeTab === "text" && (
              <TextDictationView
                sourceLang={sourceLang}
                targetLang={targetLang}
                uiLang={uiLang}
                voices={voices}
                selectedVoice={selectedVoice}
                onSelectVoice={setSelectedVoice}
                onSaveHistory={handleAddHistory}
                onOpenCameraScanner={() => setIsCameraModalOpen(true)}
                incomingCameraScan={pendingCameraScan}
              />
            )}

            {activeTab === "history" && (
              <HistoryView
                items={history}
                onDeleteItem={handleDeleteHistory}
                onClearAll={handleClearHistory}
                uiLang={uiLang}
                selectedVoice={selectedVoice}
              />
            )}

            {activeTab === "privacy" && (
              <PrivacyPolicyView uiLang={uiLang} version="1.0.0" />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Thumb-Zone Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 px-1.5 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <MotionButton
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[48px] px-1 py-1 rounded-xl transition-colors overflow-hidden ${
                  active ? "text-blue-700" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobileBottomTabHighlight"
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-1 inset-y-0.5 bg-blue-50/90 border border-blue-200/70 rounded-xl -z-10"
                  />
                )}
                {item.icon}
                <span className="text-[10px] font-semibold tracking-tight mt-0.5 truncate max-w-full whitespace-nowrap">
                  {item.label}
                </span>
              </MotionButton>
            );
          })}
        </div>
      </nav>

      {/* iOS Safari Install Guide Sheet */}
      <AnimatePresence>
        {showIOSInstallModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
            onClick={() => setShowIOSInstallModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 32 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 pb-8 sm:pb-6 shadow-xl border border-slate-200"
            >
              <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/Live_Speech___Translation_Studio_1e1567b9.png"
                  alt="LinguaLive"
                  className="h-10 w-auto object-contain shrink-0"
                />
                <h3 className="text-base font-semibold text-slate-900">Install on iPhone / iPad</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for instant studio access.
              </p>
              <MotionButton
                type="button"
                onClick={() => setShowIOSInstallModal(false)}
                className="mt-5 w-full min-h-[46px] rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Close
              </MotionButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Camera Text Scanner & OCR Modal */}
      <CameraScannerModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        sourceLang={sourceLang}
        targetLang={targetLang}
        uiLang={uiLang}
        selectedVoice={selectedVoice}
        onApplyScanResult={(result) => {
          const scanId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setPendingCameraScan({ ...result, id: scanId });
          setActiveTab("text");
          handleAddHistory({
            id: scanId,
            timestamp: Date.now(),
            sourceCode: result.detectedSourceCode || sourceLang,
            targetCode: targetLang,
            inputText: result.extractedText,
            outputText: result.translatedText,
            mode: "camera-ocr",
          });
        }}
      />
    </div>
    </MotionConfig>
  );
}
