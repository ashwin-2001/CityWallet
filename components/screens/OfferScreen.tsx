"use client";

import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import type { AIOfferContent, LocalEventSignal, NearbyOffer, Scenario, WeatherData } from "../../lib/city-wallet";
import CountdownRing from "../CountdownRing";

type Props = {
  scenario: Scenario;
  activeNearbyOffer: NearbyOffer | null;
  activeLocalEvent: LocalEventSignal | null;
  aiOffer: AIOfferContent | null;
  token: string;
  liveDistance?: string;
  weather: WeatherData | null;
  onBack: () => void;
  onWhy: () => void;
  onPay: () => void;
  onDecline: () => void;
};

export default function OfferScreen({ scenario, activeNearbyOffer, activeLocalEvent, aiOffer, token, liveDistance, weather, onBack, onWhy, onPay, onDecline }: Props) {
  const merchantName = activeNearbyOffer?.name ?? scenario.merchant;
  const map = activeNearbyOffer?.map ?? scenario.map;
  const offer = aiOffer?.offer ?? scenario.offer;
  const price = aiOffer?.price ?? scenario.price;
  const original = aiOffer?.original ?? scenario.original;
  const saving = aiOffer?.saving ?? scenario.saving;
  const emotionalCopy = aiOffer?.emotionalCopy ?? null;
  const expires = parseInt(aiOffer?.expires ?? scenario.expires) || 15;
  const nearbyCount = activeNearbyOffer?.payoneDensity.match(/\d+/)?.[0] ?? scenario.density.match(/\d+/)?.[0] ?? "18";
  const distance = activeNearbyOffer?.distance ?? liveDistance ?? scenario.distance;
  const tempStr = weather ? `${weather.temp}°C` : "4°C";
  const isAiLive = !!aiOffer;
  const merchantImage = activeNearbyOffer?.imageUrl ?? cafeImageFor(merchantName);
  const merchantImageStyle = {
    "--merchant-image": `url("${merchantImage}")`,
  } as CSSProperties;

  return (
    <div className="offerDetail" data-token={token}>
      <motion.section
        className="merchantHero"
        style={merchantImageStyle}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="merchantHeroChrome">
          <button onClick={onBack} aria-label="Back to Today">
            <img src="/icons/chevron-left.svg" className="headerIcon" alt="" aria-hidden />
          </button>
          <div>
            <button onClick={onWhy} aria-label="Why this offer?">
              <img src="/icons/shield.svg" className="headerIcon" alt="" aria-hidden />
            </button>
            <a href={map.directionsUrl} target="_blank" rel="noreferrer" aria-label="Open map">
              <img src="/icons/nav-arrow.svg" className="headerIcon" alt="" aria-hidden />
            </a>
          </div>
        </div>

        <div className="merchantHeroCopy">
          <h2>{merchantName}</h2>
          <p>{distance} · {map.address.split(",")[0]}</p>
        </div>
      </motion.section>

      <section className="merchantContextRow">
        <div>
          <strong>{tempStr}</strong>
          <span>Feels chilly</span>
        </div>
        <div>
          <strong>{scenario.time.split(" ")[1] ?? scenario.time}</strong>
          <span>Good time</span>
        </div>
        <div>
          <strong>{nearbyCount}</strong>
          <span>Payone nearby</span>
        </div>
        <div>
          <strong>{activeLocalEvent?.category ?? "Pulse"}</strong>
          <span>{activeLocalEvent?.distance ?? "local"}</span>
        </div>
      </section>

      <p className="merchantNudge">
        {emotionalCopy ?? "Your cozy spot for today's cold lunch break. Save more with Payone."}
        {isAiLive && <span className="merchantAiBadge"> · AI Live</span>}
      </p>

      {(aiOffer?.whyBullets ?? activeNearbyOffer?.contextDots) && (
        <section className="offerWhyMini">
          {(aiOffer?.whyBullets ?? activeNearbyOffer?.contextDots ?? []).slice(0, 3).map((reason) => (
            <span key={reason}>{reason}</span>
          ))}
        </section>
      )}

      <motion.section
        className="merchantDealCard"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.3 }}
      >
        <div className="merchantDealSummary">
          <CountdownRing minutes={expires} size={64} />
          <div>
            <strong>{offer}</strong>
            <span><s>{original}</s> · {saving}</span>
          </div>
          <b>{price}</b>
        </div>
        <button className="primaryAction" onClick={onPay}>Pay Now</button>
        <button className="whyButton" onClick={onDecline}>Not now</button>
        <a href={map.directionsUrl} target="_blank" rel="noreferrer">
          View on Map
        </a>
      </motion.section>
    </div>
  );
}

const CAFE_PHOTOS = [
  "photo-1554118811-1e0d58224f24",
  "photo-1559925393-8be0ec4767c8",
  "photo-1501339847302-ac426a4a7cbb",
  "photo-1495474472287-4d71bcdd2085",
  "photo-1445116572660-236099ec97a0",
];

function cafeImageFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  const id = CAFE_PHOTOS[Math.abs(h) % CAFE_PHOTOS.length];
  return `https://images.unsplash.com/${id}?w=900&h=700&fit=crop&q=80`;
}
