import dotenv from "dotenv";
dotenv.config();

import http from "http";
import path from "path";
import fs from "fs";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel, Type } from "@google/genai";
import { LANGUAGES } from "./src/data/languages";

const PORT = Number(process.env.PORT) || 3000;

function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

// Module-scope Gemini clients
const ai = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Live API (BidiGenerateContent) and /voices require v1beta
const liveAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// TTS requires v1beta for speechMetadata and speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const app = express();
app.use(express.json({ limit: "15mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(getApiKey()),
  });
});

// List preset voices for live translation & TTS
app.get("/api/voices", async (_req, res) => {
  const fallbackVoices = [
    { id: "Kore", display_name: "Kore", gender: "female", language_code: "en-US", description: "Clear, balanced voice" },
    { id: "Zephyr", display_name: "Zephyr", gender: "female", language_code: "en-US", description: "Warm, natural cadence" },
    { id: "Puck", display_name: "Puck", gender: "male", language_code: "en-US", description: "Bright, expressive tone" },
    { id: "Charon", display_name: "Charon", gender: "male", language_code: "en-US", description: "Deep, steady articulation" },
    { id: "Fenrir", display_name: "Fenrir", gender: "male", language_code: "en-US", description: "Resonant, crisp delivery" },
    { id: "Aoede", display_name: "Aoede", gender: "female", language_code: "en-US", description: "Smooth, conversational" },
  ];

  if (!getApiKey()) {
    return res.json({ voices: fallbackVoices });
  }

  try {
    const result = await liveAi.voices.list({
      type: ["prebuilt"],
      page_size: 40,
    });
    const voices = (result.voices ?? []).map((v) => ({
      id: v.id,
      display_name: v.display_name || v.id,
      gender: v.gender || "",
      language_code: v.language_code || "",
      description: v.description || v.accent || "",
    }));
    res.json({ voices: voices.length > 0 ? voices : fallbackVoices });
  } catch (err) {
    console.warn("Failed to list voices from API, using defaults:", err);
    res.json({ voices: fallbackVoices });
  }
});

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
}

function extractReadableError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || fallback);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed?.error?.message) {
        return parsed.error.message;
      }
    }
  } catch {
    // ignore JSON parse issues
  }
  return raw || fallback;
}

async function generateJsonWithFallback(
  contents: Parameters<typeof ai.models.generateContent>[0]["contents"],
  responseSchema: Record<string, unknown>
) {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; delayMs: number }> = [
    { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
    { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, delayMs: 450 },
    { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 300 },
  ];

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: {
          thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
          responseMimeType: "application/json",
          responseSchema,
        },
      });
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

