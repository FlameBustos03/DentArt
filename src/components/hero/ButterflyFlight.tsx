"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DEFAULT_FLIGHT_PATTERN,
  sampleFlight,
  type FlightPattern,
} from "@/components/hero/butterflyFlight";

const SAFETY_PX = 8;

export interface ButterflyFlightProps {
  children: ReactNode;
  /** Not shown in the UI. `alternate` blends the S curve into the C curve and back. */
  flightPattern?: FlightPattern;
}

export function ButterflyFlight({
  children,
  flightPattern = DEFAULT_FLIGHT_PATTERN,
}: ButterflyFlightProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const stage = stageRef.current;
    const flyer = flyerRef.current;
    if (!stage || !flyer || reducedMotion) {
      return;
    }

    let frame = 0;
    const started = performance.now();

    const tick = (now: number) => {
      const { x, y, headingDeg } = sampleFlight((now - started) / 1000, flightPattern);
      // A square rotated 45° needs its diagonal, not its side, to stay inside the circle.
      const halfSpan = (flyer.offsetWidth / 2) * Math.SQRT2;
      const maxX = Math.max(0, stage.clientWidth / 2 - halfSpan - SAFETY_PX);
      const maxY = Math.max(0, stage.clientHeight / 2 - halfSpan - SAFETY_PX);
      const px = x * maxX;
      const py = y * maxY;
      flyer.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px)) rotate(${headingDeg}deg)`;
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [flightPattern, reducedMotion]);

  return (
    <div ref={stageRef} className="absolute inset-0">
      <div
        ref={flyerRef}
        data-butterfly-flyer=""
        className="absolute left-1/2 top-1/2 h-[50%] w-[50%]"
        style={{ transform: "translate(-50%, -50%)" }}
      >
        {children}
      </div>
    </div>
  );
}
