
interface MicButtonProps {
  isRecording: boolean;
  onClick: () => void;
  size?: "sm" | "lg";
}

export default function MicButton({
  isRecording,
  onClick,
  size = "lg",
}: MicButtonProps) {
  const sizeClasses = size === "lg" ? "w-16 h-16" : "w-12 h-12";
  const iconSize = size === "lg" ? "w-7 h-7" : "w-5 h-5";

  return (
    <button
      onClick={onClick}
      className={`${sizeClasses} rounded-full flex items-center justify-center transition-all ${
        isRecording
          ? "bg-red-500 shadow-lg shadow-red-500/30 animate-pulse"
          : "bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20"
      }`}
    >
      {isRecording ? (
        <svg
          className={`${iconSize} text-white`}
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <svg
          className={`${iconSize} text-white`}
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
        </svg>
      )}
    </button>
  );
}
