import { QRCodeSVG } from "qrcode.react";

interface QRCodeDisplayProps {
  roomId: string;
}

export default function QRCodeDisplay({ roomId }: QRCodeDisplayProps) {
  const url = `${window.location.origin}/room/${roomId}`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="bg-white p-4 rounded-2xl">
        <QRCodeSVG value={url} size={200} level="M" />
      </div>
      <div className="text-center">
        <p className="text-gray-400 text-sm">Room Code</p>
        <p className="text-3xl font-bold text-white tracking-widest mt-1">
          {roomId}
        </p>
      </div>
      <p className="text-gray-500 text-sm text-center max-w-xs">
        Ask the other person to scan this QR code or enter the room code
      </p>
    </div>
  );
}
