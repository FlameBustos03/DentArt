"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import * as THREE from "three";
import type { HeroSceneProps } from "@/components/hero/types";
import {
  flightDuration,
  flightSpeed,
  sampleFlightPose,
  stepBank,
  stepHeading,
  type FlightPose,
} from "@/components/hero/butterflyFlight";
import { useFlightPattern } from "@/components/hero/ButterflyFlight";
import {
  sampleFlap,
  WING_RIGS,
  type FlapSample,
  type WingPivot,
  type WingRigId,
} from "@/components/hero/wingRig";

const BUTTERFLY_SRC = "/brand/dent-art-butterfly.svg";
const BRAND = "#86C30E";
const ROOT = "#0F6E13";
const TIP = "#2ECC71";

const CAMERA_Z = 3.35;
const CAMERA_FOV = 32;
const VIEW_HALF = CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
const EXTRUDE_DEPTH = 64;
/** viewBox midpoint. Wings sit on either side; the antennae sit near it. */
const BODY_X = 854;
/**
 * Half the PNG's wingspan. The static mark fills 84% of the circle, so the
 * open 3D wings use the same radius when the sphere still fits.
 */
const PNG_RADIUS = 0.84 * VIEW_HALF;
const MAX_BANK = (30 * Math.PI) / 180;
const MAX_HEADING = (35 * Math.PI) / 180;

/**
 * How far the center may travel so the bounding sphere still fits when the
 * body banks and yaws. Uses the sphere, not the box: a box grows on the
 * diagonal as soon as it turns, and that is what clipped the canvas before.
 */
function pixelMargin(cssWidth: number) {
  return cssWidth > 0 ? (8 / (cssWidth / 2)) * VIEW_HALF : 0.04 * VIEW_HALF;
}

/** Largest sphere that stays inside the view at full bank and heading. */
export function maxSafeSphereRadius(cssWidth: number) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const margin = pixelMargin(cssWidth);
  const denom = Math.cos(MAX_BANK) + Math.sin(MAX_BANK) * tanHalf;
  const heading = 1 + (1 - Math.cos(MAX_HEADING)) * 0.2;
  return Math.max(0, (VIEW_HALF - margin) / (denom * heading));
}

export function frameFlight(sphereRadius: number, cssWidth: number) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const margin = pixelMargin(cssWidth);
  const nearShift = sphereRadius * Math.sin(MAX_BANK);
  const viewAtNear = (CAMERA_Z - nearShift) * tanHalf;
  const xy = sphereRadius * Math.cos(MAX_BANK);
  return {
    maxCenter: Math.max(0, viewAtNear - xy - margin),
  };
}

function paintGradient(geometry: THREE.BufferGeometry, fromHinge: boolean) {
  const pos = geometry.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  let maxD = 1;
  if (fromHinge) {
    for (let i = 0; i < pos.count; i += 1) {
      const d = Math.hypot(pos.getX(i), pos.getY(i));
      if (d > maxD) maxD = d;
    }
  }
  const root = new THREE.Color(ROOT);
  const mid = new THREE.Color(BRAND);
  // The lime rim and the shaded hinge pull the median red down. A little extra
  // red in the albedo puts the lit wing back on #86C30E.
  mid.r *= 1.12;
  const tip = new THREE.Color(TIP);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const t = fromHinge ? Math.hypot(pos.getX(i), pos.getY(i)) / maxD : 0.5;
    if (t < 0.28) color.copy(root).lerp(mid, t / 0.28);
    else if (t < 0.96) color.copy(mid);
    else color.copy(mid).lerp(tip, (t - 0.96) / 0.04);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function sphereRadius(object: THREE.Object3D) {
  object.updateWorldMatrix(true, true);
  const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
  const vertex = new THREE.Vector3();
  let max = 0;
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    const pos = mesh.geometry?.getAttribute("position");
    if (!pos) return;
    for (let i = 0; i < pos.count; i += 1) {
      vertex.fromBufferAttribute(pos as THREE.BufferAttribute, i);
      vertex.applyMatrix4(mesh.matrixWorld);
      max = Math.max(max, vertex.distanceTo(center));
    }
  });
  return max;
}

