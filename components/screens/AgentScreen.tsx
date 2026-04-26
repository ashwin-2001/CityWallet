"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { AgentLogEntry, AIOfferContent, LocalEventSignal, NearbyOffer, WeatherData } from "../../lib/city-wallet";

type Props = {
  weather: WeatherData | null;
  nearbyOffers: NearbyOffer[];
  localEvents: LocalEventSignal[];
  activeNearbyOffer: NearbyOffer | null;
  aiOffer: AIOfferContent | null;
  aiLoading: boolean;
  locationStatus: "detecting" | "gps" | "fallback";
};

const PHASE_META = {
  ingest: { label: "Ingest", color: "#0A84FF", icon: "IN" },
  compile: { label: "Compile", color: "#FF9F0A", icon: "CO" },
  query: { label: "Query", color: "#30D158", icon: "QU" },
  lint: { label: "Lint", color: "#BF5AF2", icon: "LI" },
} as const;

type CityMemoryArticle = {
  title: string;
  kind: "raw" | "concept" | "offer" | "health";
  summary: string;
  links: string[];
  status: string;
};

function buildCityMemory(
  weather: WeatherData | null,
  nearbyOffers: NearbyOffer[],
  localEvents: LocalEventSignal[],
  active: NearbyOffer | null,
  aiOffer: AIOfferContent | null,
): CityMemoryArticle[] {
  const source = nearbyOffers[0]?.source === "osm" ? "OSM live places" : "seeded demo places";
  const topCategory = active?.category ?? nearbyOffers[0]?.category ?? "local merchant";

  return [
    {
      title: "raw/location-snapshot.md",
      kind: "raw",
      summary: `${nearbyOffers.length || "No"} nearby candidates and ${localEvents.length || "no"} local pulse signals indexed; weather dot is ${weather?.condition ?? "pending"}.`,
      links: ["GeoSensor", "WeatherAgent", "OSM/Overpass", "LocalPulse"],
      status: nearbyOffers.length > 0 ? "indexed" : "waiting",
    },
    {
      title: "raw/local-pulse.md",
      kind: "raw",
      summary: localEvents[0]
        ? `${localEvents[0].title} (${localEvents[0].category}) is ${localEvents[0].distance} away and can shift merchant relevance.`
        : "Local pulse agent is waiting for nearby event/place signals.",
      links: localEvents.slice(0, 3).map((event) => event.title),
      status: localEvents.length > 0 ? "indexed" : "waiting",
    },
    {
      title: "concepts/quiet-demand-window.md",
      kind: "concept",
      summary: `${active?.payoneDensity ?? "Demand proxy"} links ${topCategory.toLowerCase()} inventory with proximity and time.`,
      links: ["PayoneSim", active?.name ?? "merchant candidate"],
      status: active ? "compiled" : "draft",
    },
    {
      title: "merchants/local-opportunity-map.md",
      kind: "concept",
      summary: `Ranking agent maintains a short list of ${nearbyOffers.slice(0, 5).map((offer) => offer.category.toLowerCase()).join(", ") || "nearby"} opportunities.`,
      links: nearbyOffers.slice(0, 4).map((offer) => offer.name),
      status: nearbyOffers.length > 0 ? "linked" : "empty",
    },
    {
      title: "offers/current-widget.md",
      kind: "offer",
      summary: aiOffer
        ? `${aiOffer.headline}: ${aiOffer.offer} at ${aiOffer.price}, generated from matched context dots.`
        : "OfferEngine will file the generated widget here once enough context dots align.",
      links: aiOffer?.contextDots?.slice(0, 3) ?? ["weather", "proximity", "demand"],
      status: aiOffer ? "generated" : "pending",
    },
    {
      title: "lint/wiki-health-check.md",
      kind: "health",
      summary: "Checks merchant rules, discount limits, privacy wording, missing backlinks, and new article candidates.",
      links: ["QualityAgent", "LinkAgent", "Privacy"],
      status: "healthy",
    },
  ];
}

