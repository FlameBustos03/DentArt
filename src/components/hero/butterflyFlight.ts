export type FlightPattern = "alternate" | "s" | "c";

/** One pass of the S curve, then the spline closes on itself. */
export const FLIGHT_S_SECONDS = 6.4;
/** One pass of the C curve. */
export const FLIGHT_C_SECONDS = 6.4;

export const DEFAULT_FLIGHT_PATTERN: FlightPattern = "alternate";

type Point = { x: number; y: number };

/**
 * Normalized paths in [-1, 1]. The flyer scales these into the free space
 * inside the circle, then clamps, so the wings cannot leave that circle.
 * Screen y grows downward.
 */
const S_POINTS: Point[] = [
  { x: -0.15, y: -0.9 },
  { x: 0.72, y: -0.55 },
  { x: 0.28, y: -0.1 },
  { x: -0.72, y: 0.2 },
  { x: -0.2, y: 0.58 },
  { x: 0.62, y: 0.9 },
];

const C_POINTS: Point[] = [
  { x: 0.7, y: 0.72 },
  { x: 0.22, y: 0.9 },
  { x: -0.45, y: 0.62 },
  { x: -0.78, y: 0.05 },
  { x: -0.42, y: -0.55 },
  { x: 0.18, y: -0.88 },
  { x: 0.72, y: -0.5 },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function pointsFor(pattern: FlightPattern): Point[] {
  if (pattern === "s") return S_POINTS;
  if (pattern === "c") return C_POINTS;
  return [...S_POINTS, ...C_POINTS];
}

export function flightDuration(pattern: FlightPattern): number {
  if (pattern === "s") return FLIGHT_S_SECONDS;
  if (pattern === "c") return FLIGHT_C_SECONDS;
  return FLIGHT_S_SECONDS + FLIGHT_C_SECONDS;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Position in [-1, 1] and heading in degrees. Antennae point along the tangent. */
export function sampleFlight(elapsedSeconds: number, pattern: FlightPattern) {
  const points = pointsFor(pattern);
  const duration = flightDuration(pattern);
  const n = points.length;
  const atUnit = (unit: number) => {
    const wrapped = ((unit % n) + n) % n;
    const i = Math.floor(wrapped);
    const t = wrapped - i;
    const at = (index: number) => points[(index + n) % n];
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    return {
      x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
      y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
    };
  };
  const u = ((elapsedSeconds % duration) / duration) * n;
  const here = atUnit(u);
  const next = atUnit(u + 0.08);
  const x = clamp(here.x, -1, 1);
  const y = clamp(here.y, -1, 1);
  const tangent = Math.atan2(next.y - here.y, next.x - here.x);
  const headingDeg = (tangent * 180) / Math.PI + 90;
  return { x, y, headingDeg };
}