function buildButterfly(svg: { paths: Parameters<typeof SVGLoader.createShapes>[0][] }) {
  // Lambert, not Basic: the flap and bank have to change the shade. Emissive
  // stays low so the dark side of a fold does not flatten that swing.
  const material = new THREE.MeshLambertMaterial({
    color: "#ffffff",
    vertexColors: true,
    emissive: new THREE.Color(BRAND),
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide,
  });
  const model = new THREE.Group();
  const wings: WingPivot[] = [];

  for (const path of svg.paths) {
    for (const shape of SVGLoader.createShapes(path)) {
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: EXTRUDE_DEPTH,
        bevelEnabled: true,
        bevelThickness: 8,
        bevelSize: 6,
        bevelSegments: 1,
        curveSegments: 3,
      });
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      if (!box) {
        geometry.dispose();
        continue;
      }

      const width = box.max.x - box.min.x;
      const height = box.max.y - box.min.y;
      const side = width < 420 && height < 420 ? "body" : box.getCenter(new THREE.Vector3()).x < BODY_X ? "left" : "right";
      const mesh = new THREE.Mesh(geometry, material);

      if (side === "body") {
        mesh.position.z = -EXTRUDE_DEPTH / 2;
        paintGradient(geometry, false);
        model.add(mesh);
        continue;
      }

      const hingeX = side === "left" ? box.max.x : box.min.x;
      const hingeY = (box.min.y + box.max.y) / 2;
      geometry.translate(-hingeX, -hingeY, -EXTRUDE_DEPTH / 2);
      paintGradient(geometry, true);
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, hingeY, 0);
      pivot.add(mesh);
      model.add(pivot);
      wings.push({ pivot, side });
    }
  }

  // SVG y grows downward. Antennae end up pointing up.
  model.scale.y = -1;

  const fitted = new THREE.Group();
  fitted.add(model);
  const bounds = new THREE.Box3().setFromObject(fitted);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  const size = bounds.getSize(new THREE.Vector3());
  fitted.scale.setScalar((VIEW_HALF * 0.92) / Math.max(size.x, size.y, 0.001));
  return { object: fitted, wings, radius: sphereRadius(fitted) };
}

function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const fill = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  fill.addColorStop(0, "rgba(8, 40, 10, 0.55)");
  fill.addColorStop(1, "rgba(8, 40, 10, 0)");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const TRAIL_COUNT = 20;
const GLINT_COUNT = 2;
const SPARK_COUNT = TRAIL_COUNT + GLINT_COUNT;

const sparkPalette = new Float32Array(9);
{
  const lime = new THREE.Color("#86C30E");
  const accent = new THREE.Color("#2ECC71");
  const warm = new THREE.Color("#FFF4D0");
  sparkPalette.set([lime.r, lime.g, lime.b, accent.r, accent.g, accent.b, warm.r, warm.g, warm.b]);
}

function makeSparkles() {
  const positions = new Float32Array(SPARK_COUNT * 3);
  const colors = new Float32Array(SPARK_COUNT * 3);
  const sizes = new Float32Array(SPARK_COUNT);
  const life = new Float32Array(SPARK_COUNT);
  const maxLife = new Float32Array(SPARK_COUNT);
  const vx = new Float32Array(SPARK_COUNT);
  const vy = new Float32Array(SPARK_COUNT);
  const size0 = new Float32Array(SPARK_COUNT);
  const phase = new Float32Array(SPARK_COUNT);
  const tint = new Uint8Array(SPARK_COUNT);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 color;
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = dot(p, p);
        if (d > 0.25) discard;
        float glow = smoothstep(0.25, 0.0, d);
        gl_FragColor = vec4(vColor * glow, 1.0);
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { positions, colors, sizes, life, maxLife, vx, vy, size0, phase, tint, geometry, points };
}

