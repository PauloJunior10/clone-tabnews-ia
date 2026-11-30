"use client";

import { lazy, Suspense, useEffect, useState } from "react";

const Confetti = lazy(() => import("react-confetti"));
const colors = ["#0f766e", "#2dd4bf", "#fbbf24", "#fb7185", "#60a5fa"];

export default function LaunchConfetti() {
  const [viewport, setViewport] = useState(null);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    if (complete) return;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    function updateViewport() {
      setViewport(
        motionPreference.matches
          ? null
          : { width: window.innerWidth, height: window.innerHeight },
      );
    }

    updateViewport();
    window.addEventListener("resize", updateViewport);
    motionPreference.addEventListener("change", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
      motionPreference.removeEventListener("change", updateViewport);
    };
  }, [complete]);

  if (!viewport || complete) return null;

  return (
    <Suspense fallback={null}>
      <Confetti
        width={viewport.width}
        height={viewport.height}
        numberOfPieces={260}
        recycle={false}
        gravity={0.16}
        colors={colors}
        onConfettiComplete={() => setComplete(true)}
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 1,
        }}
      />
    </Suspense>
  );
}
