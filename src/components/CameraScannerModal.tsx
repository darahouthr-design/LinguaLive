import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { getLanguageByCode } from "../data/languages";
import { UILang, UI_STRINGS } from "../data/uiStrings";
import { fetchTtsWavBase64, triggerBlobDownload, wavBase64ToBlob } from "../utils/audioPcm";
import { CircularProgressRing } from "./CircularProgressRing";
import { CameraScan3DIcon, DownloadAudio3DIcon, Speaker3DIcon } from "./Icons3D";
import { MotionButton } from "./MotionPrimitives";

export interface CameraScanResult {
  extractedText: string;
  translatedText: string;
  detectedSourceCode: string;
  detectedSourceName: string;
  detectedSourceNativeName: string;
  detectedScript: string;
  confidence: string;
  romanization: string;
  alternatives: string[];
}

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceLang: string;
  targetLang: string;
  uiLang: UILang;
  selectedVoice: string;
  onApplyScanResult: (result: CameraScanResult) => void;
}

function resizeDataUrlToJpeg(dataUrl: string, maxDim = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.92));
    };
    img.onerror = () => reject(new Error("Unable to decode selected image."));
    img.src = dataUrl;
  });
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  sourceLang,
  targetLang,
  uiLang,
  selectedVoice,
  onApplyScanResult,
}) => {
  const t = UI_STRINGS[uiLang];
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanResult, setScanResult] = useState<CameraScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [copiedOut, setCopiedOut] = useState(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressTimerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera stream is not supported in this browser. You can still upload a photo below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in browser settings or upload a photo."
          : "Unable to open camera. You can still upload or select an image file.";
      setCameraError(msg);
      setCameraReady(false);
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (isOpen && !capturedPreviewUrl) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, capturedPreviewUrl, startCamera, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setCapturedPreviewUrl(null);
      setScanResult(null);
      setScanError(null);
      setCameraError(null);
      setScanProgress(0);
      setIsScanning(false);
    }
  }, [isOpen]);

  const runOcrAndTranslate = useCallback(
    async (imageDataUrl: string) => {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setScanError(null);
      setScanResult(null);
      setIsScanning(true);
      setScanProgress(0);

      const startAt = Date.now();
      progressTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startAt;
        const pct = Math.min(90, Math.round(90 * (1 - Math.exp(-elapsed / 800))));
        setScanProgress((prev) => Math.max(prev, pct));
      }, 60);

      try {
        const srcObj = sourceLang === "auto" ? null : getLanguageByCode(sourceLang);
        const tgtObj = getLanguageByCode(targetLang);

        const resp = await fetch("/api/ocr-translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: imageDataUrl,
            mimeType: "image/jpeg",
            sourceLang,
            sourceLangName: srcObj?.name,
            targetLang,
            targetLangName: tgtObj?.name || targetLang,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || "Failed to scan text from image.");
        }

        if (progressTimerRef.current) {
          window.clearInterval(progressTimerRef.current);
          progressTimerRef.current = null;
        }

        if (!data.hasText || !String(data.extractedText || "").trim()) {
          setScanProgress(0);
          setScanError(t.cameraNoTextFound);
          return;
        }

        setScanProgress(100);
        const result: CameraScanResult = {
          extractedText: String(data.extractedText || "").trim(),
          translatedText: String(data.translatedText || "").trim(),
          detectedSourceCode: String(data.detectedSourceCode || "auto"),
          detectedSourceName: String(data.detectedSourceName || "Unknown"),
          detectedSourceNativeName: String(data.detectedSourceNativeName || ""),
          detectedScript: String(data.detectedScript || ""),
          confidence: String(data.confidence || "High"),
          romanization: String(data.romanization || ""),
          alternatives: Array.isArray(data.alternatives) ? data.alternatives : [],
        };
        setScanResult(result);
      } catch (err) {
        setScanProgress(0);
        setScanError(err instanceof Error ? err.message : "Camera text scan failed.");
      } finally {
        if (progressTimerRef.current) {
          window.clearInterval(progressTimerRef.current);
          progressTimerRef.current = null;
        }
        setIsScanning(false);
      }
    },
    [sourceLang, targetLang, t.cameraNoTextFound]
  );

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxDim = 1600;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCapturedPreviewUrl(dataUrl);
    stopCamera();
    void runOcrAndTranslate(dataUrl);
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const rawUrl = String(reader.result || "");
        const optimized = await resizeDataUrlToJpeg(rawUrl, 1600);
        setCapturedPreviewUrl(optimized);
        stopCamera();
        void runOcrAndTranslate(optimized);
      } catch (err) {
        setScanError(err instanceof Error ? err.message : "Could not process image.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    setCapturedPreviewUrl(null);
    setScanResult(null);
    setScanError(null);
    setScanProgress(0);
  };

  const handleSpeak = (text: string, code: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langObj = getLanguageByCode(code);
    utter.lang = langObj?.speechCode || code;
    window.speechSynthesis.speak(utter);
  };

  const handleDownloadAudio = async () => {
    if (!scanResult?.translatedText) return;
    setIsDownloadingAudio(true);
    try {
      const base64 = await fetchTtsWavBase64(scanResult.translatedText, selectedVoice);
      triggerBlobDownload(wavBase64ToBlob(base64), `lingualive-scan-${targetLang}-${Date.now()}.wav`);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to download audio.");
    } finally {
      setIsDownloadingAudio(false);
    }
  };

  const targetLangObj = getLanguageByCode(targetLang);
  const detectedLangObj = scanResult ? getLanguageByCode(scanResult.detectedSourceCode) : undefined;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
              <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
            </div>

            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <CameraScan3DIcon size={28} />
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                    {t.cameraScanTitle}
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    {targetLangObj ? `${t.targetLanguage}: ${targetLangObj.name} (${targetLangObj.nativeName})` : targetLang}
                  </p>
                </div>
              </div>

              <MotionButton
                type="button"
                onClick={onClose}
                aria-label="Close camera scanner"
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </MotionButton>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <>
                  {/* Camera Live Viewport OR Captured Image Preview */}
                  <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-video flex items-center justify-center border border-slate-800">
                    {!capturedPreviewUrl ? (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          autoPlay
                          className={`w-full h-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
                        />

                        {/* Viewfinder corner brackets */}
                        {cameraReady && (
                          <div className="pointer-events-none absolute inset-6 sm:inset-8">
                            <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-blue-400 rounded-tl-lg" />
                            <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-blue-400 rounded-tr-lg" />
                            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-blue-400 rounded-bl-lg" />
                            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-blue-400 rounded-br-lg" />
                          </div>
                        )}

                        {cameraError && (
                          <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center text-center p-6 gap-3">
                            <Camera className="w-9 h-9 text-slate-400" />
                            <p className="text-sm text-slate-200 max-w-sm leading-relaxed">
                              {cameraError}
                            </p>
                            <MotionButton
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl"
                            >
                              <ImagePlus className="w-4 h-4" />
                              <span>{t.cameraUploadBtn}</span>
                            </MotionButton>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <img
                          src={capturedPreviewUrl}
                          alt="Captured document preview"
                          className="w-full h-full object-contain bg-slate-950"
                        />
                        {isScanning && (
                          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-4">
                            <motion.div
                              aria-hidden="true"
                              animate={{ y: ["-40%", "40%", "-40%"] }}
                              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                              className="w-3/4 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_12px_#60a5fa]"
                            />
                            <CircularProgressRing progress={scanProgress} size={58} strokeWidth={4} />
                            <span className="text-xs font-medium text-white tracking-wide">
                              {t.cameraScanning}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Camera / Upload Controls */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleFilePicked(e)}
                    className="hidden"
                  />

                  {!capturedPreviewUrl ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <MotionButton
                        type="button"
                        onClick={() => setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))}
                        className="sm:col-span-3 inline-flex items-center justify-center gap-2 min-h-[46px] px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      >
                        <RefreshCw className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t.cameraSwitchBtn}</span>
                      </MotionButton>

                      <MotionButton
                        type="button"
                        disabled={!cameraReady}
                        onClick={handleCaptureFrame}
                        className="sm:col-span-6 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <Camera className="w-4 h-4 shrink-0" />
                        <span>{t.cameraCaptureBtn}</span>
                      </MotionButton>

                      <MotionButton
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="sm:col-span-3 inline-flex items-center justify-center gap-2 min-h-[46px] px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors"
                      >
                        <ImagePlus className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t.cameraUploadBtn}</span>
                      </MotionButton>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <MotionButton
                        type="button"
                        onClick={handleRetake}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>{t.cameraRetakeBtn}</span>
                      </MotionButton>

                      <MotionButton
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors"
                      >
                        <ImagePlus className="w-4 h-4" />
                        <span>{t.cameraUploadBtn}</span>
                      </MotionButton>
                    </div>
                  )}

                  {/* Error Alert */}
                  <AnimatePresence>
                    {scanError && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        role="alert"
                        className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 flex items-start gap-3 text-sm text-red-800"
                      >
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{scanError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Accurate Language Detection & OCR Translation Result */}
                  <AnimatePresence>
                    {scanResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="border border-emerald-300 bg-emerald-50/40 rounded-2xl p-4 space-y-3.5"
                      >
                        {/* Detected Language Verification Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-200/70">
                          <div className="space-y-0.5 min-w-0">
                            <div className="text-[11px] font-medium text-emerald-800">
                              {t.cameraDetectedLang}
                            </div>
                            <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                              <span>{scanResult.detectedSourceName}</span>
                              {scanResult.detectedSourceNativeName && (
                                <span className="text-blue-700 font-semibold">
                                  ({scanResult.detectedSourceNativeName})
                                </span>
                              )}
                              <span className="text-xs font-mono uppercase text-slate-500">
                                · {scanResult.detectedSourceCode}
                              </span>
                              {scanResult.detectedScript && (
                                <span className="text-xs font-normal text-slate-500">
                                  · {scanResult.detectedScript}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                                scanResult.confidence === "High"
                                  ? "bg-emerald-100/80 text-emerald-800 border-emerald-300"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}
                            >
                              {scanResult.confidence}
                            </span>
                            <CircularProgressRing progress={100} size={32} strokeWidth={3} animateFromZeroOnMount />
                          </div>
                        </div>

                        {/* Extracted Original Text */}
                        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
                          <div className="text-[11px] font-medium text-slate-500">
                            {t.cameraExtractedText}
                          </div>
                          <p
                            dir={detectedLangObj?.rtl ? "rtl" : "ltr"}
                            className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap"
                          >
                            {scanResult.extractedText}
                          </p>
                        </div>

                        {/* Translated Result */}
                        <div className="bg-white border border-emerald-200 rounded-xl p-3 space-y-1.5">
                          <div className="text-[11px] font-medium text-emerald-700">
                            {targetLangObj ? `${targetLangObj.name} (${targetLangObj.nativeName})` : targetLang}
                          </div>
                          <p
                            dir={targetLangObj?.rtl ? "rtl" : "ltr"}
                            className="text-base sm:text-lg font-semibold text-slate-950 leading-relaxed whitespace-pre-wrap"
                          >
                            {scanResult.translatedText}
                          </p>
                          {scanResult.romanization && (
                            <p className="text-xs font-mono text-slate-500">{scanResult.romanization}</p>
                          )}
                        </div>

                        {/* Result Action Buttons */}
                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 pt-1">
                          <div className="grid grid-cols-3 sm:flex items-center gap-2">
                            <MotionButton
                              type="button"
                              onClick={() => handleSpeak(scanResult.translatedText, targetLang)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[42px] sm:min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
                            >
                              <Speaker3DIcon size={16} />
                              <span className="truncate">{t.listenBtn}</span>
                            </MotionButton>
                            <MotionButton
                              type="button"
                              disabled={isDownloadingAudio}
                              onClick={() => void handleDownloadAudio()}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[42px] sm:min-h-[36px] text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl disabled:opacity-50"
                            >
                              {isDownloadingAudio ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <DownloadAudio3DIcon size={16} />
                              )}
                              <span className="truncate">{t.downloadAudio}</span>
                            </MotionButton>
                            <MotionButton
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(scanResult.translatedText);
                                setCopiedOut(true);
                                setTimeout(() => setCopiedOut(false), 1500);
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[42px] sm:min-h-[36px] text-xs font-medium rounded-xl border ${
                                copiedOut
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              {copiedOut ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span className="truncate">{copiedOut ? t.copied : t.copyBtn}</span>
                            </MotionButton>
                          </div>

                          <MotionButton
                            type="button"
                            onClick={() => {
                              onApplyScanResult(scanResult);
                              onClose();
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[46px] sm:min-h-[40px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs whitespace-nowrap"
                          >
                            <Sparkles className="w-4 h-4 shrink-0" />
                            <span>{t.cameraUseInStudio}</span>
                          </MotionButton>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
              </>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