function ExtrudedButterfly({ wingRig }: { wingRig: WingRigId }) {
  const pattern = useFlightPattern();
  const { size, gl } = useThree();
  const svg = useLoader(SVGLoader, BUTTERFLY_SRC);
  const built = useMemo(() => buildButterfly(svg), [svg]);
  const rig = WING_RIGS[wingRig];
  const renderedRadius = Math.min(PNG_RADIUS, maxSafeSphereRadius(size.width));
  const modelScale = renderedRadius / Math.max(built.radius, 0.001);
  const fit = frameFlight(renderedRadius, size.width);
  const shadowMap = useMemo(() => shadowTexture(), []);
  const poseA = useRef<FlightPose>({ x: 0, y: 0, angleFromUp: 0, curvature: 0 });
  const poseB = useRef<FlightPose>({ x: 0, y: 0, angleFromUp: 0, curvature: 0 });
  const flap = useRef<FlapSample>({ stroke: 0, bob: 0 });
  const motion = useRef({
    time: 0,
    elapsed: 0,
    heading: 0,
    bank: 0,
    prevX: 0,
    prevY: 0,
    prevStroke: 0,
    cursor: 0,
    sparkMs: 0,
    sparkN: 0,
  });
  const sparks = useMemo(() => makeSparkles(), []);
  const flight = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const duration = flightDuration(pattern);
    const clock = motion.current;
    const unit = (clock.time % duration) / duration;
    sampleFlightPose(unit, pattern, poseA.current);
    clock.time += dt * flightSpeed(poseA.current.curvature);
    const nextUnit = (clock.time % duration) / duration;
    const pose = sampleFlightPose(nextUnit, pattern, poseB.current);
    clock.elapsed += dt;
    clock.heading = stepHeading(clock.heading, pose.angleFromUp, dt);
    clock.bank = stepBank(clock.bank, pose.curvature, dt);
    sampleFlap(clock.elapsed, flap.current);
    rig.apply(built.wings, flap.current.stroke);

    const root = flight.current;
    const butterfly = body.current;
    if (!root || !butterfly) return;
    root.position.x = pose.x * fit.maxCenter;
    root.position.y = -pose.y * fit.maxCenter;
    root.position.z = 0;
    const bob = flap.current.bob * renderedRadius * 0.07;
    butterfly.position.y = bob;
    butterfly.rotation.y = clock.bank;
    butterfly.rotation.z = clock.heading;
    const disc = shadow.current;
    if (disc) {
      const scale = renderedRadius * 0.7 * (1 - flap.current.bob * 0.35);
      disc.scale.set(scale, scale, 1);
    }

    const sparkStart = performance.now();
    const dx = root.position.x - clock.prevX;
    const dy = root.position.y - clock.prevY;
    clock.prevX = root.position.x;
    clock.prevY = root.position.y;
    const moving = dx * dx + dy * dy;
    if (clock.elapsed > 0.05 && moving > 1e-8 && moving < 0.02) {
      let slot = -1;
      for (let i = 0; i < TRAIL_COUNT; i += 1) {
        const j = (clock.cursor + i) % TRAIL_COUNT;
        if (sparks.life[j] <= 0) {
          slot = j;
          clock.cursor = (j + 1) % TRAIL_COUNT;
          break;
        }
      }
      if (slot >= 0) {
        const inv = 1 / Math.sqrt(moving);
        sparks.life[slot] = 0.6 + (slot % 5) * 0.12;
        sparks.maxLife[slot] = sparks.life[slot];
        sparks.vx[slot] = (-dx * inv) * 0.15 + ((slot % 7) - 3) * 0.01;
        sparks.vy[slot] = (-dy * inv) * 0.15 + ((slot % 5) - 2) * 0.01;
        sparks.size0[slot] = 3 + (slot % 4);
        sparks.phase[slot] = slot * 0.7;
        sparks.tint[slot] = slot % 5 === 0 ? 2 : slot % 2;
        const o = slot * 3;
        sparks.positions[o] = root.position.x - dx * inv * renderedRadius * 0.35;
        sparks.positions[o + 1] = root.position.y - dy * inv * renderedRadius * 0.35;
        sparks.positions[o + 2] = 0;
      }
    }
    const downstroke = flap.current.stroke > clock.prevStroke;
    clock.prevStroke = flap.current.stroke;
    const reach = renderedRadius * 0.62 * Math.cos(clock.bank);
    const cosH = Math.cos(clock.heading);
    const sinH = Math.sin(clock.heading);
    const limit = VIEW_HALF * 0.92;
    const limit2 = limit * limit;
    let alive = 0;
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const o = i * 3;
      if (sparks.life[i] <= 0) {
        sparks.sizes[i] = 0;
        sparks.colors[o] = 0;
        sparks.colors[o + 1] = 0;
        sparks.colors[o + 2] = 0;
        continue;
      }
      sparks.life[i] -= dt;
      if (sparks.life[i] <= 0) {
        sparks.sizes[i] = 0;
        sparks.colors[o] = 0;
        sparks.colors[o + 1] = 0;
        sparks.colors[o + 2] = 0;
        continue;
      }
      sparks.positions[o] += sparks.vx[i] * dt;
      sparks.positions[o + 1] += sparks.vy[i] * dt;
      const px = sparks.positions[o];
      const py = sparks.positions[o + 1];
      if (px * px + py * py > limit2) {
        sparks.life[i] = 0;
        sparks.sizes[i] = 0;
        continue;
      }
      const u = sparks.life[i] / sparks.maxLife[i];
      const twinkle = 0.6 + 0.4 * Math.sin(clock.elapsed * 11 + sparks.phase[i]);
      const fade = u * twinkle * 0.55;
      const tint = sparks.tint[i] * 3;
      sparks.colors[o] = sparkPalette[tint] * fade;
      sparks.colors[o + 1] = sparkPalette[tint + 1] * fade;
      sparks.colors[o + 2] = sparkPalette[tint + 2] * fade;
      sparks.sizes[i] = sparks.size0[i] * (0.3 + 0.7 * u);
      alive += 1;
    }
    const glint = downstroke ? Math.sin(Math.min(flap.current.stroke, 1) * Math.PI) * 0.7 : 0;
    for (let g = 0; g < GLINT_COUNT; g += 1) {
      const i = TRAIL_COUNT + g;
      const o = i * 3;
      const side = g === 0 ? -reach : reach;
      sparks.positions[o] = root.position.x + side * cosH;
      sparks.positions[o + 1] = root.position.y + bob + side * sinH;
      sparks.positions[o + 2] = 0.05;
      const twinkle = 0.75 + 0.25 * Math.sin(clock.elapsed * 20 + g);
      const fade = glint * twinkle;
      const tint = g === 0 ? 0 : 3;
      sparks.colors[o] = sparkPalette[tint] * fade;
      sparks.colors[o + 1] = sparkPalette[tint + 1] * fade;
      sparks.colors[o + 2] = sparkPalette[tint + 2] * fade;
      sparks.sizes[i] = fade > 0 ? 7 : 0;
      if (fade > 0) alive += 1;
    }
    const posAttr = sparks.geometry.getAttribute("position") as THREE.BufferAttribute;
    const colAttr = sparks.geometry.getAttribute("color") as THREE.BufferAttribute;
    const sizeAttr = sparks.geometry.getAttribute("aSize") as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    clock.sparkMs += performance.now() - sparkStart;
    clock.sparkN += 1;

    const host = gl.domElement.parentElement;
    if (host && (clock.elapsed === dt || Math.floor(clock.elapsed * 8) !== Math.floor((clock.elapsed - dt) * 8))) {
      host.dataset.heading = String(Math.round((clock.heading * 180) / Math.PI));
      host.dataset.bank = String(Math.round((clock.bank * 180) / Math.PI));
      host.dataset.sparks = String(alive);
      host.dataset.sparkMs = (clock.sparkMs / clock.sparkN).toFixed(3);
    }
  });

  return (
    <group>
      <primitive object={sparks.points} />
    <group ref={flight}>
      {shadowMap ? (
        <mesh ref={shadow} position={[0, -built.radius * 0.2, -0.35]} renderOrder={-1}>
          <circleGeometry args={[1, 12]} />
          <meshBasicMaterial map={shadowMap} transparent depthWrite={false} />
        </mesh>
      ) : null}
      <group ref={body} scale={modelScale} rotation-order="YZX">
        <primitive object={built.object} />
      </group>
    </group>
    </group>
  );
}

