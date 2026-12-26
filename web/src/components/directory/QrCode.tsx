import React from "react";
import QRCode from "qrcode";

const QUIET_ZONE = 4;

interface QrCodeProps {
  value: string;
  label: string;
  className?: string;
}

export function QrCode({ value, label, className }: QrCodeProps) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const dimension = modules.size + QUIET_ZONE * 2;
  let path = "";
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
    }
  }
  return (
    <svg viewBox={`0 0 ${dimension} ${dimension}`} role="img" aria-label={label} shapeRendering="crispEdges" className={className}>
      <rect width={dimension} height={dimension} fill="#FFFFFF" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
