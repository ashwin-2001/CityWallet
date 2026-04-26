"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import type { MerchantSummary } from "../../lib/city-wallet";

type Props = {
  summary: MerchantSummary;
  onPush: () => void;
};

export default function MerchantScreen({ summary, onPush }: Props) {
  const [maxDiscount, setMaxDiscount] = useState(summary.rule.maxDiscountPercent);
  const [goal, setGoal] = useState(summary.rule.goal);

  const goals = [
    "Fill quiet lunch seats",
    "Clear fresh inventory before close",
    "Pull office workers before rain",
    "Bundle high-margin morning items",
    "Drive repeat footfall",
  ];

  const agentInsights = [
    { label: "Context matches today", value: String(12 + summary.redemptions * 2), trend: "+18%" },
    { label: "Avg. offer-to-accept time", value: "3.2s", trend: "-0.4s" },
    { label: "Revenue lift from AI offers", value: "+€" + (42 + summary.redemptions * 8).toFixed(0), trend: "↑" },
    { label: "Declines learned from", value: String(summary.declines), trend: "feed back" },
  ];

  return (
    <div className="merchantScreen">
      <motion.section
        className="merchantTop"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h3>{summary.merchant}</h3>
        <p>Today: {summary.revenue} across {summary.transactions} transactions</p>
      </motion.section>

      <motion.div
        className="merchantAlert"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.06, duration: 0.3 }}
      >
        {summary.merchantAlert}
      </motion.div>

      <motion.button
        className="primaryAction"
        onClick={onPush}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        whileTap={{ scale: 0.97 }}
      >
        Push Quiet-Hour Offer Now
      </motion.button>

      {/* Agent Insights Grid */}
      <motion.section
        className="agentInsightsGrid"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.3 }}
      >
        <p className="eyebrow">Agent Insights — Live</p>
        <div className="insightsGrid">
          {agentInsights.map((insight) => (
            <div key={insight.label} className="insightCard">
              <span className="insightValue">{insight.value}</span>
              <span className="insightLabel">{insight.label}</span>
              <span className="insightTrend">{insight.trend}</span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Rule editor */}
      <motion.section
        className="merchantRule"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.3 }}
      >
        <p className="eyebrow">Rule Engine — AI reads these</p>

        <div className="ruleRow">
          <label className="ruleLabel">Goal</label>
          <div className="goalChips">
            {goals.map((g) => (
              <button
                key={g}
                className={"goalChip" + (goal === g ? " active" : "")}
                onClick={() => setGoal(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="ruleRow">
          <label className="ruleLabel">
            Max discount — <strong>{maxDiscount}%</strong>
          </label>
          <div className="sliderWrap">
            <input
              type="range"
              min={5}
              max={50}
              step={1}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(Number(e.target.value))}
              className="discountSlider"
            />
            <div className="sliderTicks">
              <span>5%</span>
              <span>25%</span>
              <span>50%</span>
            </div>
          </div>
        </div>

        <div className="rulePreview">
          <span className="eyebrow">AI will generate</span>
          <p>
            When conditions match, AI creates an offer up to{" "}
            <strong>{maxDiscount}%</strong> off from{" "}
            <em>{summary.rule.inventory}</em> to{" "}
            <em>{goal.toLowerCase()}</em>.
          </p>
        </div>

        <div className="ruleMeta">
          <span>Trigger: {summary.rule.trigger}</span>
          <span>Inventory: {summary.rule.inventory}</span>
        </div>
      </motion.section>

      {/* Agent pipeline mini */}
      <motion.section
        className="merchantAgentMini"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18, duration: 0.3 }}
      >
        <p className="eyebrow">Agent Pipeline Status</p>
        <div className="pipelineRow">
          <div className="pipelineStep done"><span>Ingest</span><div className="pipeDot" /></div>
          <div className="pipelineLine" />
          <div className="pipelineStep done"><span>Compile</span><div className="pipeDot" /></div>
          <div className="pipelineLine" />
          <div className="pipelineStep active"><span>Query</span><div className="pipeDot" /></div>
          <div className="pipelineLine" />
          <div className="pipelineStep"><span>Lint</span><div className="pipeDot" /></div>
        </div>
      </motion.section>

      {/* Redemption counter */}
      <motion.section
        className="redemptionCounter"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      >
        <strong>{summary.redemptions}</strong>
        <span>offers redeemed today</span>
        <b>{summary.acceptanceRate} accept rate</b>
      </motion.section>
    </div>
  );
}
