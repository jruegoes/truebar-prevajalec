
import { useMemo } from "react";

interface MicPermissionGuideProps {
  onRetry: () => void;
}

type Platform = "ios-safari" | "android-chrome" | "desktop-chrome" | "desktop-firefox" | "other";

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;

  if (/iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document)) {
    return "ios-safari";
  }
  if (/Android/.test(ua)) {
    return "android-chrome";
  }
  if (/Firefox/.test(ua)) {
    return "desktop-firefox";
  }
  if (/Chrome/.test(ua)) {
    return "desktop-chrome";
  }
  return "other";
}

const instructions: Record<Platform, { title: string; steps: string[] }> = {
  "ios-safari": {
    title: "Enable Microphone on iOS",
    steps: [
      "Open the Settings app on your device",
      "Scroll down and tap Safari",
      "Under 'Settings for Websites', tap Microphone",
      "Change to 'Allow' or 'Ask'",
      "Come back here and tap 'Try Again'",
    ],
  },
  "android-chrome": {
    title: "Enable Microphone on Android",
    steps: [
      "Tap the lock/tune icon in the address bar",
      "Tap 'Site settings' or 'Permissions'",
      "Find 'Microphone' and set it to 'Allow'",
      "Come back here and tap 'Try Again'",
    ],
  },
  "desktop-chrome": {
    title: "Enable Microphone in Chrome",
    steps: [
      "Click the lock/tune icon in the address bar",
      "Click 'Site settings'",
      "Find 'Microphone' and change to 'Allow'",
      "Come back here and click 'Try Again'",
    ],
  },
  "desktop-firefox": {
    title: "Enable Microphone in Firefox",
    steps: [
      "Click the lock icon in the address bar",
      "Click 'More Information' or the permissions panel",
      "Find 'Use the Microphone' and set to 'Allow'",
      "Come back here and click 'Try Again'",
    ],
  },
  other: {
    title: "Enable Microphone",
    steps: [
      "Open your browser settings",
      "Find Site Settings or Permissions",
      "Allow Microphone access for this site",
      "Come back here and tap 'Try Again'",
    ],
  },
};

export default function MicPermissionGuide({ onRetry }: MicPermissionGuideProps) {
  const platform = useMemo(() => detectPlatform(), []);
  const guide = instructions[platform];

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-sm w-full">
        <div className="text-center mb-4">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4M12 15a3 3 0 01-3-3V5a3 3 0 116 0v7a3 3 0 01-3 3z"
              />
              <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white">{guide.title}</h2>
          <p className="text-gray-400 text-sm mt-1">
            Microphone access is required for translation
          </p>
        </div>

        <ol className="space-y-3 mb-6">
          {guide.steps.map((step, i) => (
            <li key={i} className="flex gap-3 text-gray-300">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="text-sm">{step}</span>
            </li>
          ))}
        </ol>

        <button
          onClick={onRetry}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