/** Desktop may start at 2x, but never drops below 1.5 when the frame budget slips. */
function FloorDpr({ floor }: { floor: number }) {
  const current = useThree((state) => state.performance.current);
  const initialDpr = useThree((state) => state.viewport.initialDpr);
  const setDpr = useThree((state) => state.setDpr);
  useEffect(() => {
    setDpr(Math.min(initialDpr, Math.max(floor, current * initialDpr)));
  }, [current, floor, initialDpr, setDpr]);
  return null;
}

export function ButterflyScene({
  pointerRef,
  visible,
  awake,
  wingRig = "current",
}: HeroSceneProps & { wingRig?: WingRigId }) {
  void pointerRef;
  const desktop = window.innerWidth >= 1000;
  // Phones cap at 1.5 so DPR3 does not render a 2x buffer. Desktop may use 2x
  // and MSAA; FloorDpr keeps it from falling through 1.5 into a stair-stepped 1x.
  const pixelRatio = Math.min(window.devicePixelRatio || 1, desktop ? 2 : 1.5);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <Canvas
        dpr={[1, pixelRatio]}
        frameloop={visible && awake ? "always" : "demand"}
        style={{ display: "block", width: "100%", height: "100%" }}
        gl={{
          antialias: desktop,
          alpha: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.NoToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <Suspense fallback={null}>
          {desktop ? <FloorDpr floor={1.5} /> : null}
          <directionalLight position={[0.15, 0.45, 5]} intensity={Math.PI * 1.28} />
          <directionalLight position={[-2.6, 0.2, -3.6]} intensity={0.45} color={BRAND} />
          <ExtrudedButterfly wingRig={wingRig} />
        </Suspense>
      </Canvas>
    </div>
  );
}
