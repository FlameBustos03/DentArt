export type FlightPattern = "alternate" | "s" | "c";

/** One pass of the S curve, then the spline closes on itself. */
export const FLIGHT_S_SECONDS = 6.4;
/** One pass of the C curve. */
export const FLIGHT_C_SECONDS = 6.4;

export const DEFAULT_FLIGHT_PATTERN: FlightPattern = "alternate";

/** In-plane heading stays this close to upright. Antennae never point down. */
export const MAX_HEADING_RAD = (35 * Math.PI) / 180;
/** Caps how fast heading may change, so a path cusp cannot spin the body. */
export const MAX_HEADING_RATE = (42 * Math.PI) / 180;
/** Banking range. Curves of the S and the C use the whole range. */
export const MAX_BANK_RAD = (28 * Math.PI) / 180;

type Point = { x: number; y: number };

/**
 * Normalized paths in [-1, 1]. The scene scales these into the free space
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

function wrapAngle(radians: number) {
  return Math.atan2(Math.sin(radians), Math.cos(radians));
}

function pointAt(unit: number, pattern: FlightPattern, out: Point) {
  const points = pointsFor(pattern);
  const n = points.length;
  const wrapped = ((unit % n) + n) % n;
  const i = Math.floor(wrapped);
  const t = wrapped - i;
  const at = (index: number) => points[(index + n) % n];
  const p0 = at(i - 1);
  const p1 = at(i);
  const p2 = at(i + 1);
  const p3 = at(i + 2);
  out.x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
  out.y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
  return out;
}

const herePoint: Point = { x: 0, y: 0 };
const aheadPoint: Point = { x: 0, y: 0 };
const behindPoint: Point = { x: 0, y: 0 };

/** Radians from upright (antennae up). 0 flies up the screen. */
function angleFromUp(dx: number, dy: number) {
  const tangent = Math.atan2(dy, dx);
  return wrapAngle(tangent + Math.PI / 2);
}

export interface FlightPose {
  x: number;
  y: number;
  /** Unclamped heading from upright, radians. */
  angleFromUp: number;
  /** How hard the path is turning, radians per unit of the loop. */
  curvature: number;
}

/** `unit` is progress around one loop, in [0, 1). Writes into `out` so the frame loop can reuse it. */
export function sampleFlightPose(unit: number, pattern: FlightPattern, out: FlightPose): FlightPose {
  const points = pointsFor(pattern);
  const n = points.length;
  const u = ((unit % 1) + 1) % 1;
  const here = pointAt(u * n, pattern, herePoint);
  const ahead = pointAt(u * n + 0.06, pattern, aheadPoint);
  const behind = pointAt(u * n - 0.06, pattern, behindPoint);
  const aheadAngle = angleFromUp(ahead.x - here.x, ahead.y - here.y);
  const behindAngle = angleFromUp(here.x - behind.x, here.y - behind.y);
  out.x = clamp(here.x, -1, 1);
  out.y = clamp(here.y, -1, 1);
  out.angleFromUp = aheadAngle;
  out.curvature = wrapAngle(aheadAngle - behindAngle) / 0.12;
  return out;
}

/**
 * 0.82 on a tight apex, 1 on a straight. The scene integrates this so the
 * body slows where the S or the C turns back.
 */
export function flightSpeed(curvature: number) {
  const turn = clamp(Math.abs(curvature) / 4.5, 0, 1);
  return 1 - 0.18 * turn;
}

/** Move heading toward the capped target without exceeding the rate limit. */
export function stepHeading(current: number, target: number, dt: number) {
  const capped = clamp(target, -MAX_HEADING_RAD, MAX_HEADING_RAD);
  const maxStep = MAX_HEADING_RATE * dt;
  const err = capped - current;
  return current + clamp(err, -maxStep, maxStep);
}

/** Ease bank toward the curve. About 0.1 of the gap closes each 60 fps frame. */
export function stepBank(current: number, curvature: number, dt: number) {
  const target = clamp(curvature * 0.55, -MAX_BANK_RAD, MAX_BANK_RAD);
  const follow = 1 - Math.pow(0.9, dt * 60);
  return current + (target - current) * follow;
}

/** Position in [-1, 1] and a capped heading in degrees. */
export function sampleFlight(elapsedSeconds: number, pattern: FlightPattern) {
  const duration = flightDuration(pattern);
  const pose = sampleFlightPose(elapsedSeconds / duration, pattern, {
    x: 0,
    y: 0,
    angleFromUp: 0,
    curvature: 0,
  });
  const headingRad = clamp(pose.angleFromUp, -MAX_HEADING_RAD, MAX_HEADING_RAD);
  return {
    x: pose.x,
    y: pose.y,
    headingDeg: (headingRad * 180) / Math.PI,
  };
}
