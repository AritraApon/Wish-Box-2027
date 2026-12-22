"use client";

import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

export const FIREWORKS_DURATION_MS = 4000;

/** Theme colours: marigold, rani pink, teal and milk. */
const THEME_COLORS = ["#FFB627", "#FF3D81", "#2EE6C5", "#FFF8FF"];
const BURST_INTERVAL_MS = 360;
const FADE_MS = 1600;

export type FireworksProps = {
  /** Called when the 4-second show finishes (immediately under reduced motion). */
  onDone: () => void;
};

/**
 * Full-screen canvas-confetti fireworks in the theme colours. The canvas stays
 * mounted after the show so the last particles can fade out naturally.
 */
export function Fireworks({ onDone }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDoneRef.current();
      return;
    }

    const fire = confetti.create(canvas, { resize: true, useWorker: true });
    const startedAt = performance.now();

    const burst = (finale: boolean) => {
      const bursts = finale ? 2 : 1;
      for (let index = 0; index < bursts; index += 1) {
        fire({
          particleCount: finale ? 70 : 42,
          spread: finale ? 140 : 360,
          startVelocity: finale ? 46 : 28 + Math.random() * 14,
          ticks: 110,
          gravity: 0.85,
          decay: 0.92,
          scalar: 0.9 + Math.random() * 0.25,
          origin: {
            x: 0.12 + Math.random() * 0.76,
            y: finale ? 0.5 + Math.random() * 0.18 : 0.14 + Math.random() * 0.32,
          },
          colors: THEME_COLORS,
          zIndex: 50,
        });
      }
    };

    // Opening burst, then a new firework every few hundred milliseconds.
    burst(false);
    const interval = window.setInterval(() => {
      if (performance.now() - startedAt >= FIREWORKS_DURATION_MS) return;
      burst(false);
    }, BURST_INTERVAL_MS);
    const finaleTimer = window.setTimeout(
      () => burst(true),
      FIREWORKS_DURATION_MS - 280,
    );
    const doneTimer = window.setTimeout(() => {
      window.clearInterval(interval);
      onDoneRef.current();
    }, FIREWORKS_DURATION_MS);
    const cleanupTimer = window.setTimeout(() => {
      void fire.reset();
    }, FIREWORKS_DURATION_MS + FADE_MS);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(finaleTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(cleanupTimer);
      void fire.reset();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-fireworks=""
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
