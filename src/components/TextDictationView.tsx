import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { getLanguageByCode } from "../data/languages";
import { UILang, UI_STRINGS } from "../data/uiStrings";
import {
  estimatePitchHzFromBuffer,
  fetchTtsWavBase64,
  pcmFloat32ToBase64,
  triggerBlobDownload,
  wavBase64ToBlob,
} from "../utils/audioPcm";
import {
  CameraScan3DIcon,
  DownloadAudio3DIcon,
  Speaker3DIcon,
  TextDictation3DIcon,
  VoiceMirror3DIcon,
} from "./Icons3D";
import { MotionButton, MotionCard, MotionListItem } from "./MotionPrimitives";
import { CircularProgressRing } from "./CircularProgressRing";
import type { CameraScanResult } from "./CameraScannerModal";

export interface TextHistoryPayload {
  id: string;
  timestamp: number;
  sourceCode: string;
  targetCode: string;
  inputText: string;
  outputText: string;
  mode: "text-online" | "camera-ocr";
}

interface VoiceOption {
  id: string;
  display_name: string;
  gender?: string;
}

interface TextDictationViewProps {
  sourceLang: string;
  targetLang: string;
  uiLang: UILang;
  voices: VoiceOption[];
  selectedVoice: string;
  onSelectVoice: (voice: string) => void;
  onSaveHistory: (item: TextHistoryPayload) => void;
  onOpenCameraScanner?: () => void;
  incomingCameraScan?: (CameraScanResult & { id: string }) | null;
}

const getSamplePrompts = (targetLang: string) => [
  targetLang === "km"
    ? { label: "English Greeting", text: "Hello! How are you doing today? Nice to meet you." }
    : { label: "Khmer Greeting", text: "សួស្តី! តើអ្នកសុខសប្បាយជាទេ? ខ្ញុំរីករាយណាស់ដែលបានជួបអ្នក។" },
  { label: "Travel Question", text: "Excuse me, could you tell me where the nearest train station is?" },
  { label: "Restaurant Order", text: "May I see the menu and have a bottle of water, please?" },
  { label: "Medical Help", text: "I need to find a pharmacy or clinic nearby." },
];

