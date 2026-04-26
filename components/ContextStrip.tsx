"use client";

import { useEffect, useState } from "react";
import type { NearbyOffer, Scenario, WeatherData } from "../lib/city-wallet";

type Props = {
  scenario: Scenario;
  activeNearbyOffer: NearbyOffer | null;
  weather: WeatherData | null;
  syncing: boolean;
};

export default function ContextStrip({ scenario, activeNearbyOffer, weather, syncing }: Props) {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const tempStr = weather ? `${weather.temp}°C` : "--°C";
  const timeStr = time.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const density = activeNearbyOffer?.payoneDensity ?? scenario.density;
  const isDensityHot = density.toLowerCase().includes("low") ||
    density.toLowerCase().includes("quiet") ||
    density.toLowerCase().includes("down");

  const pills: { label: string; value: string; hot?: boolean }[] = [
    { label: "Temp", value: weather?.live ? `${tempStr} live` : tempStr },
    { label: "Near", value: activeNearbyOffer?.distance ?? scenario.distance },
    { label: "Time", value: timeStr },
    { label: "Payone", value: density.split(" ").slice(0, 3).join(" "), hot: isDensityHot },
  ];

  return (
    <div className={`contextStrip${syncing ? " syncing" : ""}`}>
      {pills.map((p, i) => (
        <span key={i} className={`ctxPill${p.hot ? " hot" : ""}`}>
          <span className="ctxIcon">{p.label}</span>
          <span className="ctxVal">{p.value}</span>
        </span>
      ))}
    </div>
  );
}