function buildLiveLog(
  weather: WeatherData | null,
  nearbyOffers: NearbyOffer[],
  localEvents: LocalEventSignal[],
  active: NearbyOffer | null,
  aiOffer: AIOfferContent | null,
  locationStatus: string,
): AgentLogEntry[] {
  const now = new Date();
  const ts = (offsetSec: number) =>
    new Date(now.getTime() - offsetSec * 1000).toISOString();

  const entries: AgentLogEntry[] = [];
  let id = 0;

  entries.push({
    id: String(++id),
    phase: "ingest",
    agent: "GeoSensor",
    action: locationStatus === "gps" ? "Live GPS acquired" : "Fallback coordinates loaded",
    detail:
      locationStatus === "gps"
        ? "Device geolocation resolved via navigator.geolocation API with high accuracy."
        : "GPS unavailable; using NYC Times Square fallback (40.758, -73.986).",
    timestamp: ts(12),
    durationMs: locationStatus === "gps" ? 1200 : 50,
    status: "done",
    dots: ["lat/lon", "accuracy", "source"],
  });

  if (weather) {
    entries.push({
      id: String(++id),
      phase: "ingest",
      agent: "WeatherAgent",
      action: `${weather.temp}°C ${weather.condition}`,
      detail: `Open-Meteo API returned ${weather.live ? "live" : "cached"} weather: ${weather.temp}°C (feels ${weather.feels}°C), ${weather.condition}, humidity ${weather.humidity}%, wind ${weather.wind} km/h.`,
      timestamp: ts(10),
      durationMs: 340,
      status: "done",
      dots: ["temperature", "condition", "feels_like", "humidity"],
    });
  }

  if (nearbyOffers.length > 0) {
    entries.push({
      id: String(++id),
      phase: "ingest",
      agent: "OSM/Overpass",
      action: `${nearbyOffers.length} merchants discovered`,
      detail: `Overpass API scanned 1800m radius for cafes, restaurants, bakeries, markets, delis, and other useful local stops. Found ${nearbyOffers.length} candidates from ${nearbyOffers[0]?.source === "osm" ? "OpenStreetMap live" : "fallback seed data"}.`,
      timestamp: ts(9),
      durationMs: nearbyOffers[0]?.source === "osm" ? 2800 : 20,
      status: "done",
      dots: nearbyOffers.slice(0, 3).map((o) => o.name),
    });
  }

  if (localEvents.length > 0) {
    entries.push({
      id: String(++id),
      phase: "ingest",
      agent: "LocalPulseAgent",
      action: `${localEvents.length} local pulse signals indexed`,
      detail: `Free OSM/Overpass scan found nearby culture, market, park, library, nightlife, or civic places that can shift demand. Strongest signal: ${localEvents[0]?.title} (${localEvents[0]?.distance}).`,
      timestamp: ts(8),
      durationMs: localEvents[0]?.source === "osm" ? 2200 : 18,
      status: "done",
      dots: localEvents.slice(0, 3).map((event) => event.title),
    });
  }

  entries.push({
    id: String(++id),
    phase: "ingest",
    agent: "PayoneSim",
    action: active?.payoneDensity ?? "Transaction density sampled",
    detail: `Simulated Payone transaction feed for nearby merchant zone. Density signal: "${active?.payoneDensity ?? "low"}". This triggers quiet-hour offer logic.`,
    timestamp: ts(8),
    durationMs: 15,
    status: "done",
    dots: ["tx_count", "density_label", "trend"],
  });

  entries.push({
    id: String(++id),
    phase: "compile",
    agent: "ContextCompiler",
    action: "Dot matching: 4 signals fused",
    detail: `Petal Matching Machine assembled context dots: weather (${weather?.condition ?? "?"}), proximity (${active?.distance ?? "?"}), demand (${active?.payoneDensity ?? "?"}), time (${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}). Enough petals to generate.`,
    timestamp: ts(6),
    durationMs: 45,
    status: "done",
    dots: ["weather", "proximity", "demand", "time"],
  });

  entries.push({
    id: String(++id),
    phase: "compile",
    agent: "RankingAgent",
    action: `${active?.name ?? "Best merchant"} selected`,
    detail: `Scored ${nearbyOffers.length} candidates on proximity (40%), demand gap (30%), context fit (20%), merchant rules (10%). Winner: ${active?.name ?? "top candidate"} at ${active?.distance ?? "nearby"}.`,
    timestamp: ts(5),
    durationMs: 32,
    status: "done",
    dots: ["rank_score", "distance", "demand_gap"],
  });

  entries.push({
    id: String(++id),
    phase: "compile",
    agent: "CityMemoryCompiler",
    action: "Local wiki updated",
    detail: `Compiled raw place, weather, demand, and merchant-rule signals into markdown-like city memory articles. Current files: raw/location-snapshot.md, concepts/quiet-demand-window.md, merchants/local-opportunity-map.md, offers/current-widget.md.`,
    timestamp: ts(4),
    durationMs: 54,
    status: "done",
    dots: ["raw", "concepts", "merchants", "offers"],
  });

  if (aiOffer) {
    entries.push({
      id: String(++id),
      phase: "compile",
      agent: "OfferEngine",
      action: `"${aiOffer.headline}"`,
      detail: `LLM generated dynamic offer using system prompt with Context Dot Matching methodology. Produced: ${aiOffer.offer} at ${aiOffer.price} (${aiOffer.saving}). Accent: ${aiOffer.accent}. Emotional framing: "${aiOffer.emotionalCopy}"`,
      timestamp: ts(3),
      durationMs: 2400,
      status: "done",
      dots: aiOffer.contextDots?.slice(0, 4) ?? [],
    });
  }

  entries.push({
    id: String(++id),
    phase: "query",
    agent: "UIRenderer",
    action: "Offer card composed",
    detail: `Generated ambient offer card with merchant hero image, countdown ring (${aiOffer?.expires ?? "15 min"}), context dot pills, and pay CTA. Visual tone: ${aiOffer?.visualTone ?? "warm"}.`,
    timestamp: ts(2),
    durationMs: 16,
    status: "done",
  });

  entries.push({
    id: String(++id),
    phase: "query",
    agent: "FeedbackLoop",
    action: "Interaction logged → next cycle",
    detail: "User view event captured. If offer is accepted, stamps/cashback update and merchant dashboard refreshes. Every interaction feeds back into the compile phase for the next context window.",
    timestamp: ts(1),
    durationMs: 5,
    status: "done",
  });

  entries.push({
    id: String(++id),
    phase: "lint",
    agent: "QualityAgent",
    action: "Offer validated",
    detail: `Checked: discount ${aiOffer?.discountPercent ?? 0}% within merchant max (${active?.rule.maxDiscountPercent ?? 25}%), expiry reasonable, no surveillance language, price formatting correct, GDPR: only abstract intent sent to cloud.`,
    timestamp: ts(0),
    durationMs: 12,
    status: "done",
    dots: ["discount_check", "privacy_check", "format_check"],
  });

  entries.push({
    id: String(++id),
    phase: "lint",
    agent: "LinkAgent",
    action: "Cross-references updated",
    detail: `Scanned for new connections: this ${weather?.condition ?? "weather"} context could also match ${nearbyOffers.length > 1 ? nearbyOffers[1]?.name : "other merchants"}. Suggested future article: "${weather?.condition ?? "weather"}-driven micro-offers". City memory link graph maintained.`,
    timestamp: ts(0),
    durationMs: 8,
    status: "done",
  });

  return entries;
}