export const TextDictationView: React.FC<TextDictationViewProps> = ({
  sourceLang,
  targetLang,
  uiLang,
  voices,
  selectedVoice,
  onSelectVoice,
  onSaveHistory,
  onOpenCameraScanner,
  incomingCameraScan,
}) => {
  const t = UI_STRINGS[uiLang];
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [romanization, setRomanization] = useState("");
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [detectedLang, setDetectedLang] = useState("");
  const [sourceBadge, setSourceBadge] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);
  const [capturedPitchHz, setCapturedPitchHz] = useState<number | null>(null);
  const [cachedAudio, setCachedAudio] = useState<{ key: string; base64: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [translationProgress, setTranslationProgress] = useState(0);
  const [highlightPulseKey, setHighlightPulseKey] = useState(0);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const progressTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioElemRef = useRef<HTMLAudioElement | null>(null);
  const isDictatingRef = useRef(false);
  const pitchSamplesRef = useRef<number[]>([]);

  const stopDictation = useCallback(() => {
    isDictatingRef.current = false;
    setIsDictating(false);
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopDictation();
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    };
  }, [stopDictation]);

  const triggerCompletionHighlight = useCallback(() => {
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    setHighlightPulseKey((k) => k + 1);
    setIsHighlighted(true);
    highlightTimerRef.current = window.setTimeout(() => {
      setIsHighlighted(false);
    }, 1800);
  }, []);

  const appliedScanIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!incomingCameraScan || appliedScanIdRef.current === incomingCameraScan.id) return;
    appliedScanIdRef.current = incomingCameraScan.id;
    setErrorMsg(null);
    setSourceText(incomingCameraScan.extractedText);
    setTranslatedText(incomingCameraScan.translatedText);
    setRomanization(incomingCameraScan.romanization);
    setAlternatives(incomingCameraScan.alternatives);
    const nativePart = incomingCameraScan.detectedSourceNativeName
      ? ` (${incomingCameraScan.detectedSourceNativeName})`
      : "";
    const scriptPart = incomingCameraScan.detectedScript
      ? ` · ${incomingCameraScan.detectedScript}`
      : "";
    setDetectedLang(`${incomingCameraScan.detectedSourceName}${nativePart}${scriptPart}`);
    setSourceBadge("Camera OCR");
    setTranslationProgress(100);
    triggerCompletionHighlight();
  }, [incomingCameraScan, triggerCompletionHighlight]);

  const handleTranslate = useCallback(
    async (textOverride?: string) => {
      const input = (textOverride ?? sourceText).trim();
      if (progressTimerRef.current) {
        window.clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }

      if (!input) {
        setTranslatedText("");
        setRomanization("");
        setAlternatives([]);
        setSourceBadge("");
        setTranslationProgress(0);
        setIsHighlighted(false);
        return;
      }

      setErrorMsg(null);
      setIsTranslating(true);
      setIsHighlighted(false);
      setTranslationProgress(0);

      // Start smooth 0% -> 88% progress ramp while request runs
      const startAt = Date.now();
      progressTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startAt;
        // Asymptotically approaches 88%
        const nextPct = Math.min(88, Math.round(88 * (1 - Math.exp(-elapsed / 650))));
        setTranslationProgress((prev) => Math.max(prev, nextPct));
      }, 60);

      try {
        const srcObj = sourceLang === "auto" ? null : getLanguageByCode(sourceLang);
        const tgtObj = getLanguageByCode(targetLang);
        const resp = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: input,
            sourceLang,
            sourceLangName: srcObj?.name,
            targetLang,
            targetLangName: tgtObj?.name || targetLang,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || "Translation failed");
        }
        if (progressTimerRef.current) {
          window.clearInterval(progressTimerRef.current);
          progressTimerRef.current = null;
        }
        setTranslatedText(data.translatedText || "");
        setRomanization(data.romanization || "");
        setAlternatives(Array.isArray(data.alternatives) ? data.alternatives : []);
        setDetectedLang(data.detectedSourceName || "");
        setSourceBadge("Online Neural Translation");
        setTranslationProgress(100);
        triggerCompletionHighlight();

        const resolvedSrc = data.detectedSourceCode || sourceLang;
        onSaveHistory({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          sourceCode: resolvedSrc,
          targetCode: targetLang,
          inputText: input,
          outputText: data.translatedText || "",
          mode: "text-online",
        });
      } catch (err) {
        setTranslationProgress(0);
        setErrorMsg(err instanceof Error ? err.message : "Failed to translate text.");
      } finally {
        if (progressTimerRef.current) {
          window.clearInterval(progressTimerRef.current);
          progressTimerRef.current = null;
        }
        setIsTranslating(false);
      }
    },
    [onSaveHistory, sourceLang, sourceText, targetLang, triggerCompletionHighlight]
  );

  const startDictation = async () => {
    if (isDictating) {
      stopDictation();
      return;
    }
    setErrorMsg(null);
    pitchSamplesRef.current = [];

    // Online Live Transcription via Gemini 3.5 Transcribe Live + Speaker Pitch Profiling
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Microphone denied: ${err.message}` : "Microphone permission required."
      );
      return;
    }
    streamRef.current = stream;
    isDictatingRef.current = true;
    setIsDictating(true);

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const params = new URLSearchParams({ lang: sourceLang });
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live-transcribe?${params.toString()}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "transcript" && msg.text) {
          setSourceText((prev) => (prev ? `${prev} ${msg.text.trim()}` : msg.text.trim()));
        } else if (msg.type === "error") {
          setErrorMsg(msg.message || "Transcription error");
          stopDictation();
        }
      } catch {
        // ignore
      }
    };

    ws.onerror = () => {
      setErrorMsg("Live dictation connection lost.");
      stopDictation();
    };

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    inputCtxRef.current = inputCtx;
    if (inputCtx.state === "suspended") await inputCtx.resume();
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;
    source.connect(processor);
    processor.connect(inputCtx.destination);
    processor.onaudioprocess = (e) => {
      const channelData = e.inputBuffer.getChannelData(0);
      const pitch = estimatePitchHzFromBuffer(channelData, inputCtx.sampleRate);
      if (pitch) {
        pitchSamplesRef.current.push(pitch);
        if (pitchSamplesRef.current.length > 24) pitchSamplesRef.current.shift();
        const sorted = [...pitchSamplesRef.current].sort((a, b) => a - b);
        setCapturedPitchHz(sorted[Math.floor(sorted.length / 2)]);
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        const base64 = pcmFloat32ToBase64(channelData, inputCtx.sampleRate);
        wsRef.current.send(JSON.stringify({ audio: base64 }));
      }
    };
  };

  const handleSpeakOutput = async () => {
    if (!translatedText.trim()) return;
    if (audioElemRef.current) {
      audioElemRef.current.pause();
      audioElemRef.current = null;
    }

    setIsSpeaking(true);
    const cacheKey = `${translatedText}::${selectedVoice}::${capturedPitchHz ?? "none"}`;
    try {
      let base64 = cachedAudio?.key === cacheKey ? cachedAudio.base64 : "";
      if (!base64) {
        base64 = await fetchTtsWavBase64(translatedText, selectedVoice, {
          estimatedPitchHz: capturedPitchHz,
        });
        setCachedAudio({ key: cacheKey, base64 });
      }
      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audioElemRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play();
    } catch {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(translatedText);
        const langObj = getLanguageByCode(targetLang);
        utter.lang = langObj?.speechCode || targetLang;
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } else {
        setIsSpeaking(false);
      }
    }
  };

  const handleDownloadAudio = async () => {
    if (!translatedText.trim()) return;
    setErrorMsg(null);
    const cacheKey = `${translatedText}::${selectedVoice}::${capturedPitchHz ?? "none"}`;
    const filename = `lingualive-${targetLang}-${Date.now()}.wav`;

    if (cachedAudio?.key === cacheKey) {
      triggerBlobDownload(wavBase64ToBlob(cachedAudio.base64), filename);
      return;
    }

    setIsDownloadingAudio(true);
    try {
      const base64 = await fetchTtsWavBase64(translatedText, selectedVoice, {
        estimatedPitchHz: capturedPitchHz,
      });
      setCachedAudio({ key: cacheKey, base64 });
      triggerBlobDownload(wavBase64ToBlob(base64), filename);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to download audio.");
    } finally {
      setIsDownloadingAudio(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const targetLangObj = getLanguageByCode(targetLang);
  const sourceLangObj = sourceLang === "auto" ? null : getLanguageByCode(sourceLang);

  return (
    <div className="space-y-5">
      {/* Voice Mirror & Studio Control Strip (Matching Live Voice Standard) */}
      <MotionCard className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
          <div className="flex items-center gap-2.5">
            <TextDictation3DIcon size={28} />
            <span className="text-sm font-semibold text-slate-900">{t.navText}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <div className="flex flex-col xs:flex-row sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5">
                <VoiceMirror3DIcon size={20} />
                <label htmlFor="text-voice-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  {t.voiceOutput}
                </label>
              </div>
              <select
                id="text-voice-select"
                value={selectedVoice}
                onChange={(e) => onSelectVoice(e.target.value)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 sm:py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="mirror">{t.mirrorSpeaker}</option>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.display_name} {v.gender ? `(${v.gender})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {selectedVoice === "mirror" && (
              <span
                className={`text-xs flex items-center gap-1.5 ${
                  capturedPitchHz ? "text-emerald-700 font-medium" : "text-slate-500"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    capturedPitchHz ? "bg-emerald-500" : "bg-blue-500"
                  }`}
                />
                <span>
                  {capturedPitchHz
                    ? `${t.mirrorProfileCaptured} (${capturedPitchHz} Hz)`
                    : t.mirrorProfileReady}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Quick Sample Prompts */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0 w-full lg:w-auto">
          {getSamplePrompts(targetLang).map((sample, idx) => (
            <MotionListItem key={sample.label} index={idx} className="shrink-0">
              <MotionButton
                type="button"
                onClick={() => {
                  setSourceText(sample.text);
                  void handleTranslate(sample.text);
                }}
                className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 px-3 py-1.5 min-h-[40px] sm:min-h-[34px] rounded-xl transition-colors whitespace-nowrap"
              >
                {sample.label}
              </MotionButton>
            </MotionListItem>
          ))}
        </div>
      </MotionCard>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            role="alert"
            className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dual-Pane Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Source Text & Voice Input Card */}
        <MotionCard
          delay={0.04}
          className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[260px] sm:min-h-[295px] transition-colors duration-200 ${
            isDictating
              ? "border-blue-400 ring-2 ring-blue-500/15"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2 min-w-0">
              <span className="truncate font-semibold text-slate-700">
                {sourceLangObj ? `${sourceLangObj.name} (${sourceLangObj.nativeName})` : t.autoDetect}
              </span>
              {detectedLang && (sourceLang === "auto" || sourceBadge === "Camera OCR") && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700 font-medium truncate">Detected: {detectedLang}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono tabular-nums text-slate-400 sm:hidden">
                {sourceText.length}/5000
              </span>
              {sourceText && (
                <MotionButton
                  type="button"
                  onClick={() => {
                    setSourceText("");
                    setTranslatedText("");
                    setRomanization("");
                    setAlternatives([]);
                    setTranslationProgress(0);
                    setIsHighlighted(false);
                  }}
                  className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  title={t.clearBtn}
                  aria-label={t.clearBtn}
                >
                  <X className="w-4 h-4" />
                </MotionButton>
              )}
            </div>
          </div>

          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            dir={sourceLangObj?.rtl ? "rtl" : "ltr"}
            placeholder={t.textInputPlaceholder}
            rows={5}
            className="w-full py-4 text-base sm:text-lg text-slate-900 placeholder:text-slate-400 bg-transparent resize-none focus:outline-none leading-relaxed flex-1"
          />

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
            <div className="col-span-2 sm:col-auto grid grid-cols-2 sm:flex items-center gap-2">
              <MotionButton
                type="button"
                onClick={() => void startDictation()}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[46px] sm:min-h-[40px] ${
                  isDictating
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                }`}
              >
                {isDictating ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
                <span className="truncate">{isDictating ? t.stopDictateBtn : t.dictateBtn}</span>
              </MotionButton>

              {onOpenCameraScanner && (
                <MotionButton
                  type="button"
                  onClick={onOpenCameraScanner}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors whitespace-nowrap shrink-0 min-h-[46px] sm:min-h-[40px]"
                >
                  <CameraScan3DIcon size={18} />
                  <span className="truncate">{t.cameraScanBtn}</span>
                </MotionButton>
              )}

              <span className="hidden sm:inline text-xs font-mono tabular-nums text-slate-400">
                {sourceText.length}/5000
              </span>
            </div>

            <MotionButton
              type="button"
              disabled={!sourceText.trim() || isTranslating}
              onClick={() => void handleTranslate()}
              className="col-span-2 sm:col-span-auto w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 min-h-[46px] sm:min-h-[40px]"
            >
              {isTranslating ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{isTranslating ? t.translating : t.translateBtn}</span>
            </MotionButton>
          </div>
        </MotionCard>

        {/* Translated Output Card */}
        <MotionCard
          delay={0.08}
          className={`relative overflow-hidden bg-white rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[260px] sm:min-h-[295px] border transition-colors duration-300 ${
            isHighlighted
              ? "border-emerald-400 ring-2 ring-emerald-500/20"
              : "border-slate-200"
          }`}
        >
          {/* Animated completion highlight sweep */}
          <AnimatePresence>
            {isHighlighted && (
              <motion.div
                key={highlightPulseKey}
                aria-hidden="true"
                initial={{ opacity: 0.75, x: "-100%" }}
                animate={{ opacity: 0, x: "110%" }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-emerald-100/70 to-transparent"
              />
            )}
          </AnimatePresence>

          <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="text-xs font-medium text-slate-700 flex items-center gap-2 min-w-0">
              <span className="font-semibold truncate">
                {targetLangObj ? `${targetLangObj.name} (${targetLangObj.nativeName})` : targetLang}
              </span>
              {sourceBadge && (
                <>
                  <span aria-hidden="true" className="text-slate-300 shrink-0">·</span>
                  <span className="text-blue-700 font-medium truncate">{sourceBadge}</span>
                </>
              )}
            </div>

            {(isTranslating || translationProgress > 0) && (
              <CircularProgressRing
                progress={translationProgress}
                size={36}
                strokeWidth={3}
                label={translationProgress >= 100 ? t.translationComplete : t.translatingProgress}
              />
            )}
          </div>

          <div className="relative py-4 flex-1 flex flex-col justify-between gap-4">
            {isTranslating ? (
              <div className="flex items-center gap-4 py-3">
                <CircularProgressRing progress={translationProgress} size={52} strokeWidth={4} />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 bg-slate-100 rounded w-3/4 animate-pulse" />
                  <div className="h-4 bg-slate-100 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            ) : translatedText ? (
              <motion.div
                key={`${translatedText}-${highlightPulseKey}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={`space-y-3 rounded-xl transition-colors duration-500 ${
                  isHighlighted ? "bg-emerald-50/75 p-3 -m-1" : ""
                }`}
              >
                <p
                  dir={targetLangObj?.rtl ? "rtl" : "ltr"}
                  className="text-lg sm:text-xl font-semibold text-slate-950 leading-relaxed whitespace-pre-wrap"
                >
                  {translatedText}
                </p>
                {romanization && (
                  <p className="text-sm text-slate-500 font-mono">{romanization}</p>
                )}
                {alternatives.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Alternative phrasing</div>
                    {alternatives.map((alt, i) => (
                      <p key={i} className="text-sm text-slate-700">
                        {alt}
                      </p>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <p className="text-sm sm:text-base text-slate-400">
                Translation will appear here.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            {translatedText && (
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 w-full">
                <MotionButton
                  type="button"
                  onClick={() => void handleSpeakOutput()}
                  disabled={isSpeaking}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Speaker3DIcon size={16} />
                  <span className="truncate">{t.listenBtn}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => void handleDownloadAudio()}
                  disabled={isDownloadingAudio}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {isDownloadingAudio ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <DownloadAudio3DIcon size={16} />
                  )}
                  <span className="truncate">{isDownloadingAudio ? t.downloadingAudio : t.downloadAudio}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => void handleCopy()}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                    copied
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "text-slate-700 bg-slate-100 hover:bg-slate-200"
                  }`}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{copied ? t.copied : t.copyBtn}</span>
                </MotionButton>
              </div>
            )}
          </div>
        </MotionCard>
      </div>
    </div>
  );
};
