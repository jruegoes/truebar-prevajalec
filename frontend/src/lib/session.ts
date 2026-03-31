const SESSION_KEY = "truebar-session";

export interface RoomSession {
  roomId: string;
  userId: string;
  myLanguage: string;
  myName: string;
  knownLanguages: string[];
  joinedAt: number;
}

export function saveSession(session: RoomSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): RoomSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
