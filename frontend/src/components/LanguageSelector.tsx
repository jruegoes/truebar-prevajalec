import { useState } from "react";
import { languages } from "../lib/languages";
import { getFlag } from "../lib/flags";

interface LanguageSelectorProps {
  selectedLanguage: string;
  onSelect: (code: string) => void;
  excludeLanguage?: string;
}

export default function LanguageSelector({
  selectedLanguage,
  onSelect,
  excludeLanguage,
}: LanguageSelectorProps) {
  const [search, setSearch] = useState("");

  const filtered = languages
    .filter((l) => l.code !== excludeLanguage)
    .filter(
      (l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        l.nativeName.toLowerCase().includes(search.toLowerCase()) ||
        l.code.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Search */}
      <div className="mb-3">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search language..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent text-[15px]"
          />
        </div>
      </div>

      {/* Language list */}
      <div
        className="flex-1 overflow-y-auto space-y-1"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {filtered.map((lang) => {
          const isSelected = selectedLanguage === lang.code;
          const flag = getFlag(lang.code);

          return (
            <div
              key={lang.code}
              role="button"
              tabIndex={0}
              onPointerDown={(e) => {
                e.preventDefault();
                onSelect(lang.code);
                setSearch("");
              }}
              className={`flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer transition-all active:scale-[0.98] ${
                isSelected
                  ? "bg-blue-600/15 border border-blue-500/40"
                  : "border border-transparent hover:bg-gray-800/50 active:bg-gray-700/50"
              }`}
            >
              <span className="text-2xl leading-none w-8 text-center">{flag}</span>
              <span className={`text-[15px] font-medium flex-1 ${isSelected ? "text-blue-400" : "text-gray-200"}`}>
                {lang.name}
              </span>
              {isSelected && (
                <svg className="w-5 h-5 text-blue-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="text-gray-500 text-center py-8 text-sm">No languages found</p>
        )}
      </div>
    </div>
  );
}
