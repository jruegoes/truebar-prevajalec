import { useEffect, useRef } from "react";
import { getFlag } from "../lib/flags";

interface RoomUser {
  id: string;
  name: string;
  language: string;
  color: string;
}

interface Message {
  userId: string;
  originalText: string;
  translations: Record<string, string>;
  timestamp: number;
  isFinal: boolean;
}

interface LiveTranscript {
  originalText: string;
  translations: Record<string, string>;
}

interface ChatViewProps {
  myUserId: string;
  myLanguage: string;
  users: RoomUser[];
  messages: Message[];
  liveTranscripts: Record<string, LiveTranscript>;
}

export default function ChatView({
  myUserId,
  myLanguage,
  users,
  messages,
  liveTranscripts,
}: ChatViewProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveTranscripts]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  const getDisplayText = (originalText: string, translations: Record<string, string>, senderId: string) => {
    const sender = userMap.get(senderId);
    if (sender?.language === myLanguage) return originalText;
    return translations[myLanguage] || originalText;
  };

  const renderSenderLabel = (sender: RoomUser | undefined) => (
    <div className="flex items-center gap-1.5 mt-3 mb-1 ml-1">
      <span className="text-lg leading-none">{getFlag(sender?.language || "")}</span>
      <span className="text-xs text-gray-400 font-medium">{sender?.name}</span>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {messages.length === 0 && Object.keys(liveTranscripts).length === 0 && (
        <div className="text-center text-gray-500 mt-12">
          <p className="text-lg">Start speaking...</p>
          <p className="text-sm mt-1">Messages will appear here as chat bubbles</p>
        </div>
      )}

      {messages.map((msg, i) => {
        const isMine = msg.userId === myUserId;
        const sender = userMap.get(msg.userId);
        const text = getDisplayText(msg.originalText, msg.translations, msg.userId);
        if (!text.trim()) return null;

        const prevMsg = messages[i - 1];
        const showAvatar = !prevMsg || prevMsg.userId !== msg.userId;

        return (
          <div key={`${msg.timestamp}-${i}`}>
            {showAvatar && !isMine && renderSenderLabel(sender)}
            <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] px-3.5 py-2 text-[15px] leading-snug ${
                  isMine
                    ? "bg-blue-600 text-white rounded-2xl rounded-br-md"
                    : "bg-gray-800 text-gray-100 rounded-2xl rounded-bl-md"
                }`}
              >
                {text}
              </div>
            </div>
          </div>
        );
      })}

      {Object.entries(liveTranscripts).map(([uId, lt]) => {
        if (!lt.originalText.trim()) return null;
        const isMine = uId === myUserId;
        const sender = userMap.get(uId);
        const text = getDisplayText(lt.originalText, lt.translations, uId);
        if (!text.trim()) return null;

        return (
          <div key={`live-${uId}`}>
            {!isMine && renderSenderLabel(sender)}
            <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] px-3.5 py-2 text-[15px] leading-snug italic opacity-70 ${
                  isMine
                    ? "bg-blue-600/60 text-white rounded-2xl rounded-br-md"
                    : "bg-gray-800/60 text-gray-300 rounded-2xl rounded-bl-md"
                }`}
              >
                {text}
                <span className="inline-block w-1 h-4 bg-current ml-0.5 animate-pulse align-middle" />
              </div>
            </div>
          </div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}