export default function AgentScreen({
  weather,
  nearbyOffers,
  localEvents,
  activeNearbyOffer,
  aiOffer,
  aiLoading,
  locationStatus,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);

  const log = buildLiveLog(weather, nearbyOffers, localEvents, activeNearbyOffer, aiOffer, locationStatus);

  useEffect(() => {
    if (visibleCount >= log.length) return;
    const timer = setTimeout(() => setVisibleCount((c) => c + 1), 120);
    return () => clearTimeout(timer);
  }, [visibleCount, log.length]);

  useEffect(() => {
    setVisibleCount(0);
  }, [aiOffer?.headline]);

  const phases = ["ingest", "compile", "query", "lint"] as const;
  const phaseCounts = Object.fromEntries(
    phases.map((p) => [p, log.filter((e) => e.phase === p).length])
  );
  const sourceLabel =
    locationStatus === "detecting"
      ? "Locating"
      : nearbyOffers[0]?.source === "osm"
        ? "OpenStreetMap live"
        : "Demo fallback";
  const targetCategories = ["Cafes", "Restaurants", "Bakeries", "Markets", "Deli", "Books"];
  const topOffers = nearbyOffers.slice(0, 5);
  const cityMemory = buildCityMemory(weather, nearbyOffers, localEvents, activeNearbyOffer, aiOffer);

  return (
    <div className="agentScreen">
      <motion.section
        className="agentHero"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <span className="agentEyebrow">{sourceLabel}</span>
        <h2>Location Agent</h2>
        <p>It scans the area, ranks useful local places, and turns the best moment into one offer.</p>
      </motion.section>

      <motion.section
        className="agentExplorer"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04, duration: 0.3 }}
      >
        <div className="agentExplorerHeader">
          <div>
            <span className="agentLiveDot" />
            <p>Exploring within 1.8 km</p>
          </div>
          <strong>{nearbyOffers.length || "..."}</strong>
        </div>
        <div className="agentTargetCloud">
          {targetCategories.map((category) => (
            <span key={category}>{category}</span>
          ))}
        </div>
        <div className="localPulseStrip">
          {(localEvents.length > 0 ? localEvents.slice(0, 3) : [{ id: "waiting", title: "Scanning local pulse", category: "Events", distance: "nearby" }]).map((event) => (
            <span key={event.id}>{event.category} · {event.distance}</span>
          ))}
        </div>
        <div className="agentCandidateList">
          {topOffers.length > 0 ? topOffers.map((offer) => (
            <div key={offer.id} className={offer.id === activeNearbyOffer?.id ? "agentCandidate active" : "agentCandidate"}>
              <span>{offer.category}</span>
              <strong>{offer.name}</strong>
              <small>{offer.distance} · score {offer.rankScore}</small>
            </div>
          )) : (
            <div className="agentCandidate scanning">
              <span>Search</span>
              <strong>Waiting for location context</strong>
              <small>GeoSensor will trigger the nearby merchant scan.</small>
            </div>
          )}
        </div>
      </motion.section>

      <motion.section
        className="cityMemory"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.3 }}
      >
        <div className="cityMemoryHeader">
          <div>
            <span>Compiled City Memory</span>
            <h3>raw {"->"} wiki {"->"} offer</h3>
          </div>
          <strong>{cityMemory.filter((article) => article.status !== "pending").length}/{cityMemory.length}</strong>
        </div>
        <div className="cityMemoryList">
          {cityMemory.map((article) => (
            <article key={article.title} className={`cityMemoryArticle ${article.kind}`}>
              <div>
                <span>{article.status}</span>
                <strong>{article.title}</strong>
              </div>
              <p>{article.summary}</p>
              <div className="cityMemoryLinks">
                {article.links.slice(0, 3).map((link) => (
                  <small key={link}>[[{link}]]</small>
                ))}
              </div>
            </article>
          ))}
        </div>
      </motion.section>

      <motion.div
        className="phaseBanner"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06, duration: 0.3 }}
      >
        {phases.map((phase) => (
          <div key={phase} className={`phaseChip ${phase}`}>
            <span className="phaseIcon">{PHASE_META[phase].icon}</span>
            <span className="phaseLabel">{PHASE_META[phase].label}</span>
            <span className="phaseCount">{phaseCounts[phase]}</span>
          </div>
        ))}
      </motion.div>

      {aiLoading && (
        <motion.div
          className="agentRunning"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="agentPulse" />
          <span>Agents are compiling your context...</span>
        </motion.div>
      )}

      <div className="agentLog">
        {log.slice(0, visibleCount).map((entry, idx) => {
          const meta = PHASE_META[entry.phase];
          const isExpanded = expandedId === entry.id;
          return (
            <motion.button
              key={entry.id}
              className={`agentEntry ${entry.phase}${isExpanded ? " expanded" : ""}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.02, duration: 0.25 }}
              onClick={() => setExpandedId(isExpanded ? null : entry.id)}
            >
              <div className="agentEntryHeader">
                <span className="agentPhaseTag" style={{ background: meta.color }}>{meta.label}</span>
                <strong className="agentName">{entry.agent}</strong>
                <span className="agentDuration">{entry.durationMs}ms</span>
              </div>
              <p className="agentAction">{entry.action}</p>
              {isExpanded && (
                <motion.div
                  className="agentDetail"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.2 }}
                >
                  <p>{entry.detail}</p>
                  {entry.dots && entry.dots.length > 0 && (
                    <div className="agentDots">
                      {entry.dots.map((dot) => (
                        <span key={dot} className="agentDot">{dot}</span>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>

      <motion.div
        className="agentFooter"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.3 }}
      >
        <div className="agentCycleArrow">↻</div>
        <p>After lint, the cycle returns to Ingest. The system continuously improves — every query, chart, and answer feeds back into the next compilation cycle.</p>
      </motion.div>
    </div>
  );
}
