import { apiUrl } from "../lib/api";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import RoomChat from "../components/RoomChat";
import RoomLobby from "../components/RoomLobby";
import LanguageModal from "../components/LanguageModal";
import { getSession, saveSession, clearSession } from "../lib/session";
import { getSavedLanguage, saveLanguage } from "../lib/userLanguage";
import { getFlag } from "../lib/flags";
import { languages } from "../lib/languages";

export default function RoomJoin() {
  const { roomId: rawRoomId } = useParams();
  const roomId = (rawRoomId || "").toUpperCase();

  const [myLanguage, setMyLanguage] = useState(() => getSavedLanguage());
  const [userId, setUserId] = useState("");
  const [userCount, setUserCount] = useState(0);
  const [roomLanguages, setRoomLanguages] = useState<string[]>([]);
  const [phase, setPhase] = useState<"loading" | "setup" | "lobby" | "active">("loading");
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  const myLangObj = languages.find((l) => l.code === myLanguage);

  const joinWithLanguage = async (lang: string) => {
    try {
      const res = await fetch(apiUrl(`/api/room/${roomId}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", language: lang }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setPhase("setup"); return; }
      setUserId(data.userId);
      setMyLanguage(lang);
      saveLanguage(lang);
      const langs = (data.users || []).map((u: { language: string }) => u.language);
      setRoomLanguages(langs);
      setUserCount(data.users?.length || 0);
      saveSession({ roomId, userId: data.userId, myLanguage: lang, myName: "", knownLanguages: langs, joinedAt: Date.now() });
      setPhase("active");
    } catch {
      setError("Failed to join room");
      setPhase("setup");
    }
  };

  // Check existing session → preset language → saved language → show picker
  useEffect(() => {
    const session = getSession();
    if (session && session.roomId === roomId && session.userId) {
      fetch(apiUrl(`/api/room/${roomId}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rejoin", userId: session.userId, language: session.myLanguage }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.error) { clearSession(); checkAutoJoin(); return; }
          setUserId(data.userId);
          setMyLanguage(session.myLanguage);
          const langs = (data.users || []).map((u: { language: string }) => u.language);
          setRoomLanguages(langs);
          setUserCount(data.users?.length || 0);
          saveSession({ ...session, knownLanguages: langs, joinedAt: Date.now() });
          setPhase("active");
        })
        .catch(() => { clearSession(); checkAutoJoin(); });
    } else {
      checkAutoJoin();
    }
  }, [roomId]);

  const checkAutoJoin = async () => {
    try {
      const res = await fetch(apiUrl(`/api/room/${roomId}`));
      const data = await res.json();
      if (data.error) { setError("Room not found"); setPhase("setup"); return; }
      if (data.joinerLanguage) {
        joinWithLanguage(data.joinerLanguage);
      } else if (getSavedLanguage()) {
        joinWithLanguage(getSavedLanguage());
      } else {
        setPhase("setup");
      }
    } catch {
      setPhase("setup");
    }
  };

  const handleLeave = () => {
    clearSession();
    setPhase("setup");
  };

  // Poll room state when in lobby
  useEffect(() => {
    if (phase !== "lobby" || !roomId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/room/${roomId}`));
        const data = await res.json();
        setUserCount(data.users?.length || 0);
        const langs = (data.users || []).map((u: { language: string }) => u.language);
        setRoomLanguages(langs);
      } catch {}
    }, 500);
    return () => clearInterval(interval);
  }, [phase, roomId]);

  if (phase === "loading") {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-400">Joining room...</p></div>;
  }

  if (phase === "setup") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5 py-6">
        <p className="text-xs text-gray-500 mb-1">Joining room</p>
        <p className="text-2xl font-bold font-mono tracking-widest mb-8">{roomId}</p>

        <p className="text-sm text-gray-400 mb-4">I speak</p>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-3 bg-gray-800 border border-gray-700 rounded-xl py-4 px-6 active:bg-gray-700 transition-colors w-full max-w-xs"
        >
          {myLanguage ? (
            <>
              <span className="text-2xl">{getFlag(myLanguage)}</span>
              <span className="text-base font-medium text-white">{myLangObj?.name}</span>
            </>
          ) : (
            <span className="text-base text-gray-500">Select your language</span>
          )}
        </button>

        {error && <p className="text-red-400 text-sm text-center mt-4">{error}</p>}

        <button
          onClick={() => myLanguage && joinWithLanguage(myLanguage)}
          disabled={!myLanguage}
          className="w-full max-w-xs py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold text-base rounded-2xl transition-colors mt-6"
        >
          Join Room
        </button>

        {showModal && (
          <LanguageModal
            title="I speak"
            selectedLanguage={myLanguage}
            onSelect={(code) => { setMyLanguage(code); saveLanguage(code); }}
            onClose={() => setShowModal(false)}
          />
        )}
      </div>
    );
  }

  if (phase === "lobby") {
    return <RoomLobby roomId={roomId} userCount={userCount} languages={roomLanguages} onResume={() => setPhase("active")} onLeave={handleLeave} />;
  }

  return <RoomChat roomId={roomId} userId={userId} myLanguage={myLanguage} knownLanguages={roomLanguages} onStop={() => setPhase("lobby")} onLanguageChange={(lang) => setMyLanguage(lang)} />;
}
