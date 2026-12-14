"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_FLIGHT_PATTERN, type FlightPattern } from "@/components/hero/butterflyFlight";

const FlightPatternContext = createContext<FlightPattern>(DEFAULT_FLIGHT_PATTERN);

export function useFlightPattern() {
  return useContext(FlightPatternContext);
}

export interface ButterflyFlightProps {
  children: ReactNode;
  /** Not shown in the UI. `alternate` blends the S curve into the C curve and back. */
  flightPattern?: FlightPattern;
}

/**
 * The canvas fills the circle and is not transformed. The path is sampled
 * in the 3D scene, so a CSS rotate cannot crop the wings.
 */
export function ButterflyFlight({
  children,
  flightPattern = DEFAULT_FLIGHT_PATTERN,
}: ButterflyFlightProps) {
  return (
    <FlightPatternContext.Provider value={flightPattern}>
      <div className="absolute inset-0">{children}</div>
    </FlightPatternContext.Provider>
  );
}
