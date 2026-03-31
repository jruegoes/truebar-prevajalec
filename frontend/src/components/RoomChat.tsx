import { apiUrl } from "../lib/api";
import { useState, useEffect, useRef } from "react";
import { SonioxProvider, useRecording } from "@soniox/react";
import ChatView from "./ChatView";
import MicPermissionGuide from "./MicPermissionGuide";
import { getFlag } from "../lib/flags";
import { languages } from "../lib/languages";

async function getAPIKey() {
  const res = await fetch(apiUrl("/api/tmp-key"), { method: "POST" });
  const { api_key } = await res.json();
  return api_key;
}

interface RoomUser {
  id: string;
  name: string;
  language: string;
  color: string;
}

interface RoomChatProps {
  roomId: string;
  userId: string;
  myLanguage: string;
  knownLanguages: string[];
  onStop: () => void;
  onLanguageChange?: (lang: string) => void;
}

export default function RoomChat(props: RoomChatProps) {
  // Poll for live user languages to detect changes
  const [liveUsers, setLiveUsers] = useState<RoomUser[]>([]);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/room/${props.roomId}`));
        const data = await res.json();
        if (data.users) setLiveUsers(data.users);
      } catch {}
    }, 1000);
    return () => clearInterval(interval);
  }, [props.roomId]);

  // Derive target language from other users
  const otherLangs = liveUsers.length > 0
    ? [...new Set(liveUsers.filter((u) => u.id !== props.userId).map((u) => u.language))]
    : props.knownLanguages.filter((l) => l !== props.myLanguage);
  const targetLang = otherLangs[0] || "";

  // Key remounts SonioxProvider when my language or target language changes
  const key = `${props.myLanguage}:${targetLang}`;

  return (
    <SonioxProvider key={key} apiKey={getAPIKey}>
      <RoomChatInner {...props} targetLang={targetLang} />
    </SonioxProvider>
  );
}

interface Message {
  userId: string;
  originalText: string;
  translations: Record<string, string>;
  timestamp: number;
  isFinal: boolean;
}

function RoomChatInner({ roomId, userId, myLanguage, knownLanguages, onStop, onLanguageChange, targetLang }: RoomChatProps & { targetLang: string }) {
  const [showMicGuide, setShowMicGuide] = useState(false);
  const [users, setUsers] = useState<RoomUser[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [liveTranscripts, setLiveTranscripts] = useState<Record<string, { originalText: string; translations: Record<string, string> }>>({});
  const lastPartialOrigRef = useRef("");

  // Refs for reading latest state in onEndpoint timeout
  const finalTokensRef = useRef<readonly any[]>([]);
  const sentTokenCountRef = useRef(0);

  const { isRecording, isPaused, finalTokens, partialTokens, error, start, stop, pause, resume, isSupported } = useRecording({
    model: "stt-rt-preview",
    language_hints: [myLanguage],
    enable_language_identification: true,
    enable_endpoint_detection: true,
    ...(targetLang ? { translation: { type: "one_way" as const, target_language: targetLang } } : {}),
    resetOnStart: true,
    onEndpoint: () => {
      // Wait for translation tokens to arrive
      setTimeout(() => {
        const allTokens = finalTokensRef.current;
        const newTokens = allTokens.slice(sentTokenCountRef.current);
        sentTokenCountRef.current = allTokens.length;

        // Original: only tokens in MY language that aren't translations
        const originalText = newTokens
          .filter((t) => t.language === myLanguage && t.translation_status !== "translation")
          .map((t) => t.text)
          .join("")
          .trim();

        if (!originalText) return;

        // Translation: tokens marked as "translation" (my speech translated to target)
        const translations: Record<string, string> = {};
        if (targetLang) {
          const transText = newTokens
            .filter((t) => t.translation_status === "translation")
            .map((t) => t.text)
            .join("")
            .trim();
          if (transText) translations[targetLang] = transText;
        }

        console.log(`[SEND] original: "${originalText}", translations:`, translations);

        fetch(apiUrl(`/api/room/${roomId}`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "message", userId, originalText, translations }),
        }).catch(() => {});
      }, 700);
    },
  });

  // Keep ref updated
  finalTokensRef.current = finalTokens;

  // Live partial text — filter by my language
  const myPartialText = partialTokens
    .filter((t) => t.language === myLanguage && t.translation_status !== "translation")
    .map((t) => t.text)
    .join("");
  const partialTransText = partialTokens
    .filter((t) => t.translation_status === "translation")
    .map((t) => t.text)
    .join("");

  useEffect(() => {
    if (myPartialText !== lastPartialOrigRef.current) {
      lastPartialOrigRef.current = myPartialText;
      const translations: Record<string, string> = {};
      if (targetLang && partialTransText) translations[targetLang] = partialTransText;

      setLiveTranscripts((prev) => ({
        ...prev,
        [userId]: { originalText: myPartialText, translations },
      }));
      fetch(apiUrl(`/api/room/${roomId}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "live", userId, originalText: myPartialText, translations }),
      }).catch(() => {});
    }
  }, [myPartialText, partialTransText, targetLang, roomId, userId]);

  // Poll room state
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/room/${roomId}`));
        const data = await res.json();
        if (data.users) setUsers(data.users);
        if (data.messages) setMessages(data.messages);
        if (data.liveTranscripts) {
          const lt = { ...data.liveTranscripts };
          delete lt[userId];
          setLiveTranscripts((prev) => ({ ...lt, [userId]: prev[userId] || { originalText: "", translations: {} } }));
        }
      } catch {}
    }, 300);
    return () => clearInterval(interval);
  }, [roomId, userId]);

  // Auto-start
  useEffect(() => { if (isSupported) start(); }, [isSupported, start]);

  // Wake lock
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    (async () => { try { wakeLock = await navigator.wakeLock.request("screen"); } catch {} })();
    return () => { wakeLock?.release(); };
  }, []);

  useEffect(() => {
    if (error?.message?.includes("NotAllowed") || error?.message?.includes("Permission")) setShowMicGuide(true);
  }, [error]);

  if (showMicGuide) return <MicPermissionGuide onRetry={() => { setShowMicGuide(false); start(); }} />;

  const handleBack = async () => { await stop(); onStop(); };
  const toggleMute = () => { isPaused ? resume() : pause(); };

  const handleLanguageChange = (lang: string) => {
    fetch(apiUrl(`/api/room/${roomId}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update-language", userId, language: lang }),
    }).catch(() => {});
    onLanguageChange?.(lang);
  };

  const othersInRoom = users.filter((u) => u.id !== userId);
  const otherLangsDisplay = [...new Set(othersInRoom.map((u) => u.language))];

  return (
    <div className="h-screen flex flex-col no-select bg-gray-950">
      <div className="flex-shrink-0 bg-gray-900 border-b border-gray-800">
        <div className="flex items-center justify-between px-4 py-2">
          <button onClick={handleBack} className="text-blue-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="text-sm font-semibold text-white">Room {roomId}</div>
          <div className="text-xs text-gray-400">{users.length} {users.length === 1 ? "person" : "people"}</div>
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-gray-800/50">
          <div className="flex flex-col items-center flex-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Others</span>
            <div className="flex items-center gap-1">
              {otherLangsDisplay.length > 0 ? otherLangsDisplay.map((lang) => (
                <span key={lang} className="text-lg">{getFlag(lang)}</span>
              )) : <span className="text-xs text-gray-600">waiting...</span>}
            </div>
          </div>
          <svg className="w-4 h-4 text-gray-600 mx-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <div className="flex flex-col items-center flex-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Me</span>
            <select
              value={myLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-gray-800 text-white text-sm rounded-lg px-2 py-1 border border-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer text-center"
              style={{ minWidth: "90px" }}
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>{getFlag(lang.code)} {lang.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <ChatView myUserId={userId} myLanguage={myLanguage} users={users} messages={messages} liveTranscripts={liveTranscripts} />

      <div className="flex-shrink-0 px-4 py-3 bg-gray-900 border-t border-gray-800">
        <div className="flex items-center justify-center">
          <button
            onClick={toggleMute}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full transition-colors ${
              isPaused ? "bg-red-500/20 text-red-400" : "bg-blue-600/20 text-blue-400"
            }`}
          >
            {isPaused ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
                <span className="text-sm font-medium">Muted</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium">Listening</span>
              </>
            )}
          </button>
        </div>
        {error && <p className="text-red-400 text-xs mt-2 text-center">{error.message}</p>}
      </div>
    </div>
  );
}