// Text translation endpoint using gemini-4-hydrogen with retry and fallback
app.post("/api/translate", async (req, res) => {
  if (!getApiKey()) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  const { text, sourceLang, targetLang, targetLangName, sourceLangName } = req.body ?? {};
  if (!text || typeof text !== "string" || !targetLang) {
    return res.status(400).json({ error: "Missing text or target language." });
  }

  try {
    const sourceInstruction =
      !sourceLang || sourceLang === "auto"
        ? "Auto-detect the source language."
        : `The source language is ${sourceLangName || sourceLang} (${sourceLang}).`;

    const prompt = `${sourceInstruction}
Translate the following text accurately and naturally into ${targetLangName || targetLang} (${targetLang}).
Preserve tone, idioms, and formatting. If the target script is non-Latin (such as Khmer, Thai, Chinese, Japanese, Korean, Arabic, Russian, Hindi, etc.), provide a helpful phonetic romanization; otherwise return an empty string for romanization. Also provide up to 2 concise alternative phrasings if helpful.

Text to translate:
"""
${text.slice(0, 5000)}
"""`;

    const response = await generateJsonWithFallback(prompt, {
      type: Type.OBJECT,
      properties: {
        translatedText: {
          type: Type.STRING,
          description: "The translated text in the target language.",
        },
        detectedSourceCode: {
          type: Type.STRING,
          description: "BCP-47 or ISO 639-1 code of the detected source language.",
        },
        detectedSourceName: {
          type: Type.STRING,
          description: "Human-readable name of the detected source language.",
        },
        romanization: {
          type: Type.STRING,
          description: "Phonetic pronunciation guide in Latin script if applicable, else empty string.",
        },
        alternatives: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Up to 2 natural alternative translations.",
        },
      },
      required: ["translatedText", "detectedSourceCode", "detectedSourceName", "romanization", "alternatives"],
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (err: unknown) {
    const message = extractReadableError(err, "Translation failed");
    console.error("Translate API error:", err);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

// Camera / Image OCR + Language Detection + Translation across all 85+ languages
app.post("/api/ocr-translate", async (req, res) => {
  if (!getApiKey()) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  const { imageBase64, mimeType, sourceLang, sourceLangName, targetLang, targetLangName } =
    req.body ?? {};
  if (!imageBase64 || typeof imageBase64 !== "string" || !targetLang) {
    return res.status(400).json({ error: "Missing image data or target language." });
  }

  try {
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").trim();
    const safeMime =
      typeof mimeType === "string" && mimeType.startsWith("image/")
        ? mimeType
        : "image/jpeg";

    const supportedLangSummary = LANGUAGES.map(
      (l) => `${l.code}:${l.name}(${l.nativeName})`
    ).join(", ");

    const sourceInstruction =
      !sourceLang || sourceLang === "auto"
        ? "Automatically identify the exact source language(s) of the text in the image."
        : `Hint: The expected source language is ${sourceLangName || sourceLang} (${sourceLang}), unless the image clearly contains another language—always report the true language visible in the image.`;

    const prompt = `You are a precision OCR, language identification, and translation engine.
Inspect the attached image carefully and perform these steps:
1. Read and extract ALL clearly visible text from the image accurately (preserve natural reading order, punctuation, numbers, and line breaks). If multiple text blocks appear (e.g., menu items, signs, labels, documents), organize them cleanly.
2. ${sourceInstruction}
   Match the detected language accurately to our supported language catalog: [${supportedLangSummary}].
   Return the exact matching ISO/BCP-47 language code (e.g. "km", "th", "zh", "zh-TW", "ja", "ko", "en", "fr", etc.), its English name, its native name (e.g. "ភាសាខ្មែរ", "ไทย", "日本語"), the writing script name (e.g. "Khmer", "Latin", "Hanzi", "Arabic", "Thai"), and detection confidence ("High", "Medium", or "Low").
3. Translate the extracted text accurately and naturally into ${targetLangName || targetLang} (${targetLang}). Preserve meaning, formatting, and numbers.
4. If the target script is non-Latin (such as Khmer, Thai, Chinese, Japanese, Korean, Arabic, Russian, Hindi, etc.), provide a helpful Latin phonetic romanization; otherwise return "".
5. Also provide up to 2 concise alternative phrasings if useful.
6. If the image has NO readable text at all, set hasText=false, extractedText="", translatedText="", romanization="", alternatives=[].`;

    const response = await generateJsonWithFallback(
      {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      {
        type: Type.OBJECT,
        properties: {
          hasText: {
            type: Type.BOOLEAN,
            description: "Whether readable text was found in the image.",
          },
          extractedText: {
            type: Type.STRING,
            description: "Exact text extracted from the image in its original language.",
          },
          translatedText: {
            type: Type.STRING,
            description: "Accurate translation into the requested target language.",
          },
          detectedSourceCode: {
            type: Type.STRING,
            description: "Exact BCP-47 / ISO code of the detected text language.",
          },
          detectedSourceName: {
            type: Type.STRING,
            description: "English name of the detected language (e.g., Khmer, Japanese).",
          },
          detectedSourceNativeName: {
            type: Type.STRING,
            description: "Native name of the detected language (e.g., ភាសាខ្មែរ, 日本語).",
          },
          detectedScript: {
            type: Type.STRING,
            description: "Writing script detected (e.g., Khmer, Latin, CJK, Cyrillic, Arabic).",
          },
          confidence: {
            type: Type.STRING,
            description: "Detection confidence level: High, Medium, or Low.",
          },
          romanization: {
            type: Type.STRING,
            description: "Phonetic Latin pronunciation guide for the translated text if non-Latin, else empty string.",
          },
          alternatives: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Up to 2 natural alternative translations.",
          },
        },
        required: [
          "hasText",
          "extractedText",
          "translatedText",
          "detectedSourceCode",
          "detectedSourceName",
          "detectedSourceNativeName",
          "detectedScript",
          "confidence",
          "romanization",
          "alternatives",
        ],
      }
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (err: unknown) {
    const message = extractReadableError(err, "Camera text scan failed");
    console.error("OCR Translate API error:", err);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

// Speech synthesis endpoint using gemini-3.8-flash-lite-tts
app.post("/api/tts", async (req, res) => {
  if (!getApiKey()) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  const { text, voiceName, speechStyle, estimatedPitchHz } = req.body ?? {};
  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "Missing text for speech synthesis." });
  }

  try {
    let selectedVoice = voiceName && voiceName !== "mirror" ? voiceName : "Zephyr";
    let styleInstruction =
      typeof speechStyle === "string" && speechStyle.trim()
        ? speechStyle.trim()
        : "Clear, natural, well-paced pronunciation";

    if (voiceName === "mirror") {
      if (typeof estimatedPitchHz === "number" && estimatedPitchHz > 0) {
        if (estimatedPitchHz < 145) {
          selectedVoice = "Charon";
          styleInstruction = "Natural, warm deeper-register speaker cadence";
        } else if (estimatedPitchHz < 180) {
          selectedVoice = "Puck";
          styleInstruction = "Balanced mid-register conversational speaker tone";
        } else {
          selectedVoice = "Zephyr";
          styleInstruction = "Warm, clear higher-register natural speaker tone";
        }
      } else {
        selectedVoice = "Zephyr";
        styleInstruction = "Natural, expressive conversational tone matching the speaker";
      }
    }

    let base64Audio: string | undefined;
    let lastErr: unknown = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
      try {
        const response = await ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: text.slice(0, 1500),
                  speechMetadata: {
                    style: styleInstruction,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedVoice },
              },
            },
          },
        });
        base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) break;
      } catch (err) {
        lastErr = err;
        if (!isTransientError(err)) throw err;
      }
    }

    if (!base64Audio) {
      if (lastErr) throw lastErr;
      return res.status(502).json({ error: "No audio returned from TTS model." });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
    });
  } catch (err: unknown) {
    const message = extractReadableError(err, "TTS generation failed");
    console.error("TTS API error:", err);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

async function startServer() {
  const server = http.createServer(app);

  // Dedicated WebSocketServer using noServer so Vite HMR websocket upgrades aren't hijacked
  const wss = new WebSocketServer({ noServer: true });

  wss.on("connection", async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;

    if (!getApiKey()) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "Gemini API key is missing. Add GEMINI_API_KEY in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    if (pathname === "/ws/live-translate") {
      const targetLanguageCode = url.searchParams.get("target") || "km";
      const echoTargetLanguage = url.searchParams.get("echo") === "true";
      const voiceName = url.searchParams.get("voice") || "mirror";

      let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
      let closed = false;

      try {
        session = await liveAi.live.connect({
          model: "gemini-4-live-translate",
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            translationConfig: {
              targetLanguageCode,
              echoTargetLanguage,
            },
            ...(voiceName && voiceName !== "mirror"
              ? {
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName },
                    },
                  },
                }
              : {}),
          },
          callbacks: {
            onopen: () => {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: "ready" }));
              }
            },
            onmessage: (message: LiveServerMessage) => {
              if (clientWs.readyState !== WebSocket.OPEN) return;
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: "inputTranscript",
                    text: content.inputTranscription.text,
                  })
                );
              }
              if (content?.outputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: "outputTranscript",
                    text: content.outputTranscription.text,
                  })
                );
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  clientWs.send(
                    JSON.stringify({
                      type: "audio",
                      data: part.inlineData.data,
                    })
                  );
                }
              }
              if (content?.interrupted) {
                clientWs.send(JSON.stringify({ type: "interrupted" }));
              }
              if (content?.turnComplete) {
                clientWs.send(JSON.stringify({ type: "turnComplete" }));
              }
            },
            onerror: (err: unknown) => {
              console.error("Live translate session error:", err);
              if (clientWs.readyState === WebSocket.OPEN) {
                const msg = err instanceof Error ? err.message : "Live translation connection error";
                clientWs.send(JSON.stringify({ type: "error", message: msg }));
              }
            },
            onclose: () => {
              if (!closed && clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: "closed" }));
              }
            },
          },
        });
      } catch (err: unknown) {
        console.error("Failed to connect live translate session:", err);
        const msg = err instanceof Error ? err.message : "Unable to start live translation session.";
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: "error", message: msg }));
          clientWs.close();
        }
        return;
      }

      clientWs.on("message", (raw) => {
        if (!session || closed) return;
        try {
          const payload = JSON.parse(raw.toString());
          if (payload.audio) {
            session.sendRealtimeInput({
              audio: { data: payload.audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } catch (err) {
          console.error("Failed to forward client audio:", err);
        }
      });

      clientWs.on("close", () => {
        closed = true;
        try {
          session?.close();
        } catch {
          // ignore close errors
        }
      });
    } else if (pathname === "/ws/live-transcribe") {
      const langParam = url.searchParams.get("lang") || "";
      const languageCodes = langParam && langParam !== "auto" ? [langParam] : [];

      let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
      let closed = false;

      try {
        session = await liveAi.live.connect({
          model: "gemini-3.5-transcribe-live",
          config: {
            responseModalities: [Modality.TEXT],
            inputAudioTranscription: {
              languageCodes,
            },
          },
          callbacks: {
            onopen: () => {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: "ready" }));
              }
            },
            onmessage: (message: LiveServerMessage) => {
              if (clientWs.readyState !== WebSocket.OPEN) return;
              const content = message.serverContent;
              if (content?.interimInputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: "interimTranscript",
                    text: content.interimInputTranscription.text,
                  })
                );
              }
              if (content?.inputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: "transcript",
                    text: content.inputTranscription.text,
                  })
                );
              }
            },
            onerror: (err: unknown) => {
              console.error("Live transcribe session error:", err);
              if (clientWs.readyState === WebSocket.OPEN) {
                const msg = err instanceof Error ? err.message : "Live transcription error";
                clientWs.send(JSON.stringify({ type: "error", message: msg }));
              }
            },
            onclose: () => {
              if (!closed && clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: "closed" }));
              }
            },
          },
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unable to start live transcription.";
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: "error", message: msg }));
          clientWs.close();
        }
        return;
      }

      clientWs.on("message", (raw) => {
        if (!session || closed) return;
        try {
          const payload = JSON.parse(raw.toString());
          if (payload.audio) {
            session.sendRealtimeInput({
              audio: { data: payload.audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } catch (err) {
          console.error("Failed to forward transcribe audio:", err);
        }
      });

      clientWs.on("close", () => {
        closed = true;
        try {
          session?.close();
        } catch {
          // ignore
        }
      });
    } else {
      clientWs.close();
    }
  });

  server.on("upgrade", (req, socket, head) => {
    const pathname = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
    if (pathname === "/ws/live-translate" || pathname === "/ws/live-transcribe") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
    // Leave other upgrade requests (e.g. Vite HMR if ever enabled) untouched
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
      plugins: [
        {
          name: "disable-vite-hmr-client-ws",
          enforce: "post",
          transform(code, id) {
            const normalizedId = id.split("?")[0].replace(/\\/g, "/");
            if (normalizedId.endsWith("/vite/dist/client/client.mjs")) {
              return code
                .replace('console.debug("[vite] connecting...");', "")
                .replace(
                  "transport.connect(createHMRHandler(handleMessage));",
                  "/* Vite HMR WebSocket disabled */"
                );
            }
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`LinguaLive server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
