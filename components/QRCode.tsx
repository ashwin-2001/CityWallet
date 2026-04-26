"use client";

import { useEffect, useState } from "react";
import QRCodeLib from "qrcode";

type Props = {
  value: string;
  size?: number;
};

export default function QRCode({ value, size = 180 }: Props) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    if (!value) return;
    QRCodeLib.toDataURL(value, {
      width: size,
      margin: 2,
      color: { dark: "#050505", light: "#FFFFFF" },
    }).then(setDataUrl);
  }, [value, size]);

  if (!dataUrl) {
    return <div className="qrPlaceholder" style={{ width: size, height: size }} />;
  }

  return (
    <div className="qrWrapper">
      <img src={dataUrl} alt="Redemption QR code" className="qrCode" width={size} height={size} />
    </div>
  );
}
