// In dev, Vite proxy handles /api → localhost:3001
// In production, set VITE_API_URL to the Railway backend URL
const API_BASE = import.meta.env.VITE_API_URL || "";

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
