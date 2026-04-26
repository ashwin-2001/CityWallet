"use client";

import { motion } from "framer-motion";
import type { AIOfferContent, NearbyOffer, RedemptionResult, Scenario } from "../../lib/city-wallet";
import QRCode from "../QRCode";
import CountdownRing from "../CountdownRing";

type Props = {
  scenario: Scenario;
  activeNearbyOffer: NearbyOffer | null;
  aiOffer: AIOfferContent | null;
  paid: boolean;
  redemption: RedemptionResult | null;
  token: string;
  onPay: () => void;
  onCancel: () => void;
};

export default function PayScreen({ scenario, activeNearbyOffer, aiOffer, paid, redemption, token, onPay, onCancel }: Props) {
  const merchantName = activeNearbyOffer?.name ?? scenario.merchant;
  const offer = aiOffer?.offer ?? activeNearbyOffer?.offerSeed ?? scenario.offer;
  const saving = aiOffer?.saving ?? scenario.saving;
  const price = aiOffer?.price ?? scenario.price;
  const expires = parseInt(aiOffer?.expires ?? scenario.expires) || 15;

  return (
    <div className="payScreen">
      {paid ? (
        <motion.div
          className="paySuccess"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
        >
          <div className="successCircle">✓</div>
          <h3>Payment done</h3>
          <p>Stamp earned · cashback credited</p>
          {redemption?.cashback && (
            <div className="cashbackBadge">+{redemption.cashback} cashback</div>
          )}
        </motion.div>
      ) : (
        <>
          {/* QR Code */}
          <motion.div
            className="qrContainer"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
          >
            <QRCode value={token} size={196} />
            <p className="qrHint">Scan at {merchantName}</p>
          </motion.div>

          {/* Countdown */}
          <div className="payCountdownRow">
            <CountdownRing minutes={expires} size={72} />
            <div className="payCountdownInfo">
              <strong>{offer}</strong>
              <span>{saving}</span>
            </div>
            <b>{price}</b>
          </div>

          {/* Payment method */}
          <div className="paymentMethodCard">
            <strong>VISA <span>.... 4242</span></strong>
            <button type="button">Change</button>
          </div>

          {/* Stepper */}
          <div className="payStepper">
            <div className="stepItem active"><span className="stepDot" />Authorized</div>
            <div className="stepLine" />
            <div className="stepItem"><span className="stepDot" />Paying</div>
            <div className="stepLine" />
            <div className="stepItem"><span className="stepDot" />Done</div>
          </div>

          {redemption && !redemption.ok && (
            <div className="redemptionMessage error">{redemption.message}</div>
          )}

          <motion.button
            className="payCircleButton"
            onClick={onPay}
            whileTap={{ scale: 0.94 }}
          >
            <span>Hold to Pay</span>
            <i aria-hidden="true">›</i>
          </motion.button>

          <button className="cancelPay" onClick={onCancel}>Cancel</button>
        </>
      )}
    </div>
  );
}
