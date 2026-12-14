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
/** Long axis as a fraction of the view height. Leaves room to fly inside the circle. */
const TARGET_SPAN = 0.92;
const MAX_BANK = (30 * Math.PI) / 180;
const MAX_HEADING = (35 * Math.PI) / 180;

/**
 * How far the center may travel so the bounding sphere still fits when the
 * body banks and yaws. Uses the sphere, not the box: a box grows on the
 * diagonal as soon as it turns, and that is what clipped the canvas before.
 */
export function frameFlight(sphereRadius: number, cssWidth: number) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const nearShift = sphereRadius * Math.sin(MAX_BANK);
  const headingGrow = sphereRadius * (1 - Math.cos(MAX_HEADING)) * 0.5;
  const margin = cssWidth > 0 ? (8 / (cssWidth / 2)) * VIEW_HALF : sphereRadius * 0.08;
  const inflated = sphereRadius + headingGrow + sphereRadius * 0.1 + margin;
  const viewAtNear = (CAMERA_Z - nearShift) * tanHalf;
  return {
    maxCenter: Math.max(0, viewAtNear - inflated),
    inflated,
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
    const t = fromHinge ? Math.hypot(pos.getX(i), pos.getY(i)) / maxD : 0.2;
    if (t < 0.55) color.copy(root).lerp(mid, t / 0.55);
    else color.copy(mid).lerp(tip, (t - 0.55) / 0.45);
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
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    emissive: new THREE.Color(BRAND),
    emissiveIntensity: 0.12,
    roughness: 0.45,
    metalness: 0,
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
  fitted.scale.setScalar((VIEW_HALF * TARGET_SPAN) / Math.max(size.x, size.y, 0.001));
  return { object: fitted, wings, radius: sphereRadius(fitted) };
}

function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const fill = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  fill.addColorStop(0, "rgba(0, 0, 0, 0.55)");
  fill.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 128, 128);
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
  const fit = frameFlight(built.radius, size.width);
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
    const bob = flap.current.bob * built.radius * 0.07;
    butterfly.position.y = bob;
    butterfly.rotation.order = "YZX";
    butterfly.rotation.y = clock.bank;
    butterfly.rotation.z = clock.heading;
    const disc = shadow.current;
    if (disc) {
      const scale = built.radius * 0.85 * (1 - flap.current.bob * 0.35);
      disc.scale.set(scale, scale, 1);
    }

    const host = gl.domElement.parentElement;
    if (host) {
      host.dataset.heading = ((clock.heading * 180) / Math.PI).toFixed(2);
      host.dataset.bank = ((clock.bank * 180) / Math.PI).toFixed(2);
    }
  });

  return (
    <group ref={flight}>
      {shadowMap ? (
        <mesh ref={shadow} position={[0, -built.radius * 0.2, -0.35]} renderOrder={-1}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial map={shadowMap} transparent depthWrite={false} />
        </mesh>
      ) : null}
      <group ref={body}>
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
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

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
        <ambientLight intensity={0.28} />
        <directionalLight position={[2.4, 3.2, 4.5]} intensity={1.85} />
        <directionalLight position={[-1.2, 0.4, -3.5]} intensity={1.15} color={TIP} />
        <Suspense fallback={null}>
          <ExtrudedButterfly wingRig={wingRig} />
        </Suspense>
      </Canvas>
    </div>
  );
}
