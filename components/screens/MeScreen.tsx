"use client";

import { motion } from "framer-motion";

export default function MeScreen() {
  return (
    <div className="meScreen">
      <motion.div
        className="miaCard"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="miaAvatar">
          <img
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=220&h=220&fit=crop&crop=faces&q=85"
            alt="Mia profile photo"
          />
        </div>
        <h3>Mia</h3>
        <p>Urban professional · vegetarian · loves coffee and quick neighborhood finds</p>
        <div className="miaTagRow">
          <span className="miaTag">Live city</span>
          <span className="miaTag">Coffee</span>
          <span className="miaTag">Lunch deals</span>
        </div>
      </motion.div>

      {[
        { label: "Muted merchants", value: "2" },
        { label: "Privacy controls", value: "On" },
        { label: "On-device SLM", value: "Active" },
        { label: "GDPR consent", value: "Managed" },
      ].map(({ label, value }, i) => (
        <motion.div
          key={label}
          className="settingsRow"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + i * 0.05, duration: 0.25 }}
        >
          <span>{label}</span>
          <b>{value}</b>
        </motion.div>
      ))}
    </div>
  );
}
