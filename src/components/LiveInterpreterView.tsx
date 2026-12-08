import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Mic,
  MicOff,
  Radio,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { getLanguageByCode } from "../data/languages";
import { UILang, UI_STRINGS } from "../data/uiStrings";
import {
  PcmAudioPlayer,
  fetchTtsWavBase64,
  pcmBase64ChunksToWavBlob,
  pcmFloat32ToBase64,
  triggerBlobDownload,
  wavBase64ToBlob,
} from "../utils/audioPcm";
import {
  DownloadAudio3DIcon,
  LiveVoice3DIcon,
  Speaker3DIcon,
  VoiceMirror3DIcon,
} from "./Icons3D";
import { MotionButton, MotionCard, MotionListItem } from "./MotionPrimitives";
import { CircularProgressRing } from "./CircularProgressRing";

export interface LiveTurnItem {
  id: string;
  timestamp: number;
  sourceCode: string;
  targetCode: string;
  inputText: string;
  outputText: string;
  mode: "live-ai";
  audioChunks?: string[];
}

interface VoiceOption {
  id: string;
  display_name: string;
  gender?: string;
}

interface LiveInterpreterViewProps {
  sourceLang: string;
  targetLang: string;
  uiLang: UILang;
  voices: VoiceOption[];
  selectedVoice: string;
  onSelectVoice: (voice: string) => void;
  onAddHistoryTurn: (turn: LiveTurnItem) => void;
}

