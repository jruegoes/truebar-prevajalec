import { apiUrl } from "../lib/api";
import { useState, useEffect, useCallback } from "react";
import { SonioxProvider, useRecording } from "@soniox/react";
import { Link } from "react-router-dom";
import MicButton from "../components/MicButton";
import MicPermissionGuide from "../components/MicPermissionGuide";
import LanguageModal from "../components/LanguageModal";
import { getSavedLanguage, saveLanguage } from "../lib/userLanguage";
import { getFlag } from "../lib/flags";
import { languages } from "../lib/languages";

async function getAPIKey() {
  const res = await fetch(apiUrl("/api/tmp-key"), { method: "POST" });
  const { api_key } = await res.json();
  return api_key;
}

export default function SingleDevice() {
  const savedLang = getSavedLanguage();
  const [myLanguage, setMyLanguage] = useState(savedLang);
  const [theirLanguage, setTheirLanguage] = useState("");
  const [phase, setPhase] = useState<"setup" | "active">("setup");
  const [modal, setModal] = useState<"mine" | "theirs" | null>(null);

  const myLangObj = languages.find((l) => l.code === myLanguage);
  const theirLangObj = languages.find((l) => l.code === theirLanguage);

  if (phase === "setup") {
    return (
      <div className="min-h-screen flex flex-col px-5 py-6">
        <div className="flex items-center gap-3 mb-8">
          <Link to="/" className="text-blue-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-lg font-semibold">Single Device</h1>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-sm text-gray-400 mb-4">Translate between</p>

          {/* Language pair buttons */}
          <div className="flex items-center gap-3 w-full max-w-sm">
            <button
              onClick={() => setModal("mine")}
              className="flex-1 flex items-center justify-center gap-2 bg-gray-800 border border-gray-700 rounded-xl py-4 px-3 active:bg-gray-700 transition-colors"
            >
              {myLanguage ? (
                <>
                  <span className="text-2xl">{getFlag(myLanguage)}</span>
                  <span className="text-sm font-medium text-white">{myLangObj?.name}</span>
                </>
              ) : (
                <span className="text-sm text-gray-500">Select language</span>
              )}
            </button>

            <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>

            <button
              onClick={() => setModal("theirs")}
              className="flex-1 flex items-center justify-center gap-2 bg-gray-800 border border-gray-700 rounded-xl py-4 px-3 active:bg-gray-700 transition-colors"
            >
              {theirLanguage ? (
                <>
                  <span className="text-2xl">{getFlag(theirLanguage)}</span>
                  <span className="text-sm font-medium text-white">{theirLangObj?.name}</span>
                </>
              ) : (
                <span className="text-sm text-gray-500">Select language</span>
              )}
            </button>
          </div>
        </div>

        {/* Start button */}
        <div className="px-1 py-4">
          <button
            onClick={() => setPhase("active")}
            disabled={!myLanguage || !theirLanguage}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold text-base rounded-2xl transition-colors"
          >
            Start Translation
          </button>
        </div>

        {/* Language picker modals */}
        {modal === "mine" && (
          <LanguageModal
            title="I speak"
            selectedLanguage={myLanguage}
            excludeLanguage={theirLanguage}
            onSelect={(code) => { setMyLanguage(code); saveLanguage(code); }}
            onClose={() => setModal(null)}
          />
        )}
        {modal === "theirs" && (
          <LanguageModal
            title="They speak"
            selectedLanguage={theirLanguage}
            excludeLanguage={myLanguage}
            onSelect={setTheirLanguage}
            onClose={() => setModal(null)}
          />
        )}
      </div>
    );
  }

  return (
    <SonioxProvider key={`${myLanguage}:${theirLanguage}`} apiKey={getAPIKey}>
      <ActiveTranslation
        myLanguage={myLanguage}
        theirLanguage={theirLanguage}
        onStop={() => setPhase("setup")}
      />
    </SonioxProvider>
  );
}

