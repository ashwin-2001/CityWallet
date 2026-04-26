"use client";

import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import type { AIOfferContent, LocalEventSignal, NearbyOffer, Scenario, WeatherData } from "../../lib/city-wallet";
import CountdownRing from "../CountdownRing";

type Props = {
  scenario: Scenario;
  nearbyOffers: NearbyOffer[];
  activeNearbyOffer: NearbyOffer | null;
  activeLocalEvent: LocalEventSignal | null;
  locationStatus: "detecting" | "gps" | "fallback";
  aiOffer: AIOfferContent | null;
  aiLoading: boolean;
  weather: WeatherData | null;
  liveDistance?: string;
  nextOffer: Scenario;
  paid: boolean;
  onSelectOffer: (offerId: string) => void;
  onDecline: () => void;
  onOpen: () => void;
};

export default function TodayScreen({
  scenario,
  nearbyOffers,
  activeNearbyOffer,
  activeLocalEvent,
  locationStatus,
  aiOffer,
  aiLoading,
  weather,
  liveDistance,
  nextOffer,
  paid,
  onSelectOffer,
  onDecline,
  onOpen,
}: Props) {
  const merchantName = activeNearbyOffer?.name ?? scenario.merchant;
  const headline = aiOffer?.headline ?? scenario.headline;
  const offer = aiOffer?.offer ?? scenario.offer;
  const price = aiOffer?.price ?? scenario.price;
  const saving = aiOffer?.saving ?? scenario.saving;
  const original = aiOffer?.original ?? scenario.original;
  const expires = aiOffer?.expires ?? scenario.expires;
  const expiresMin = parseInt(expires) || 15;
  const temp = weather ? `${weather.temp}°C` : scenario.weather.split(",")[0];
  const feelsStr = weather ? ` feels ${weather.feels}°C` : "";
  const distance = activeNearbyOffer?.distance ?? liveDistance ?? scenario.distance;
  const payoneNearby = activeNearbyOffer?.payoneDensity.match(/\d+/)?.[0] ?? scenario.density.match(/\d+/)?.[0] ?? "18";
  const isLiveWeather = weather?.live ?? false;
  const isAiLive = !!aiOffer;
  const sourceLabel =
    locationStatus === "detecting" ? "Locating..." : locationStatus === "gps" ? "Live GPS" : "Demo area";
  const map = activeNearbyOffer?.map ?? scenario.map;
  const merchantImage = activeNearbyOffer?.imageUrl ?? cafeImageFor(merchantName);
  const visibleNearbyOffers = nearbyOffers.slice(0, 8);
  const discoveryLabel =
    locationStatus === "detecting"
      ? "Scanning nearby streets"
      : nearbyOffers[0]?.source === "osm"
        ? `${nearbyOffers.length} live places`
        : `${nearbyOffers.length} demo places`;
  const merchantImageStyle = {
    "--merchant-image": `url("${merchantImage}")`,
  } as CSSProperties;
  const personalLead = aiLoading
    ? `**Mia**, I am shaping a nearby recommendation around *${temp}*, ${distance}, and what is open now.`
    : `**Mia**, ${merchantName} feels like the right stop now: *${headline.toLowerCase()}*`;
  const personalBody = aiLoading
    ? `The offer is being written in plain language, with the useful details kept separate from the noise.`
    : `You are ${distance} away, the weather reads **${temp}${feelsStr ? `,${feelsStr}` : ""}**, and ${merchantName} has a short-window offer: **${offer}**.`;
  const personalNext = aiLoading
    ? `Give me a second and I will turn the live signals into one simple recommendation.`
    : `If it fits your moment, open it and use **${price}** before the next ${expiresMin} minutes pass.`;
  const supportingSignals = [
    isLiveWeather ? `live weather ${temp}` : `weather ${temp}`,
    `${distance} from you`,
    `${payoneNearby} nearby payments`,
    activeLocalEvent ? `${activeLocalEvent.category}: ${activeLocalEvent.title}` : "local pulse scanning",
  ];

  return (
    <div className="todayScreen">
      <motion.section
        className="ambientHero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="ambientGlow" />
        <div className="ambientHeader">
          <p>{sourceLabel}</p>
          <button aria-label="Voice input" className="voiceOrb">
            <span />
          </button>
        </div>
        <h1>Good timing,<br />Mia.</h1>
        <p className="ambientSubcopy">A nearby recommendation written for this exact moment.</p>
      </motion.section>

      <motion.section
        className="personalBriefCard"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.3 }}
      >
        <span className="briefKicker">Personal note</span>
        <h2>{renderInlineRichText(personalLead)}</h2>
        <div className="briefDivider" />
        <h3>Why this stands out</h3>
        <p>{renderInlineRichText(personalBody)}</p>
        <h3>What I would do next</h3>
        <p>{renderInlineRichText(personalNext)}</p>
        <div className="briefMetaRow">
          {supportingSignals.map((signal) => (
            <span key={signal}>{signal}</span>
          ))}
        </div>
      </motion.section>

      <div className="ambientLabelRow">
        <p className="sectionLabel ambientLabel">Best Context Match</p>
        {isAiLive && <span className="aiBadge">AI Live</span>}
      </div>

      <motion.button
        className="ambientOfferCard"
        style={merchantImageStyle}
        onClick={onOpen}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.175, 0.885, 0.32, 1.1] }}
        whileTap={{ scale: 0.985 }}
      >
        <div className="ambientOfferTop">
          <div>
            {aiLoading ? (
              <div className="aiShimmer">
                <div className="shimmerLine shimmerTitle" />
                <div className="shimmerLine shimmerDesc" />
              </div>
            ) : (
              <>
                <h3>{merchantName}</h3>
                <p>{headline}</p>
              </>
            )}
          </div>
        </div>
        <div className="ambientDealRow">
          <CountdownRing minutes={expiresMin} size={72} />
          <div className="ambientDealCopy">
            <strong>{aiLoading ? "Finding your offer" : offer}</strong>
            <span><s>{original}</s> · {saving}</span>
          </div>
          <b>{aiLoading ? "..." : price}</b>
        </div>
        <div className="matchDotRow">
          {(aiOffer?.contextDots ?? activeNearbyOffer?.contextDots ?? scenario.signals.map((signal) => signal.value))
            .slice(0, 3)
            .map((dot) => (
              <span key={dot}>{dot}</span>
            ))}
        </div>
        {paid && <span className="paidChip">Paid</span>}
      </motion.button>

      <button className="declineOfferButton" onClick={onDecline}>
        Not now · keep exploring
      </button>

      {(locationStatus === "detecting" || visibleNearbyOffers.length > 1) && (
        <motion.section
          className="nearbyOfferStack"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.3 }}
        >
          <div className="nearbyHeader">
            <div>
              <p className="sectionLabel">Live Location Explorer</p>
              <small>Cafes, restaurants, bakeries, markets, and useful local stops.</small>
            </div>
            <span>{discoveryLabel}</span>
          </div>
          {locationStatus === "detecting" && visibleNearbyOffers.length === 0 && (
            <div className="nearbyScanning">
              <span />
              <p>Asking the city what is around you...</p>
            </div>
          )}
          {visibleNearbyOffers.map((nearby) => (
            <button
              key={nearby.id}
              className={`nearbyOfferCard${nearby.id === activeNearbyOffer?.id ? " active" : ""}`}
              style={{ "--merchant-thumb": `url("${nearby.imageUrl}")` } as CSSProperties}
              onClick={() => onSelectOffer(nearby.id)}
            >
              <div>
                <strong>{nearby.name}</strong>
                <span>{nearby.category} · {nearby.headline}</span>
              </div>
              <div>
                <b>{nearby.distance}</b>
                <span>{nearby.payoneDensity}</span>
              </div>
            </button>
          ))}
        </motion.section>
      )}

      <motion.section
        className="ambientMapCard"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18, duration: 0.3 }}
      >
        <div className="mapFrame">
          <iframe
            title={`${merchantName} map`}
            src={map.embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <div className="ambientMapControls">
          <span>+</span>
          <span>-</span>
        </div>
        <div className="ambientMapOverlay">
          <div>
            <h3>{map.label}</h3>
            <span>{distance} · {map.address}</span>
          </div>
        </div>
      </motion.section>

      {/* AI emotional copy */}
      {aiOffer?.emotionalCopy && !aiLoading && (
        <motion.p
          className="emotionalCopy"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.4 }}
        >
          {aiOffer.emotionalCopy}
        </motion.p>
      )}
      <p className="upNextText">Next scenario: {nextOffer.merchant} · {nextOffer.distance}</p>
    </div>
  );
}

function renderInlineRichText(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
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
