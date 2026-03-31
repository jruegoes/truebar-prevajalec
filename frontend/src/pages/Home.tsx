import { apiUrl } from "../lib/api";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSession, clearSession, RoomSession } from "../lib/session";
import { getSavedLanguage, saveLanguage } from "../lib/userLanguage";
import { getFlag } from "../lib/flags";
import { languages } from "../lib/languages";
import LanguageModal from "../components/LanguageModal";

export default function Home() {
  const [session, setSession] = useState<RoomSession | null>(null);
  const [roomExists, setRoomExists] = useState<boolean | null>(null);
  const [myLanguage, setMyLanguage] = useState(() => getSavedLanguage());
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const handleLanguageChange = (code: string) => {
    setMyLanguage(code);
    saveLanguage(code);
  };

  // Check for existing session
  useEffect(() => {
    const s = getSession();
    if (!s) return;
    setSession(s);
    fetch(apiUrl(`/api/room/${s.roomId}`))
      .then((r) => { setRoomExists(r.ok); if (!r.ok) clearSession(); })
      .catch(() => { setRoomExists(false); clearSession(); });
  }, []);

  const handleRejoin = async () => {
    if (!session) return;
    try {
      const res = await fetch(apiUrl(`/api/room/${session.roomId}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rejoin", userId: session.userId, language: session.myLanguage }),
      });
      const data = await res.json();
      if (data.error) { clearSession(); setSession(null); return; }
      navigate(`/room/${session.roomId}`);
    } catch { clearSession(); setSession(null); }
  };

  const selectedLang = languages.find((l) => l.code === myLanguage);

  return (
    <div className="min-h-screen flex flex-col px-6 py-10">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-2">TrueBar</h1>
        <p className="text-xl text-blue-400 font-medium">Prevajalec</p>
        <p className="text-gray-400 mt-3 text-sm max-w-xs mx-auto">
          Real-time speech translation between two people
        </p>
      </div>

      <div className="w-full max-w-sm mx-auto space-y-4">
        {/* Rejoin banner */}
        {session && roomExists && (
          <div className="bg-blue-900/40 border border-blue-700/50 rounded-2xl p-4">
            <p className="text-sm text-blue-200 mb-3">
              You were in room <span className="font-mono font-bold">{session.roomId}</span>
            </p>
            <div className="flex gap-2">
              <button onClick={handleRejoin} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors text-sm">
                Rejoin Room
              </button>
              <button onClick={() => { clearSession(); setSession(null); }} className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-xl transition-colors text-sm">
                Dismiss
              </button>
            </div>
          </div>
        )}

        <Link
          to="/single"
          className="block w-full py-5 px-6 bg-blue-600 hover:bg-blue-700 rounded-2xl text-center transition-colors"
        >
          <div className="flex items-center justify-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <span className="font-semibold text-lg">Single Device</span>
          </div>
          <p className="text-blue-200 text-sm mt-1">Share one phone between two people</p>
        </Link>

        <Link
          to="/room/create"
          className="block w-full py-5 px-6 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-2xl text-center transition-colors"
        >
          <div className="flex items-center justify-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
            <span className="font-semibold text-lg">Create Room</span>
          </div>
          <p className="text-gray-400 text-sm mt-1">Each person uses their own phone</p>
        </Link>
      </div>

      {/* My language selector */}
      <div className="w-full max-w-sm mx-auto mt-8">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">My language</p>
        <button
          onClick={() => setShowModal(true)}
          className="w-full flex items-center justify-center gap-3 bg-gray-800 border border-gray-700 rounded-xl py-3.5 px-4 active:bg-gray-700 transition-colors"
        >
          {selectedLang ? (
            <>
              <span className="text-2xl">{getFlag(selectedLang.code)}</span>
              <span className="text-base font-medium text-white">{selectedLang.name}</span>
            </>
          ) : (
            <span className="text-base text-gray-500">Select your language</span>
          )}
        </button>
      </div>

      <p className="text-gray-600 text-xs mt-8 text-center">Powered by Soniox Real-time Translation</p>

      {showModal && (
        <LanguageModal
          title="I speak"
          selectedLanguage={myLanguage}
          onSelect={handleLanguageChange}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
