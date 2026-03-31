// Map language codes to country codes for flag emojis
const langToCountry: Record<string, string> = {
  en: "GB", sl: "SI", de: "DE", fr: "FR", es: "ES", it: "IT", pt: "PT",
  nl: "NL", pl: "PL", cs: "CZ", sk: "SK", hr: "HR", sr: "RS", bs: "BA",
  bg: "BG", ro: "RO", hu: "HU", uk: "UA", ru: "RU", tr: "TR", el: "GR",
  da: "DK", sv: "SE", no: "NO", fi: "FI", et: "EE", lv: "LV", lt: "LT",
  zh: "CN", ja: "JP", ko: "KR", ar: "SA", he: "IL", hi: "IN", bn: "BD",
  ta: "IN", te: "IN", th: "TH", vi: "VN", id: "ID", ms: "MY", fil: "PH",
  sw: "KE", af: "ZA", ca: "ES", gl: "ES", eu: "ES", is: "IS", ga: "IE",
  cy: "GB", mk: "MK", sq: "AL", ka: "GE", hy: "AM", az: "AZ", kk: "KZ",
  uz: "UZ", mn: "MN", ne: "NP", si: "LK", km: "KH", ur: "PK", fa: "IR",
};

function countryToFlag(countryCode: string): string {
  return [...countryCode.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

export function getFlag(languageCode: string): string {
  const country = langToCountry[languageCode];
  if (!country) return languageCode.toUpperCase();
  return countryToFlag(country);
}
