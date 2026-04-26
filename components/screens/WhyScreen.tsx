"use client";

import { motion } from "framer-motion";
import type { AIOfferContent, LocalEventSignal, NearbyOffer, Scenario } from "../../lib/city-wallet";

type Props = {
  scenario: Scenario;
  aiOffer: AIOfferContent | null;
  activeNearbyOffer: NearbyOffer | null;
  activeLocalEvent: LocalEventSignal | null;
  locationStatus: "detecting" | "gps" | "fallback";
};

export default function WhyScreen({ scenario, aiOffer, activeNearbyOffer, activeLocalEvent, locationStatus }: Props) {
  const merchantName = activeNearbyOffer?.name ?? scenario.merchant;
  const contextDots = aiOffer?.contextDots ?? activeNearbyOffer?.contextDots ?? scenario.signals.map((signal) => signal.value);
  const whyBullets = aiOffer?.whyBullets ?? [
    `${merchantName} is close enough for this offer to be useful now.`,
    `${scenario.rule.goal} stays inside the merchant's rule.`,
    "Only an abstract intent signal is used for cloud generation.",
  ];

  return (
    <div className="whyScreen">
      <p className="sectionLabel">Why you got this offer</p>

      <motion.section
        className="signalCard lead"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="signalRow">
          <h3>AI context match</h3>
          <span className="signalBadge hot">{locationStatus === "gps" ? "live" : "demo"}</span>
        </div>
        <p>{aiOffer?.urgencyReason ?? activeNearbyOffer?.urgencyReason ?? "Weather, distance, time, and demand are matched into one moment."}</p>
      </motion.section>

      {contextDots.slice(0, 4).map((dot, index) => (
        <motion.section
          key={dot}
          className={`signalCard${index === 0 ? " lead" : ""}`}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: (index + 1) * 0.07, duration: 0.3 }}
        >
          <div className="signalRow">
            <h3>Matched dot {index + 1}</h3>
            <span className={`signalBadge ${index < 2 ? "hot" : "good"}`}>{index < 2 ? "hot" : "good"}</span>
          </div>
          <p>{dot}</p>
        </motion.section>
      ))}

      <motion.section
        className="signalCard"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.34, duration: 0.3 }}
      >
        <h3>Human psychology</h3>
        {whyBullets.slice(0, 3).map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
      </motion.section>

      <motion.section
        className="signalCard"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.28, duration: 0.3 }}
      >
        <h3>Merchant rule</h3>
        <p>{activeNearbyOffer?.rule.goal ?? scenario.rule.goal}. Max discount {(activeNearbyOffer?.rule ?? scenario.rule).maxDiscountPercent}%.</p>
      </motion.section>

      <motion.section
        className="signalCard"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.35, duration: 0.3 }}
      >
        <h3>Local event</h3>
        <p>{activeLocalEvent ? `${activeLocalEvent.title}: ${activeLocalEvent.urgency}` : aiOffer?.merchantInsight ?? activeNearbyOffer?.urgencyReason ?? scenario.event}</p>
      </motion.section>

      <motion.section
        className="signalCard"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      >
        <h3>UX rule check</h3>
        <p>Interaction: in-app card on Today, with QR checkout after acceptance.</p>
        <p>Tone: emotional and situational, not generic coupon copy.</p>
        <p>First 3 seconds: merchant, why now, value, distance, and expiry are visible above the fold.</p>
        <p>Ending: pay, dismiss, or expire each feeds the next agent cycle.</p>
      </motion.section>

      <motion.div
        className="goodBox"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.35 }}
      >
        Private by design: your GPS and full transaction history never leave this device.
        Only an abstract intent signal reaches DSV Cloud.
      </motion.div>
    </div>
  );
}
