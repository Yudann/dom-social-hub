"use client";

import { useEffect, useRef, useState } from "react";

type PaymentArtworkState = "verifying" | "paid" | "incomplete";

export default function OrderStatusArtwork({ state }: { state: PaymentArtworkState }) {
  const artworkRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const artwork = artworkRef.current;
    if (!artwork || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(artwork);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={artworkRef} data-visible={visible} className={`order-artwork order-artwork--${state}`} aria-hidden="true">
      <svg viewBox="0 0 156 150" fill="none" className="h-full w-full">
        <circle cx="78" cy="74" r="68" fill="#FCEBED" />
        <circle cx="78" cy="74" r="57" stroke="#DD091C" strokeOpacity=".12" strokeDasharray="2 7" />
        <path d="M50 22a8 8 0 0 1 8-8h40a8 8 0 0 1 8 8v100l-8-5-8 5-8-5-8 5-8-5-8 5-8-5V22Z" fill="white" stroke="#D7D7DB" strokeWidth="2" />
        <path d="M62 40h32M62 51h25M62 83h32M62 94h25" stroke="#D7D7DB" strokeWidth="3" strokeLinecap="round" />
        <path d="M62 66h32" stroke="#19191B" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />

        {state === "verifying" && (
          <>
            <defs>
              <linearGradient id="order-scan-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#DD091C" stopOpacity="0" />
                <stop offset="1" stopColor="#DD091C" stopOpacity=".2" />
              </linearGradient>
              <clipPath id="order-receipt-clip"><rect x="51" y="24" width="54" height="89" rx="2" /></clipPath>
            </defs>
            <g clipPath="url(#order-receipt-clip)">
              <g className="order-artwork-scan">
                <rect x="51" y="24" width="54" height="25" fill="url(#order-scan-gradient)" />
                <path d="M52 49h52" stroke="#DD091C" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </g>
            <circle cx="78" cy="136" r="3" fill="#DD091C" className="order-artwork-dot" />
          </>
        )}

        {state === "paid" && (
          <g className="order-artwork-seal">
            <circle cx="111" cy="105" r="24" fill="#DD091C" />
            <path d="m100 105 8 8 15-17" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" className="order-artwork-check" />
          </g>
        )}

        {state === "incomplete" && (
          <g>
            <circle cx="111" cy="105" r="24" fill="#19191B" />
            <path d="M111 93v14" stroke="white" strokeWidth="4" strokeLinecap="round" />
            <circle cx="111" cy="115" r="2.5" fill="white" />
          </g>
        )}
      </svg>
    </div>
  );
}
