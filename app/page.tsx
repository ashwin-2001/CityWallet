"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  createCityWalletSnapshot,
  createOfferToken,
  getMerchantSummary,
  redeemOffer,
  type AIOfferContent,
  type CityWalletSnapshot,
  type LocalEventSignal,
  type MerchantSummary,
  type NearbyOffer,
  type RedemptionResult,
  type ScenarioId,
  type Screen,
  type WeatherData,
} from "../lib/city-wallet";
import { cityContextConfig } from "../lib/context-config";

import TodayScreen from "../components/screens/TodayScreen";
import OfferScreen from "../components/screens/OfferScreen";
import PayScreen from "../components/screens/PayScreen";
import WhyScreen from "../components/screens/WhyScreen";
import PrivacyScreen from "../components/screens/PrivacyScreen";
import StampsScreen from "../components/screens/StampsScreen";
import MeScreen from "../components/screens/MeScreen";
import MerchantScreen from "../components/screens/MerchantScreen";
import AgentScreen from "../components/screens/AgentScreen";
import ContextStrip from "../components/ContextStrip";
import BottomNav from "../components/BottomNav";
import { formatDistance, getUserCoords, haversineMetres, type UserCoords } from "../lib/geo";

const SCREEN_TITLES: Record<Screen, string> = {
  today: "Today",
  offer: "Offer",
  why: "Why This?",
  pay: "Pay",
  privacy: "Privacy",
  stamps: "Stamps",
  me: "Mia",
  merchant: "Merchant",
  agent: "Live Pipeline",
};

const slideVariants = {
  enter: { opacity: 0, x: 28 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -28 },
};

const FALLBACK_COORDS: UserCoords = { lat: 40.758, lon: -73.9855, accuracy: 0 };

