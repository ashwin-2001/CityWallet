"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  minutes: number;
  size?: number;
};

export default function CountdownRing({ minutes, size = 80 }: Props) {
  const totalSecs = minutes * 60;
  const [remaining, setRemaining] = useState(totalSecs);
  const startRef = useRef(Date.now());

  useEffect(() => {
    startRef.current = Date.now();
    setRemaining(totalSecs);
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startRef.current) / 1000);
      const left = Math.max(0, totalSecs - elapsed);
      setRemaining(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [totalSecs]);

  const r = 36;
  const circumference = 2 * Math.PI * r;
  const progress = remaining / totalSecs;
  const dashoffset = circumference * (1 - progress);
  const isUrgent = remaining < 120;
  const isDead = remaining === 0;

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const label = isDead ? "Expired" : `${mins}:${secs.toString().padStart(2, "0")}`;

  return (
    <div className={`countdownRing${isUrgent ? " urgent" : ""}${isDead ? " dead" : ""}`}
      style={{ width: size, height: size }}>
      <svg viewBox="0 0 80 80" width={size} height={size}>
        <circle cx="40" cy="40" r={r} className="ringTrack" />
        <circle
          cx="40" cy="40" r={r}
          className="ringFill"
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
          transform="rotate(-90 40 40)"
          style={{ transition: "stroke-dashoffset 0.9s linear" }}
        />
      </svg>
      <div className="ringLabel">
        <strong>{label}</strong>
        {!isDead && <span>left</span>}
      </div>
    </div>
  );
}
