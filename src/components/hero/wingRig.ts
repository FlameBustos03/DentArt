import type * as THREE from "three";

export type WingSide = "left" | "right";

export interface WingPivot {
  pivot: THREE.Group;
  side: WingSide;
}

/**
 * `stroke` is 0 with the wing open toward the camera and 1 at the deepest
 * fold the current hinge can show. Rigs only write transforms.
 */
export interface WingRig {
  id: WingRigId;
  apply(wings: readonly WingPivot[], stroke: number): void;
}

export type WingRigId = "current" | "symmetric" | "foreshorten";

/**
 * The logo hinge that ships today: each existing wing rotates on Y.
 * Amplitude is chosen so the projected wing narrows by at least 40%.
 * About 58°: cos(58°) ≈ 0.53.
 */
const CURRENT_FOLD_RAD = 1.15;

const currentWingRig: WingRig = {
  id: "current",
  apply(wings, stroke) {
    const angle = stroke * CURRENT_FOLD_RAD;
    for (const wing of wings) {
      wing.pivot.rotation.y = wing.side === "left" ? angle : -angle;
    }
  },
};

/**
 * Option A is not shipped. Julián has not chosen it.
 * It would split the large wing into a forewing and a hindwing, mirror
 * them, and hinge all four on one body axis. That changes the 3/4 silhouette.
 */
const symmetricWingRig: WingRig = {
  id: "symmetric",
  apply() {
    return undefined;
  },
};

/**
 * Option B is not shipped. Julián has not chosen it.
 * It would keep this silhouette and fake the flap by scaling the right
 * wing on X instead of rotating the logo hinge.
 */
const foreshortenWingRig: WingRig = {
  id: "foreshorten",
  apply() {
    return undefined;
  },
};

export const WING_RIGS: Record<WingRigId, WingRig> = {
  current: currentWingRig,
  symmetric: symmetricWingRig,
  foreshorten: foreshortenWingRig,
};

/** Cruise flap, 4.5 Hz, with a 0.4 s glide every 2.5 s. */
const FLAP_HZ = 4.5;
const GLIDE_EVERY = 2.5;
const GLIDE_FOR = 0.4;

export interface FlapSample {
  /** 0 open, 1 folded. */
  stroke: number;
  /** 0 at rest, 1 at the top of the bob. */
  bob: number;
}

/**
 * Downstroke is the first 40% of each cycle and does most of the fold.
 * A glide holds the wings a little open, with a small wobble.
 */
export function sampleFlap(elapsedSeconds: number, out: FlapSample): FlapSample {
  const cycle = elapsedSeconds % GLIDE_EVERY;
  if (cycle > GLIDE_EVERY - GLIDE_FOR) {
    const u = (cycle - (GLIDE_EVERY - GLIDE_FOR)) / GLIDE_FOR;
    const wobble = Math.sin(u * Math.PI * 2) * 0.045;
    out.stroke = 0.26 + wobble;
    out.bob = 0.15 + wobble;
    return out;
  }
  const phase = (cycle * FLAP_HZ) % 1;
  if (phase < 0.4) {
    const u = phase / 0.4;
    out.stroke = Math.pow(u, 0.55);
    out.bob = Math.sin(u * Math.PI);
    return out;
  }
  const u = (phase - 0.4) / 0.6;
  out.stroke = 1 - Math.pow(u, 1.35);
  out.bob = Math.sin((1 - u) * Math.PI) * 0.35;
  return out;
}
