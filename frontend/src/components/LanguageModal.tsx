import { useState, useEffect } from "react";
import { languages } from "../lib/languages";
import { getFlag } from "../lib/flags";

interface LanguageModalProps {
  title: string;
  selectedLanguage: string;
  excludeLanguage?: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export default function LanguageModal({ title, selectedLanguage, excludeLanguage, onSelect, onClose }: LanguageModalProps) {
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(false);

  // Animate in
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const close = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  const filtered = languages
    .filter((l) => l.code !== excludeLanguage)
    .filter((l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(search.toLowerCase())
    );

  // Group alphabetically
  const grouped: Record<string, typeof languages> = {};
  const prioritized: typeof languages = []; // selected + first 5 go to top
  for (const lang of filtered) {
    if (lang.code === selectedLanguage) {
      prioritized.unshift(lang);
      continue;
    }
    const letter = lang.name[0].toUpperCase();
    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(lang);
  }

  const handleSelect = (code: string) => {
    onSelect(code);
    close();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black transition-opacity duration-200 ${visible ? "opacity-50" : "opacity-0"}`}
        onClick={close}
      />

      {/* Sheet */}
      <div className={`relative bg-gray-950 rounded-t-2xl max-h-[85vh] flex flex-col transition-transform duration-200 ${visible ? "translate-y-0" : "translate-y-full"}`}>
        {/* Handle + header */}
        <div className="flex-shrink-0 px-5 pt-3 pb-2">
          <div className="w-10 h-1 bg-gray-700 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <button onClick={close} className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm"
              autoFocus
            />
          </div>
        </div>

        {/* Language list */}
        <div className="flex-1 overflow-y-auto px-5 pb-8" style={{ WebkitOverflowScrolling: "touch" }}>
          {/* Selected / recent */}
          {prioritized.length > 0 && (
            <div className="mb-4">
              <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-1 px-1">Selected</p>
              <div className="bg-gray-800/50 rounded-xl overflow-hidden">
                {prioritized.map((lang) => (
                  <div
                    key={lang.code}
                    role="button"
                    onPointerDown={(e) => { e.preventDefault(); handleSelect(lang.code); }}
                    className="flex items-center gap-3 px-4 py-3.5 bg-blue-600/15 cursor-pointer"
                  >
                    <span className="text-xl">{getFlag(lang.code)}</span>
                    <span className="text-[15px] font-medium text-blue-400 flex-1">{lang.name}</span>
                    <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alphabetical groups */}
          {Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([letter, langs]) => (
            <div key={letter} className="mb-4">
              <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-1 px-1">{letter}</p>
              <div className="bg-gray-800/50 rounded-xl overflow-hidden divide-y divide-gray-700/30">
                {langs.map((lang) => (
                  <div
                    key={lang.code}
                    role="button"
                    onPointerDown={(e) => { e.preventDefault(); handleSelect(lang.code); }}
                    className="flex items-center gap-3 px-4 py-3.5 active:bg-gray-700/50 cursor-pointer"
                  >
                    <span className="text-xl">{getFlag(lang.code)}</span>
                    <span className="text-[15px] text-gray-200">{lang.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className="text-gray-500 text-center py-8 text-sm">No languages found</p>
          )}
        </div>
      </div>
    </div>
  );
}
