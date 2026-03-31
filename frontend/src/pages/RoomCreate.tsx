import { apiUrl } from "../lib/api";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import QRCodeDisplay from "../components/QRCodeDisplay";
import RoomChat from "../components/RoomChat";
import RoomLobby from "../components/RoomLobby";
import LanguageModal from "../components/LanguageModal";
import { getSession, saveSession, clearSession } from "../lib/session";
import { getSavedLanguage, saveLanguage } from "../lib/userLanguage";
import { getFlag } from "../lib/flags";
import { languages } from "../lib/languages";

export default function RoomCreate() {
  const savedLang = getSavedLanguage();
  const [myLanguage, setMyLanguage] = useState(savedLang);
  const [joinerLanguage, setJoinerLanguage] = useState("");
  const [roomId, setRoomId] = useState("");
  const [userId, setUserId] = useState("");
  const [userCount, setUserCount] = useState(0);
  const [roomLanguages, setRoomLanguages] = useState<string[]>([]);
  const [phase, setPhase] = useState<"loading" | "setup" | "waiting" | "lobby" | "active">("loading");
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"mine" | "theirs" | null>(null);

  const myLangObj = languages.find((l) => l.code === myLanguage);
  const joinerLangObj = languages.find((l) => l.code === joinerLanguage);

  // Restore session on mount
  useEffect(() => {
    const session = getSession();
    if (!session?.roomId || !session?.userId) { setPhase("setup"); return; }
    fetch(apiUrl(`/api/room/${session.roomId}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rejoin", userId: session.userId, language: session.myLanguage }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { clearSession(); setPhase("setup"); return; }
        setRoomId(session.roomId);
        setUserId(data.userId);
        setMyLanguage(session.myLanguage);
        const langs = (data.users || []).map((u: { language: string }) => u.language);
        setRoomLanguages(langs);
        setUserCount(data.users?.length || 0);
        saveSession({ ...session, knownLanguages: langs, joinedAt: Date.now() });
        setPhase("lobby");
      })
      .catch(() => { clearSession(); setPhase("setup"); });
  }, []);

  const handleCreate = async () => {
    if (!myLanguage) return;
    try {
      const res = await fetch(apiUrl("/api/room"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: myLanguage, joinerLanguage: joinerLanguage || undefined }),
      });
      const data = await res.json();
      setRoomId(data.roomId);
      setUserId(data.userId);
      setPhase("waiting");
      saveSession({ roomId: data.roomId, userId: data.userId, myLanguage, myName: "", knownLanguages: [myLanguage], joinedAt: Date.now() });
    } catch {
      setError("Failed to create room");
    }
  };

  // Poll room state
  useEffect(() => {
    if (!roomId || phase === "setup" || phase === "active") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/room/${roomId}`));
        const data = await res.json();
        setUserCount(data.users?.length || 0);
        const langs = (data.users || []).map((u: { language: string }) => u.language);
        setRoomLanguages(langs);
        saveSession({ roomId, userId, myLanguage, myName: "", knownLanguages: langs, joinedAt: Date.now() });
        if (phase === "waiting" && data.users?.length >= 2) setPhase("active");
      } catch {}
    }, 500);
    return () => clearInterval(interval);
  }, [phase, roomId, userId, myLanguage]);

  const handleLeave = async () => {
    if (roomId && userId) {
      try {
        await fetch(apiUrl(`/api/room/${roomId}`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete", userId }),
        });
      } catch {}
    }
    clearSession();
    setPhase("setup");
    setRoomId("");
  };

  if (phase === "loading") {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-400">Restoring session...</p></div>;
  }

  if (phase === "setup") {
    return (
      <div className="min-h-screen flex flex-col px-5 py-6">
        <div className="flex items-center gap-3 mb-8">
          <Link to="/" className="text-blue-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-lg font-semibold">Create Room</h1>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-sm text-gray-400 mb-4">Translate between</p>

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
                <span className="text-sm text-gray-500">My language</span>
              )}
            </button>

            <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>

            <button
              onClick={() => setModal("theirs")}
              className="flex-1 flex items-center justify-center gap-2 bg-gray-800 border border-gray-700 rounded-xl py-4 px-3 active:bg-gray-700 transition-colors"
            >
              {joinerLanguage ? (
                <>
                  <span className="text-2xl">{getFlag(joinerLanguage)}</span>
                  <span className="text-sm font-medium text-white">{joinerLangObj?.name}</span>
                </>
              ) : (
                <span className="text-sm text-gray-500">Their language</span>
              )}
            </button>
          </div>

          <p className="text-xs text-gray-600 mt-3">Their language is optional — they can choose when joining</p>
        </div>

        <div className="px-1 py-4">
          {error && <p className="text-red-400 text-sm text-center mb-2">{error}</p>}
          <button
            onClick={handleCreate}
            disabled={!myLanguage}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold text-base rounded-2xl transition-colors"
          >
            Create Room
          </button>
        </div>

        {modal === "mine" && (
          <LanguageModal
            title="I speak"
            selectedLanguage={myLanguage}
            excludeLanguage={joinerLanguage}
            onSelect={(code) => { setMyLanguage(code); saveLanguage(code); }}
            onClose={() => setModal(null)}
          />
        )}
        {modal === "theirs" && (
          <LanguageModal
            title="They speak"
            selectedLanguage={joinerLanguage}
            excludeLanguage={myLanguage}
            onSelect={setJoinerLanguage}
            onClose={() => setModal(null)}
          />
        )}
      </div>
    );
  }

  if (phase === "waiting") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 py-8">
        <QRCodeDisplay roomId={roomId} />
        <div className="mt-8 flex items-center gap-2 text-gray-400">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
          <span>{userCount <= 1 ? "Waiting for others to join..." : `${userCount} people in room`}</span>
        </div>
        <button onClick={() => setPhase("active")} className="mt-4 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm transition-colors">
          Start now
        </button>
        <button onClick={handleLeave} className="mt-3 text-gray-500 hover:text-gray-300 text-sm underline">Cancel</button>
      </div>
    );
  }

  if (phase === "lobby") {
    return <RoomLobby roomId={roomId} userCount={userCount} languages={roomLanguages} onResume={() => setPhase("active")} onLeave={handleLeave} />;
  }

  return <RoomChat roomId={roomId} userId={userId} myLanguage={myLanguage} knownLanguages={roomLanguages} onStop={() => setPhase("lobby")} onLanguageChange={(lang) => { setMyLanguage(lang); saveLanguage(lang); }} />;
}