export const LiveInterpreterView: React.FC<LiveInterpreterViewProps> = ({
  sourceLang,
  targetLang,
  uiLang,
  voices,
  selectedVoice,
  onSelectVoice,
  onAddHistoryTurn,
}) => {
  const t = UI_STRINGS[uiLang];
  const [status, setStatus] = useState<"idle" | "connecting" | "live">("idle");
  const [echoTarget, setEchoTarget] = useState(false);
  const [liveInput, setLiveInput] = useState("");
  const [liveOutput, setLiveOutput] = useState("");
  const [isSpeakingOutput, setIsSpeakingOutput] = useState(false);
  const [turns, setTurns] = useState<LiveTurnItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [downloadingTurnId, setDownloadingTurnId] = useState<string | null>(null);
  const [sessionAudioCount, setSessionAudioCount] = useState(0);
  const [liveProgress, setLiveProgress] = useState(0);
  const [latestTurnId, setLatestTurnId] = useState<string | null>(null);
  const [paneHighlightKey, setPaneHighlightKey] = useState(0);
  const [isPaneHighlighted, setIsPaneHighlighted] = useState(false);
  const paneHighlightTimerRef = useRef<number | null>(null);

  // Refs for WebSocket & WebAudio callbacks (prevents stale closures)
  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<PcmAudioPlayer | null>(null);
  const statusRef = useRef<"idle" | "connecting" | "live">("idle");
  const liveInputRef = useRef("");
  const liveOutputRef = useRef("");
  const turnAudioChunksRef = useRef<string[]>([]);
  const sessionAudioChunksRef = useRef<string[]>([]);
  const targetLangRef = useRef(targetLang);
  const sourceLangRef = useRef(sourceLang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelHistoryRef = useRef<number[]>(new Array(36).fill(0));

  useEffect(() => {
    targetLangRef.current = targetLang;
    sourceLangRef.current = sourceLang;
  }, [targetLang, sourceLang]);

  const drawWaveform = useCallback((level: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const hist = levelHistoryRef.current;
    hist.push(level);
    if (hist.length > 36) hist.shift();

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barWidth = Math.max(3, Math.floor((w - 35 * 3) / 36));
    const gap = 3;
    const totalWidth = hist.length * barWidth + (hist.length - 1) * gap;
    const startX = Math.max(0, (w - totalWidth) / 2);

    hist.forEach((val, idx) => {
      const normalized = Math.min(1, Math.max(0.06, val * 4.2));
      const barH = Math.max(4, normalized * (h - 8));
      const x = startX + idx * (barWidth + gap);
      const y = (h - barH) / 2;
      ctx.fillStyle = statusRef.current === "live" ? "#2563EB" : "#CBD5E1";
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barH, 2);
      ctx.fill();
    });
  }, []);

  useEffect(() => {
    drawWaveform(0);
  }, [drawWaveform]);

  const triggerPaneHighlight = useCallback(() => {
    if (paneHighlightTimerRef.current) window.clearTimeout(paneHighlightTimerRef.current);
    setPaneHighlightKey((k) => k + 1);
    setIsPaneHighlighted(true);
    paneHighlightTimerRef.current = window.setTimeout(() => {
      setIsPaneHighlighted(false);
    }, 1800);
  }, []);

  const commitTurn = useCallback(
    (inText: string, outText: string, mode: "live-ai", chunks: string[] = []) => {
      const cleanIn = inText.trim();
      const cleanOut = outText.trim();
      if (!cleanIn && !cleanOut) return;

      const item: LiveTurnItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        sourceCode: sourceLangRef.current,
        targetCode: targetLangRef.current,
        inputText: cleanIn,
        outputText: cleanOut,
        mode,
        audioChunks: chunks.length > 0 ? [...chunks] : undefined,
      };
      setTurns((prev) => [item, ...prev]);
      setLatestTurnId(item.id);
      setLiveProgress(100);
      triggerPaneHighlight();
      onAddHistoryTurn({
        ...item,
        audioChunks: undefined, // Keep localStorage history lightweight
      });
    },
    [onAddHistoryTurn, triggerPaneHighlight]
  );

  const stopSession = useCallback(() => {
    statusRef.current = "idle";
    setStatus("idle");
    setMicLevel(0);
    setIsSpeakingOutput(false);

    // Commit any unfinalized transcript
    if (liveInputRef.current.trim() || liveOutputRef.current.trim()) {
      commitTurn(
        liveInputRef.current,
        liveOutputRef.current,
        "live-ai",
        turnAudioChunksRef.current
      );
      liveInputRef.current = "";
      liveOutputRef.current = "";
      turnAudioChunksRef.current = [];
      setLiveInput("");
      setLiveOutput("");
    }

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
      streamRef.current.getTracks().forEach((track) => track.stop());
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

    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }

    levelHistoryRef.current = new Array(36).fill(0);
    drawWaveform(0);
  }, [commitTurn, drawWaveform]);

  useEffect(() => {
    return () => {
      stopSession();
      if (paneHighlightTimerRef.current) window.clearTimeout(paneHighlightTimerRef.current);
    };
  }, [stopSession]);

  // Stop live session if target language switches while running
  useEffect(() => {
    if (statusRef.current !== "idle") {
      stopSession();
    }
  }, [targetLang, stopSession]);

  const speakWithOS = useCallback((text: string, langCode: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langObj = getLanguageByCode(langCode);
    utter.lang = langObj?.speechCode || langCode;
    utter.rate = 0.98;
    utter.onstart = () => setIsSpeakingOutput(true);
    utter.onend = () => setIsSpeakingOutput(false);
    utter.onerror = () => setIsSpeakingOutput(false);
    window.speechSynthesis.speak(utter);
  }, []);

  const startOnlineLive = useCallback(async () => {
    setErrorMsg(null);
    statusRef.current = "connecting";
    setStatus("connecting");
    setLiveProgress(15);
    liveInputRef.current = "";
    liveOutputRef.current = "";
    setLiveInput("");
    setLiveOutput("");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Microphone permission required: ${err.message}`
          : "Microphone access was denied."
      );
      statusRef.current = "idle";
      setStatus("idle");
      setLiveProgress(0);
      return;
    }

    streamRef.current = stream;
    playerRef.current = new PcmAudioPlayer();

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const params = new URLSearchParams({
      target: targetLang,
      echo: String(echoTarget),
      voice: selectedVoice,
    });
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live-translate?${params.toString()}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "ready") {
          statusRef.current = "live";
          setStatus("live");
          setLiveProgress(24);
        } else if (msg.type === "inputTranscript" && msg.text) {
          liveInputRef.current = (liveInputRef.current + " " + msg.text).trim();
          setLiveInput(liveInputRef.current);
          setLiveProgress((prev) => (prev >= 100 || prev < 52 ? 52 : Math.min(68, prev + 4)));
        } else if (msg.type === "outputTranscript" && msg.text) {
          liveOutputRef.current = (liveOutputRef.current + " " + msg.text).trim();
          setLiveOutput(liveOutputRef.current);
          setLiveProgress((prev) => (prev >= 100 || prev < 80 ? 80 : Math.min(94, prev + 3)));
        } else if (msg.type === "audio" && msg.data) {
          turnAudioChunksRef.current.push(msg.data);
          sessionAudioChunksRef.current.push(msg.data);
          setSessionAudioCount(sessionAudioChunksRef.current.length);
          setLiveProgress((prev) => (prev >= 100 || prev < 88 ? 88 : Math.min(96, prev + 2)));
          playerRef.current?.enqueueBase64Pcm(msg.data, (playing) => {
            setIsSpeakingOutput(playing);
          });
        } else if (msg.type === "interrupted") {
          playerRef.current?.interrupt();
          setIsSpeakingOutput(false);
        } else if (msg.type === "turnComplete") {
          if (liveInputRef.current.trim() || liveOutputRef.current.trim()) {
            commitTurn(
              liveInputRef.current,
              liveOutputRef.current,
              "live-ai",
              turnAudioChunksRef.current
            );
            liveInputRef.current = "";
            liveOutputRef.current = "";
            turnAudioChunksRef.current = [];
            setLiveInput("");
            setLiveOutput("");
          }
        } else if (msg.type === "error") {
          setErrorMsg(msg.message || "Live translation error occurred.");
          stopSession();
        } else if (msg.type === "closed") {
          if (statusRef.current !== "idle") {
            stopSession();
          }
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onerror = () => {
      setErrorMsg("WebSocket connection error. Verify your connection and API key.");
      stopSession();
    };

    ws.onclose = () => {
      if (statusRef.current !== "idle") {
        stopSession();
      }
    };

    // 16kHz AudioContext mic capture
    const inputCtx = new AudioContext({ sampleRate: 16000 });
    inputCtxRef.current = inputCtx;
    if (inputCtx.state === "suspended") {
      await inputCtx.resume();
    }

    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    source.connect(processor);
    processor.connect(inputCtx.destination);

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      let sumSq = 0;
      for (let i = 0; i < inputData.length; i++) {
        sumSq += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sumSq / inputData.length);
      setMicLevel(rms);
      drawWaveform(rms);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        const base64 = pcmFloat32ToBase64(inputData, inputCtx.sampleRate);
        wsRef.current.send(JSON.stringify({ audio: base64 }));
      }
    };
  }, [commitTurn, drawWaveform, echoTarget, selectedVoice, stopSession, targetLang]);

  const handleToggleLive = () => {
    if (status !== "idle") {
      stopSession();
      return;
    }
    void startOnlineLive();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleDownloadTurnAudio = async (turn: LiveTurnItem) => {
    setErrorMsg(null);
    const filename = `lingualive-turn-${turn.targetCode}-${turn.timestamp}.wav`;
    if (turn.audioChunks && turn.audioChunks.length > 0) {
      const blob = pcmBase64ChunksToWavBlob(turn.audioChunks, 24000);
      triggerBlobDownload(blob, filename);
      return;
    }
    if (!turn.outputText.trim()) return;
    setDownloadingTurnId(turn.id);
    try {
      const base64 = await fetchTtsWavBase64(turn.outputText, selectedVoice);
      triggerBlobDownload(wavBase64ToBlob(base64), filename);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to download audio.");
    } finally {
      setDownloadingTurnId(null);
    }
  };

  const handleDownloadSessionAudio = () => {
    if (sessionAudioChunksRef.current.length === 0) return;
    const blob = pcmBase64ChunksToWavBlob(sessionAudioChunksRef.current, 24000);
    triggerBlobDownload(blob, `lingualive-session-${targetLang}-${Date.now()}.wav`);
  };

  const targetLangObj = getLanguageByCode(targetLang);
  const sourceLangObj = sourceLang === "auto" ? null : getLanguageByCode(sourceLang);

  return (
    <div className="space-y-5">
      {/* Mode / Settings Strip */}
      <MotionCard className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
          <div className="flex items-center gap-2.5">
            <LiveVoice3DIcon size={28} />
            <span className="text-sm font-semibold text-slate-900">{t.navLive}</span>
          </div>

          <div className="flex flex-col xs:flex-row sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <VoiceMirror3DIcon size={20} />
              <label htmlFor="voice-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
                {t.voiceOutput}
              </label>
            </div>
            <select
              id="voice-select"
              value={selectedVoice}
              disabled={status !== "idle"}
              onChange={(e) => onSelectVoice(e.target.value)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 sm:py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
            >
              <option value="mirror">{t.mirrorSpeaker}</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.display_name} {v.gender ? `(${v.gender})` : ""}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 sm:bg-transparent border border-slate-200/80 sm:border-0">
            <input
              type="checkbox"
              checked={echoTarget}
              disabled={status !== "idle"}
              onChange={(e) => setEchoTarget(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span>{t.echoTarget}</span>
          </label>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <MotionButton
            type="button"
            onClick={handleToggleLive}
            disabled={status === "connecting"}
            className={`w-full lg:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[48px] sm:min-h-[44px] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              status === "live"
                ? "bg-red-600 hover:bg-red-700 text-white focus-visible:ring-red-600"
                : status === "connecting"
                ? "bg-slate-200 text-slate-600 cursor-wait"
                : "bg-blue-600 hover:bg-blue-700 text-white focus-visible:ring-blue-600"
            }`}
          >
            {status === "live" ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>{t.stopLive}</span>
              </>
            ) : status === "connecting" ? (
              <>
                <Radio className="w-4 h-4 animate-spin" />
                <span>{t.connecting}</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>{t.startLive}</span>
              </>
            )}
          </MotionButton>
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

      {/* Dual-Pane Live Translation Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Input Stream Pane */}
        <MotionCard
          delay={0.04}
          className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[220px] sm:min-h-[250px] transition-colors duration-200 ${
            status === "live"
              ? "border-blue-400 ring-2 ring-blue-500/15"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 min-w-0">
              {status === "live" ? (
                <Mic className="w-4 h-4 text-red-600 animate-pulse shrink-0" />
              ) : (
                <MicOff className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <span className="truncate">{t.liveInputTranscript}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 font-semibold truncate">
                {sourceLangObj ? sourceLangObj.name : t.autoDetect}
              </span>
            </div>

            <span
              className={`text-xs font-mono tabular-nums shrink-0 ${
                status === "live" ? "text-blue-700 font-semibold" : "text-slate-400"
              }`}
            >
              {status === "live" ? `${Math.round(Math.min(100, micLevel * 400))}%` : "Standby"}
            </span>
          </div>

          <div className="py-5 flex-1 flex flex-col justify-center">
            {liveInput ? (
              <p
                dir={sourceLangObj?.rtl ? "rtl" : "ltr"}
                className="text-lg sm:text-2xl font-medium text-slate-900 leading-relaxed"
              >
                {liveInput}
              </p>
            ) : (
              <p className="text-sm sm:text-base text-slate-400">
                {status === "live" ? t.listeningSpeakNow : t.noTurnsHint}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <canvas
              ref={canvasRef}
              width={260}
              height={32}
              className="w-full max-w-[260px] h-8"
              aria-label="Microphone audio level waveform"
            />
            {liveInput && (
              <MotionButton
                type="button"
                onClick={() => handleCopy("live-in", liveInput)}
                className={`inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-1.5 min-h-[40px] sm:min-h-[34px] rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  copiedId === "live-in"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200"
                }`}
              >
                {copiedId === "live-in" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === "live-in" ? t.copied : t.copyBtn}</span>
              </MotionButton>
            )}
          </div>
        </MotionCard>

        {/* Output Translation Pane */}
        <MotionCard
          delay={0.08}
          className={`relative overflow-hidden bg-white rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[220px] sm:min-h-[250px] border transition-colors duration-300 ${
            isPaneHighlighted
              ? "border-emerald-400 ring-2 ring-emerald-500/20"
              : "border-slate-200"
          }`}
        >
          <AnimatePresence>
            {isPaneHighlighted && (
              <motion.div
                key={paneHighlightKey}
                aria-hidden="true"
                initial={{ opacity: 0.75, x: "-100%" }}
                animate={{ opacity: 0, x: "110%" }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-emerald-100/70 to-transparent"
              />
            )}
          </AnimatePresence>

          <div className="relative flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 min-w-0">
              <Volume2
                className={`w-4 h-4 shrink-0 ${
                  isSpeakingOutput ? "text-blue-600" : "text-slate-400"
                }`}
              />
              <span className="truncate">{t.liveOutputTranscript}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-900 font-semibold truncate">
                {targetLangObj ? `${targetLangObj.name} (${targetLangObj.nativeName})` : targetLang}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(status !== "idle" || liveProgress > 0) && (
                <CircularProgressRing progress={liveProgress} size={34} strokeWidth={3} />
              )}
              <span
                className={`text-xs font-mono tabular-nums ${
                  isSpeakingOutput ? "text-blue-700 font-medium" : "text-slate-500"
                }`}
              >
                {isSpeakingOutput ? "24kHz" : "Live Audio"}
              </span>
            </div>
          </div>

          <div className="relative py-5 flex-1 flex flex-col justify-center">
            {liveOutput ? (
              <p
                dir={targetLangObj?.rtl ? "rtl" : "ltr"}
                className={`text-lg sm:text-2xl font-semibold text-blue-950 leading-relaxed rounded-xl transition-colors duration-500 ${
                  isPaneHighlighted ? "bg-emerald-50/75 p-2.5 -m-1" : ""
                }`}
              >
                {liveOutput}
              </p>
            ) : (
              <p className="text-sm sm:text-base text-slate-400">
                {targetLangObj ? `${targetLangObj.nativeName} · Ready` : "Ready"}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            {liveOutput && (
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 w-full">
                <MotionButton
                  type="button"
                  onClick={() => speakWithOS(liveOutput, targetLang)}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl transition-colors whitespace-nowrap"
                >
                  <Speaker3DIcon size={16} />
                  <span className="truncate">{t.listenBtn}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => {
                    if (turnAudioChunksRef.current.length > 0) {
                      const blob = pcmBase64ChunksToWavBlob(turnAudioChunksRef.current, 24000);
                      triggerBlobDownload(blob, `lingualive-live-${targetLang}-${Date.now()}.wav`);
                    } else {
                      void handleDownloadTurnAudio({
                        id: "live-current",
                        timestamp: Date.now(),
                        sourceCode: sourceLang,
                        targetCode: targetLang,
                        inputText: liveInput,
                        outputText: liveOutput,
                        mode: "live-ai",
                      });
                    }
                  }}
                  disabled={downloadingTurnId === "live-current"}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {downloadingTurnId === "live-current" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <DownloadAudio3DIcon size={16} />
                  )}
                  <span className="truncate">{t.downloadAudio}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => handleCopy("live-out", liveOutput)}
                  className={`inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl transition-colors whitespace-nowrap ${
                    copiedId === "live-out"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "text-slate-700 bg-slate-100 hover:bg-slate-200"
                  }`}
                >
                  {copiedId === "live-out" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{copiedId === "live-out" ? t.copied : t.copyBtn}</span>
                </MotionButton>
              </div>
            )}
          </div>
        </MotionCard>
      </div>

      {/* Session Conversation Transcript */}
      <MotionCard delay={0.12} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">{t.conversationTurns}</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              ({turns.length})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sessionAudioCount > 0 && (
              <MotionButton
                type="button"
                onClick={handleDownloadSessionAudio}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 min-h-[40px] sm:min-h-[34px] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <DownloadAudio3DIcon size={16} />
                <span>{t.downloadSessionAudio}</span>
              </MotionButton>
            )}
            {turns.length > 0 && (
              <MotionButton
                type="button"
                onClick={() => {
                  setTurns([]);
                  sessionAudioChunksRef.current = [];
                  setSessionAudioCount(0);
                }}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-600 px-3 py-1.5 min-h-[40px] sm:min-h-[34px] rounded-xl hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.clearBtn}</span>
              </MotionButton>
            )}
          </div>
        </div>

        {turns.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">{t.noTurnsYet}</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">{t.noTurnsHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            <AnimatePresence initial={false}>
              {turns.map((turn, idx) => {
                const outLang = getLanguageByCode(turn.targetCode);
                const isLatest = latestTurnId === turn.id;
                const timeStr = new Date(turn.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                });
                return (
                  <MotionListItem
                    key={turn.id}
                    index={idx}
                    className={`relative overflow-hidden px-4 sm:px-5 py-4 transition-colors ${
                      isLatest
                        ? "bg-emerald-50/45 hover:bg-emerald-50/70"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    {isLatest && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ opacity: 0.75, x: "-100%" }}
                        animate={{ opacity: 0, x: "110%" }}
                        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-emerald-100/80 to-transparent"
                      />
                    )}
                    <div className="relative flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">{timeStr}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-700 font-medium">
                          Live Speech AI
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700">{outLang?.name || turn.targetCode}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CircularProgressRing
                          progress={100}
                          size={30}
                          strokeWidth={2.75}
                          animateFromZeroOnMount={isLatest}
                        />
                        <MotionButton
                          type="button"
                          onClick={() => speakWithOS(turn.outputText, turn.targetCode)}
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition-colors"
                          title={t.listenBtn}
                          aria-label={t.listenBtn}
                        >
                          <Speaker3DIcon size={16} />
                        </MotionButton>
                        <MotionButton
                          type="button"
                          onClick={() => void handleDownloadTurnAudio(turn)}
                          disabled={downloadingTurnId === turn.id}
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition-colors disabled:opacity-50"
                          title={t.downloadAudio}
                          aria-label={t.downloadAudio}
                        >
                          {downloadingTurnId === turn.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <DownloadAudio3DIcon size={16} />
                          )}
                        </MotionButton>
                        <MotionButton
                          type="button"
                          onClick={() => handleCopy(turn.id, `${turn.inputText}\n${turn.outputText}`)}
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                          title={t.copyBtn}
                          aria-label={t.copyBtn}
                        >
                          {copiedId === turn.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </MotionButton>
                      </div>
                    </div>
                    <div className="relative grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                      <p className="text-sm text-slate-700 leading-relaxed">{turn.inputText || "—"}</p>
                      <div
                        className={`rounded-xl px-3 py-2 transition-colors duration-500 ${
                          isLatest ? "bg-emerald-50/85 ring-1 ring-emerald-200/80" : ""
                        }`}
                      >
                        <p
                          dir={outLang?.rtl ? "rtl" : "ltr"}
                          className="text-sm font-semibold text-slate-900 leading-relaxed"
                        >
                          {turn.outputText || "—"}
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
    </div>
  );
};
