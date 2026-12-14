"use client";

import { Suspense, useMemo, useRef } from "react";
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
  const material = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    vertexColors: true,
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
  const motion = useRef({ time: 0, elapsed: 0, heading: 0, bank: 0 });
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

    const host = gl.domElement.parentElement;
    if (host && (clock.elapsed === dt || Math.floor(clock.elapsed * 8) !== Math.floor((clock.elapsed - dt) * 8))) {
      host.dataset.heading = String(Math.round((clock.heading * 180) / Math.PI));
      host.dataset.bank = String(Math.round((clock.bank * 180) / Math.PI));
    }
  });

  return (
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
  );
}

export function ButterflyScene({
  pointerRef,
  visible,
  awake,
  wingRig = "current",
}: HeroSceneProps & { wingRig?: WingRigId }) {
  void pointerRef;
  const dprCap = window.innerWidth >= 1000 ? 1.5 : 2;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, dprCap);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <Canvas
        dpr={[1, pixelRatio]}
        frameloop={visible && awake ? "always" : "demand"}
        style={{ display: "block", width: "100%", height: "100%" }}
        gl={{
          antialias: true,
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
          <ExtrudedButterfly wingRig={wingRig} />
        </Suspense>
      </Canvas>
    </div>
  );
}
