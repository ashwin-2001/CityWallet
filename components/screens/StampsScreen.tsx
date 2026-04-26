"use client";

import { motion } from "framer-motion";
import type { Stamp } from "../../lib/city-wallet";

type Props = { stamps: Stamp[] };

export default function StampsScreen({ stamps }: Props) {
  const averageFill = Math.round(
    stamps.reduce((total, stamp) => total + stamp.fill, 0) / Math.max(stamps.length, 1)
  );
  const closestReward = [...stamps].sort((a, b) => b.fill - a.fill)[0];

  return (
    <div className="stampsScreen">
      <motion.section
        className="stampsHero"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <span className="stampsEyebrow">Loyalty</span>
        <h2>Your stamps are building toward real rewards.</h2>
        <p>
          {closestReward
            ? `${closestReward.name} is closest to the next unlock at ${closestReward.progress}.`
            : "Start using nearby offers to collect your first reward."}
        </p>
        <div className="stampsHeroStats">
          <span>
            <strong>{stamps.length}</strong>
            active cards
          </span>
          <span>
            <strong>{averageFill}%</strong>
            average progress
          </span>
        </div>
      </motion.section>

      <div className="stampsHeaderRow">
        <p className="sectionLabel">Current rewards</p>
        <span>{stamps.length} tracked</span>
      </div>
      {stamps.map((stamp, i) => (
        <motion.section
          className="stampCard"
          key={stamp.name}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08, duration: 0.3 }}
        >
          <div className="stampMain">
            <span className="stampMark">{stamp.name.slice(0, 1)}</span>
            <div>
              <h3>{stamp.name}</h3>
              <p>{stamp.label}</p>
            </div>
          </div>
          <div className="stampStatus">
            <strong>{stamp.progress}</strong>
            <span>{stamp.fill >= 75 ? "Almost there" : "Keep going"}</span>
          </div>
          <div className="progressTrack">
            <motion.span
              initial={{ width: 0 }}
              animate={{ width: `${stamp.fill}%` }}
              transition={{ delay: i * 0.08 + 0.2, duration: 0.6, ease: "easeOut" }}
            />
          </div>
          <div className="stampProgressLabel">
            <span>{stamp.fill}% complete</span>
            <span>Reward threshold</span>
          </div>
        </motion.section>
      ))}
    </div>
  );
}
