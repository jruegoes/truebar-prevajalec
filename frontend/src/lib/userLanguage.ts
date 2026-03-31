const KEY = "truebar-my-language";

export function getSavedLanguage(): string {
  return localStorage.getItem(KEY) || "";
}

export function saveLanguage(code: string) {
  localStorage.setItem(KEY, code);
}