export default function Home() {
  const [screen, setScreen] = useState<Screen>("today");
  const [scenarioId, setScenarioId] = useState<ScenarioId>("cold");
  const [snapshot, setSnapshot] = useState<CityWalletSnapshot>(() =>
    createCityWalletSnapshot("cold")
  );
  const [offerToken, setOfferToken] = useState(() => createOfferToken("cold"));
  const [redemption, setRedemption] = useState<RedemptionResult | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [paid, setPaid] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [redemptions, setRedemptions] = useState(2);
  const [declines, setDeclines] = useState(0);
  const [aiOffer, setAiOffer] = useState<AIOfferContent | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [userCoords, setUserCoords] = useState<UserCoords | null>(null);
  const [locationStatus, setLocationStatus] = useState<"detecting" | "gps" | "fallback">("detecting");
  const [nearbyOffers, setNearbyOffers] = useState<NearbyOffer[]>([]);
  const [localEvents, setLocalEvents] = useState<LocalEventSignal[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [liveDistances, setLiveDistances] = useState<Record<string, string>>({});
  const [merchantSummary, setMerchantSummary] = useState<MerchantSummary>(() =>
    getMerchantSummary(2, 0)
  );
  const latestLocationRef = useRef<{ coords: UserCoords; status: "gps" | "fallback" }>({
    coords: FALLBACK_COORDS,
    status: "fallback",
  });

  const scenario = snapshot.activeScenario;
  const scenarios = snapshot.scenarios;
  const stamps = snapshot.stamps;
  const activeNearbyOffer =
    nearbyOffers.find((offer) => offer.id === selectedOfferId) ?? nearbyOffers[0] ?? null;
  const activeLocalEvent = localEvents[0] ?? null;

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1800);
    return () => window.clearTimeout(splashTimer);
  }, []);

  // Get real device location, then keep hydrating live weather and nearby merchant context.
  useEffect(() => {
    let active = true;
    let refreshTimer: ReturnType<typeof setInterval> | null = null;

    async function hydrateLocationContext(coords: UserCoords, status: "gps" | "fallback") {
      if (!active) return;
      setIsSyncing(true);
      setUserCoords(coords);
      setLocationStatus(status);
      latestLocationRef.current = { coords, status };

      try {
        const weatherRes = await fetch(`/api/weather?lat=${coords.lat}&lon=${coords.lon}`);
        const nextWeather = (await weatherRes.json()) as WeatherData;
        if (!active) return;
        setWeather(nextWeather);

        const nearbyParams = new URLSearchParams({
          lat: String(coords.lat),
          lon: String(coords.lon),
          weather: nextWeather.condition,
          time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          radius: String(cityContextConfig.offerSearchRadiusMeters),
          limit: String(cityContextConfig.offerLimit),
        });
        const localPulseParams = new URLSearchParams({
          lat: String(coords.lat),
          lon: String(coords.lon),
          radius: String(cityContextConfig.localPulseRadiusMeters),
          limit: String(cityContextConfig.localPulseLimit),
        });
        const [nearbyRes, localPulseRes] = await Promise.all([
          fetch(`/api/nearby-offers?${nearbyParams.toString()}`),
          fetch(`/api/local-events?${localPulseParams.toString()}`),
        ]);
        const nearbyData = (await nearbyRes.json()) as { offers?: NearbyOffer[] };
        const localPulseData = (await localPulseRes.json()) as { events?: LocalEventSignal[] };
        if (!active) return;

        const offers = nearbyData.offers ?? [];
        setLocalEvents(localPulseData.events ?? []);
        setNearbyOffers(offers);
        setSelectedOfferId((current) =>
          current && offers.some((offer) => offer.id === current) ? current : offers[0]?.id ?? null
        );

        const distances: Record<string, string> = {};
        for (const sc of scenarios) {
          const metres = haversineMetres(coords.lat, coords.lon, sc.map.lat, sc.map.lng);
          distances[sc.id] = formatDistance(metres);
        }
        setLiveDistances(distances);
      } finally {
        if (active) setIsSyncing(false);
      }
    }

    async function exploreCurrentArea(previousCoords?: UserCoords, previousStatus?: "gps" | "fallback") {
      try {
        const coords = await getUserCoords();
        await hydrateLocationContext(coords, "gps");
      } catch {
        try {
          await hydrateLocationContext(previousCoords ?? FALLBACK_COORDS, previousStatus ?? "fallback");
        } catch {
          if (!active) return;
          setLocationStatus(previousStatus ?? "fallback");
          setIsSyncing(false);
        }
      }
    }

    exploreCurrentArea()
      .then(() => {
        refreshTimer = setInterval(() => {
          void exploreCurrentArea(latestLocationRef.current.coords, latestLocationRef.current.status);
        }, cityContextConfig.refreshIntervalMs);
      })
      .catch(() => {
        if (!active) return;
        setLocationStatus("fallback");
        setNearbyOffers([]);
      });

    return () => {
      active = false;
      if (refreshTimer) clearInterval(refreshTimer);
    };
  }, []);

  // Load scenario metadata and redemption token.
  useEffect(() => {
    let active = true;
    setIsSyncing(true);

    async function loadScenario() {
      try {
        const [contextRes, offerRes] = await Promise.all([
          fetch(`/api/context?scenarioId=${scenarioId}`),
          fetch(`/api/offers/${scenarioId}`),
        ]);
        if (!contextRes.ok || !offerRes.ok) throw new Error("API unavailable");

        const nextSnapshot = (await contextRes.json()) as CityWalletSnapshot;
        const offerPayload = (await offerRes.json()) as { token?: string };
        if (!active) return;

        setSnapshot(nextSnapshot);
        setOfferToken(
          offerPayload.token ?? createOfferToken(nextSnapshot.activeScenario.id)
        );

      } catch {
        if (!active) return;
        const fallback = createCityWalletSnapshot(scenarioId);
        setSnapshot(fallback);
        setOfferToken(createOfferToken(fallback.activeScenario.id));
      } finally {
        if (active) {
          setIsSyncing(false);
        }
      }
    }

    loadScenario();
    return () => {
      active = false;
    };
  }, [scenarioId]);

  // Generate a dynamic offer only after location, weather, and nearby context have settled.
  useEffect(() => {
    if (locationStatus === "detecting" || !weather || nearbyOffers.length === 0) return;

    let active = true;
    const selected = activeNearbyOffer;
    const currentWeather = weather;
    const liveDistance = selected?.distance ?? liveDistances[scenario.id] ?? scenario.distance;

    async function generateOffer() {
      setAiLoading(true);
      setAiOffer(null);
      try {
        const aiRes = await fetch("/api/generate-offer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            weather: currentWeather.condition,
            temp: currentWeather.temp,
            feels: currentWeather.feels,
            time: scenario.time,
            place: currentWeather.city || scenario.place,
            merchantName: selected?.name ?? scenario.merchant,
            distance: liveDistance,
            density: selected?.payoneDensity ?? scenario.density,
            event: activeLocalEvent?.urgency ?? selected?.urgencyReason ?? scenario.event,
            intent: selected ? `context-dot-match-${selected.visualTone}` : scenario.intent,
            rule: selected?.rule ?? scenario.rule,
            userLat: userCoords?.lat,
            userLon: userCoords?.lon,
            locationLabel: locationStatus === "gps" ? "live GPS area" : "demo fallback area",
            nearbyOffers,
            activeOffer: selected ?? undefined,
            localEvent: activeLocalEvent,
            localEvents,
          }),
        });

        const aiData = (await aiRes.json()) as AIOfferContent & { ok?: boolean };
        if (active && aiData) setAiOffer(aiData);
      } catch {
        if (active) setAiOffer(null);
      } finally {
        if (active) setAiLoading(false);
      }
    }

    generateOffer();
    return () => {
      active = false;
    };
  }, [scenario, weather, userCoords, locationStatus, nearbyOffers, activeNearbyOffer, liveDistances, activeLocalEvent, localEvents]);

  // Keep merchant summary fresh
  useEffect(() => {
    fetch(`/api/merchant?redemptions=${redemptions}&declines=${declines}`)
      .then((r) => r.json())
      .then((d) => setMerchantSummary(d as MerchantSummary))
      .catch(() => setMerchantSummary(getMerchantSummary(redemptions, declines)));
  }, [redemptions, declines]);

  function selectScenario(id: ScenarioId) {
    setScenarioId(id);
    setPaid(false);
    setRedemption(null);
    setScreen("today");
    setTrayOpen(false);
  }

  async function completePay() {
    try {
      const response = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: scenario.id, token: offerToken }),
      });
      const result = (await response.json()) as RedemptionResult;
      if (!response.ok || !result.ok) {
        setRedemption(result);
        return;
      }
      setPaid(true);
      setRedemption(result);
      setRedemptions((v) => v + 1);
    } catch {
      const fallback = redeemOffer(scenario.id, offerToken);
      setPaid(fallback.ok);
      setRedemption(fallback);
      if (fallback.ok) setRedemptions((v) => v + 1);
    }
  }

  function declineActiveOffer() {
    setDeclines((v) => v + 1);
    setAiOffer(null);
    setPaid(false);
    setRedemption(null);
    if (nearbyOffers.length <= 1) return;
    const currentIndex = nearbyOffers.findIndex((offer) => offer.id === activeNearbyOffer?.id);
    const next = nearbyOffers[(currentIndex + 1 + nearbyOffers.length) % nearbyOffers.length];
    setSelectedOfferId(next?.id ?? nearbyOffers[0]?.id ?? null);
  }

  return (
    <main className="shell">
      {/* Pitch rail — desktop only */}
      <aside className="pitchRail">
        <p className="logo">CITY WALLET <span>·</span></p>
        <h1>Proactive. Personal. Private.</h1>
        <p>{snapshot.challenge.promise}</p>
        <div className="railCard">
          <strong>DSV Signal</strong>
          <span>{scenario.density}</span>
        </div>
        <div className="railCard">
          <strong>Scenario</strong>
          <span>{scenario.name}</span>
        </div>
        {aiOffer && (
          <div className="railCard aiCard">
            <strong>AI Generated</strong>
            <span>{aiOffer.headline}</span>
          </div>
        )}
        <div className="railCard agentCard">
          <strong>Live Pipeline</strong>
          <span>4-phase: Ingest → Compile → Query → Lint</span>
        </div>
      </aside>

      <section className="deviceWrap">
        <div className="device">
          <AnimatePresence>
            {showSplash && (
              <motion.div
                className="splashScreen"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
              >
                <motion.div
                  className="splashMark"
                  initial={{ scale: 0.84, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.42, ease: [0.175, 0.885, 0.32, 1.1] }}
                >
                  <span />
                </motion.div>
                <motion.div
                  className="splashCopy"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18, duration: 0.34 }}
                >
                  <p>City Wallet</p>
                  <h1>Writing your city moment.</h1>
                  <span>Weather, distance, and local signals are becoming one clear recommendation.</span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status Bar */}
          <div className="statusBar">
            <span>
              {new Date().toLocaleTimeString("de-DE", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <span className="statusIcons">
              <img src="/icons/signal.svg" className="statusIcon" alt="" aria-hidden />
              <img src="/icons/battery.svg" className="statusIcon batteryIcon" alt="" aria-hidden />
            </span>
          </div>

          {screen !== "today" && screen !== "offer" && (
            <>
              {/* App Header */}
              <header className="appHeader">
                <button
                  className="backButton"
                  onClick={() => setScreen("today")}
                  aria-label="Go home"
                >
                  <img src="/icons/chevron-left.svg" className="headerIcon" alt="" aria-hidden />
                </button>
                <div className="headerCenter">
                  <h2>{SCREEN_TITLES[screen]}</h2>
                  <p>
                    {scenario.time} · {activeNearbyOffer?.name ?? scenario.place}
                  </p>
                </div>
                <button
                  className="shieldButton"
                  onClick={() => setScreen("privacy")}
                  aria-label="Privacy"
                >
                  <img src="/icons/shield.svg" className="headerIcon" alt="" aria-hidden />
                </button>
              </header>

              {screen !== "pay" && (
                <ContextStrip
                  scenario={scenario}
                  activeNearbyOffer={activeNearbyOffer}
                  weather={weather}
                  syncing={isSyncing}
                />
              )}
            </>
          )}

          {/* Screen Content */}
          <div className="screen">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={screen + scenarioId}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                className="screenInner"
              >
                {screen === "today" && (
                  <TodayScreen
                    scenario={scenario}
                    nearbyOffers={nearbyOffers}
                    activeNearbyOffer={activeNearbyOffer}
                    activeLocalEvent={activeLocalEvent}
                    locationStatus={locationStatus}
                    aiOffer={aiOffer}
                    aiLoading={aiLoading}
                    weather={weather}
                    liveDistance={activeNearbyOffer?.distance ?? liveDistances[scenario.id]}
                    nextOffer={snapshot.nextOffer}
                    paid={paid}
                    onSelectOffer={setSelectedOfferId}
                    onDecline={declineActiveOffer}
                    onOpen={() => setScreen("offer")}
                  />
                )}
                {screen === "offer" && (
                  <OfferScreen
                    scenario={scenario}
                    activeNearbyOffer={activeNearbyOffer}
                    activeLocalEvent={activeLocalEvent}
                    aiOffer={aiOffer}
                    token={offerToken}
                    liveDistance={activeNearbyOffer?.distance ?? liveDistances[scenario.id]}
                    weather={weather}
                    onBack={() => setScreen("today")}
                    onWhy={() => setScreen("why")}
                    onPay={() => setScreen("pay")}
                    onDecline={declineActiveOffer}
                  />
                )}
                {screen === "why" && (
                  <WhyScreen
                    scenario={scenario}
                    aiOffer={aiOffer}
                    activeNearbyOffer={activeNearbyOffer}
                    activeLocalEvent={activeLocalEvent}
                    locationStatus={locationStatus}
                  />
                )}
                {screen === "pay" && (
                  <PayScreen
                    scenario={scenario}
                    activeNearbyOffer={activeNearbyOffer}
                    aiOffer={aiOffer}
                    paid={paid}
                    redemption={redemption}
                    token={offerToken}
                    onPay={completePay}
                    onCancel={() => setScreen("offer")}
                  />
                )}
                {screen === "privacy" && <PrivacyScreen />}
                {screen === "stamps" && <StampsScreen stamps={stamps} />}
                {screen === "me" && <MeScreen />}
                {screen === "merchant" && (
                  <MerchantScreen
                    summary={merchantSummary}
                    onPush={() => setRedemptions((v) => v + 1)}
                  />
                )}
                {screen === "agent" && (
                  <AgentScreen
                    weather={weather}
                    nearbyOffers={nearbyOffers}
                    localEvents={localEvents}
                    activeNearbyOffer={activeNearbyOffer}
                    aiOffer={aiOffer}
                    aiLoading={aiLoading}
                    locationStatus={locationStatus}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Navigation */}
          <BottomNav screen={screen} onScreen={setScreen} />

          {/* Success Toast */}
          <AnimatePresence>
            {paid && screen === "pay" && (
              <motion.div
                className="paidToast"
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
              >
                <strong>
                  <img src="/icons/check.svg" className="toastIcon" alt="" aria-hidden />
                  Paid
                </strong>
                <span>
                  {(aiOffer?.offer ?? activeNearbyOffer?.offerSeed ?? scenario.offer)} · stamp earned
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Demo Button */}
          <button className="devButton" onClick={() => setTrayOpen(true)}>
            Demo
          </button>
        </div>

        {/* Demo Tray */}
        <AnimatePresence>
          {trayOpen && (
            <motion.div
              className="tray"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
            >
              <div className="trayHandle" />
              <div className="trayHeader">
                <h3>Demo Scenarios</h3>
                <button onClick={() => setTrayOpen(false)}>Done</button>
              </div>
              <div className="scenarioList">
                {scenarios.map((item) => (
                  <button
                    key={item.id}
                    className={
                      item.id === scenario.id
                        ? "scenarioButton active"
                        : "scenarioButton"
                    }
                    onClick={() => selectScenario(item.id)}
                  >
                    <strong>{item.name}</strong>
                    <span>
                      {item.time} · {item.place}
                    </span>
                  </button>
                ))}
              </div>
              <button
                className="merchantLink"
                onClick={() => {
                  setScreen("merchant");
                  setTrayOpen(false);
                }}
              >
                Open Merchant View
              </button>
              <button
                className="merchantLink agentLink"
                onClick={() => {
                  setScreen("agent");
                  setTrayOpen(false);
                }}
              >
                Open Live Pipeline
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}
