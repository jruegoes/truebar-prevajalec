import QRCodeDisplay from "./QRCodeDisplay";
import { getFlag } from "../lib/flags";

interface RoomLobbyProps {
  roomId: string;
  userCount: number;
  languages: string[];
  onResume: () => void;
  onLeave: () => void;
}

export default function RoomLobby({ roomId, userCount, languages, onResume, onLeave }: RoomLobbyProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-8">
      <QRCodeDisplay roomId={roomId} />

      <div className="mt-6 flex items-center gap-1.5">
        {languages.map((lang, i) => (
          <span key={i} className="text-xl">{getFlag(lang)}</span>
        ))}
      </div>

      <p className="text-gray-400 text-sm mt-2">
        {userCount} {userCount === 1 ? "person" : "people"} in room
      </p>

      <button
        onClick={onResume}
        className="mt-8 w-full max-w-xs py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl transition-colors"
      >
        Resume Chat
      </button>

      <button
        onClick={onLeave}
        className="mt-3 text-gray-500 hover:text-gray-300 text-sm underline"
      >
        Leave Room
      </button>
    </div>
  );
}
