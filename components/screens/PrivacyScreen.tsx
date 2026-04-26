"use client";

import { motion } from "framer-motion";
import { useState } from "react";

const LOCAL_DATA = [
  "Precise GPS location",
  "Full transaction history",
  "Dwell time & movement",
  "Your preference profile",
  "Device identifiers",
  "Browsing behaviour",
];

const CLOUD_DATA = [
  "Abstract intent signal",
  "Selected merchant ID",
  "Time bucket (hour)",
  "Offer token ID",
];

export default function PrivacyScreen() {
  const [consentLocation, setConsentLocation] = useState(true);
  const [consentBehaviour, setConsentBehaviour] = useState(true);
  const [consentAnalytics, setConsentAnalytics] = useState(false);

  return (
    <div className="privacyScreen">
      <p className="sectionLabel">Privacy & GDPR</p>

      <motion.section
        className="privacyCard local"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h3>Stays on Device</h3>
        {LOCAL_DATA.map((item) => (
          <p key={item}>• {item}</p>
        ))}
      </motion.section>

      <motion.section
        className="privacyCard cloud"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.3 }}
      >
        <h3>Sent to DSV Cloud</h3>
        {CLOUD_DATA.map((item) => (
          <p key={item}>• {item}</p>
        ))}
      </motion.section>

      {/* Consent toggles */}
      <motion.section
        className="consentPanel"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, duration: 0.3 }}
      >
        <p className="sectionLabel">Your Consents</p>
        {[
          { label: "Location for proximity offers", value: consentLocation, set: setConsentLocation },
          { label: "Behaviour analysis (on-device)", value: consentBehaviour, set: setConsentBehaviour },
          { label: "Aggregated analytics", value: consentAnalytics, set: setConsentAnalytics },
        ].map(({ label, value, set }) => (
          <div key={label} className="consentRow">
            <span>{label}</span>
            <button
              className={`toggle${value ? " on" : ""}`}
              onClick={() => set((v) => !v)}
              aria-label={`Toggle ${label}`}
            >
              <span className="toggleKnob" />
            </button>
          </div>
        ))}
      </motion.section>
    </div>
  );
}