function ActiveTranslation({ myLanguage, theirLanguage, onStop }: {
  myLanguage: string;
  theirLanguage: string;
  onStop: () => void;
}) {
  const [showMicGuide, setShowMicGuide] = useState(false);

  const { state, isRecording, isPaused, groups, utterances, error, start, stop, pause, resume, isSupported, unsupportedReason } = useRecording({
    model: "stt-rt-preview",
    language_hints: [myLanguage, theirLanguage],
    enable_language_identification: true,
    enable_endpoint_detection: true,
    translation: { type: "two_way", language_a: myLanguage, language_b: theirLanguage },
    resetOnStart: true,
  });

  useEffect(() => { if (isSupported) start(); }, [isSupported, start]);

  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    (async () => { try { wakeLock = await navigator.wakeLock.request("screen"); } catch {} })();
    return () => { wakeLock?.release(); };
  }, []);

  useEffect(() => {
    if (error?.message?.includes("NotAllowed") || error?.message?.includes("Permission")) setShowMicGuide(true);
  }, [error]);

  const handleStop = useCallback(async () => { await stop(); onStop(); }, [stop, onStop]);

  if (showMicGuide) return <MicPermissionGuide onRetry={() => { setShowMicGuide(false); start(); }} />;

  if (!isSupported) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-2">Microphone not supported</p>
          <p className="text-gray-400 text-sm">{unsupportedReason}</p>
          <button onClick={onStop} className="mt-4 text-blue-400 underline">Go back</button>
        </div>
      </div>
    );
  }

  const myGroup = groups[myLanguage];
  const theirGroup = groups[theirLanguage];

  // Each utterance: extract text per language + detect who spoke (original language)
  const bubbles: { speaker: "me" | "them"; myLangText: string; theirLangText: string }[] = [];
  for (const utt of utterances) {
    const byLang: Record<string, string> = {};
    let originalLang = "";
    for (const seg of (utt as any).segments || []) {
      const lang = seg.language || "";
      const isTranslation = seg.tokens?.[0]?.translation_status === "translation";
      const text = seg.tokens?.map((t: any) => t.text).join("") || seg.text || "";
      byLang[lang] = (byLang[lang] || "") + text;
      if (!isTranslation && lang) originalLang = lang;
    }
    if (!originalLang && utt.language) originalLang = utt.language;
    if (!originalLang) originalLang = myLanguage;

    const myText = (byLang[myLanguage] || "").trim();
    const theirText = (byLang[theirLanguage] || "").trim();
    if (myText || theirText) {
      bubbles.push({
        speaker: originalLang === myLanguage ? "me" : "them",
        myLangText: myText,
        theirLangText: theirText,
      });
    }
  }

  const myPartial = myGroup?.partialText || "";
  const theirPartial = theirGroup?.partialText || "";
  const myFlag = getFlag(myLanguage);
  const theirFlag = getFlag(theirLanguage);

  // Render a half — shows all bubbles in that half's language, sided by who spoke
  // "mine" panel: English person sees English. Their speech = right (blue), other's = left (gray)
  // "theirs" panel (rotated): Slovenian person sees Slovenian. Their speech = right (blue), other's = left (gray)
  const renderPanel = (side: "mine" | "theirs", isRotated: boolean) => {
    const flag = side === "mine" ? myFlag : theirFlag;
    const lang = side === "mine" ? myLanguage : theirLanguage;
    const partial = side === "mine" ? myPartial : theirPartial;
    // For "mine" panel: "me" spoke = right, "them" spoke = left
    // For "theirs" panel (rotated, facing them): "them" spoke = right (it's THEIR speech), "me" spoke = left
    const isRight = (speaker: "me" | "them") =>
      side === "mine" ? speaker === "me" : speaker === "them";

    return (
      <div className={`flex-1 flex flex-col bg-gray-950 overflow-y-auto ${isRotated ? "rotate-180" : ""}`}>
        <div className="flex items-center gap-2 px-4 pt-3 pb-1">
          <span className="text-2xl">{flag}</span>
          <span className="text-sm text-gray-400 font-medium">{languages.find((l) => l.code === lang)?.name || lang.toUpperCase()}</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5">
          {bubbles.length === 0 && !partial && (
            <p className="text-gray-600 text-sm text-center mt-6">Waiting for speech...</p>
          )}
          {bubbles.map((b, i) => {
            const text = side === "mine" ? b.myLangText : b.theirLangText;
            if (!text) return null;
            const right = isRight(b.speaker);
            return (
              <div key={i} className={`flex ${right ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] px-3.5 py-2 text-xl leading-relaxed ${
                  right
                    ? "bg-blue-600 text-white rounded-2xl rounded-br-md"
                    : "bg-gray-800 text-gray-100 rounded-2xl rounded-bl-md"
                }`}>
                  {text}
                </div>
              </div>
            );
          })}
          {partial && (
            <div className="flex justify-end">
              <div className="max-w-[85%] px-3.5 py-2 text-xl leading-relaxed bg-blue-600/50 text-white rounded-2xl rounded-br-md italic">
                {partial}
                <span className="inline-block w-1 h-4 bg-current ml-0.5 animate-pulse align-middle" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col no-select">
      {renderPanel("theirs", true)}

      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-gray-900 border-y border-gray-800">
        <button onClick={handleStop} className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <button
          onClick={() => isPaused ? resume() : pause()}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-700 flex-shrink-0"
        >
          {isPaused ? (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4M12 15a3 3 0 01-3-3V5a3 3 0 116 0v7a3 3 0 01-3 3z" />
              <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4M12 15a3 3 0 01-3-3V5a3 3 0 116 0v7a3 3 0 01-3 3z" />
            </svg>
          )}
        </button>
      </div>

      {renderPanel("mine", false)}
    </div>
  );
}
