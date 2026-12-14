"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import * as THREE from "three";
import type { HeroSceneProps } from "@/components/hero/types";

const BUTTERFLY_SRC = "/brand/dent-art-butterfly.svg";
/** Brand green from the delivered SVG fill. */
const BRAND = "#86C30E";

const CAMERA_Z = 3.35;
const CAMERA_FOV = 32;
const VIEW_HALF = CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
const EXTRUDE_DEPTH = 64;
/** viewBox midpoint. Wings sit on either side; the antennae sit near it. */
const BODY_X = 854;

type WingSide = "left" | "right" | "body";

interface WingPivot {
  pivot: THREE.Group;
  side: "left" | "right";
}

function sideFor(box: THREE.Box3): WingSide {
  const width = box.max.x - box.min.x;
  const height = box.max.y - box.min.y;
  if (width < 420 && height < 420) {
    return "body";
  }
  const center = box.getCenter(new THREE.Vector3());
  return center.x < BODY_X ? "left" : "right";
}

function buildButterfly(svg: { paths: Parameters<typeof SVGLoader.createShapes>[0][] }) {
  const material = new THREE.MeshStandardMaterial({
    color: BRAND,
    emissive: new THREE.Color(BRAND),
    // Lit standard materials render darker than the flat PNG. Emissive lifts
    // the wings back to #86C30E without blowing out the bevel.
    emissiveIntensity: 0.45,
    roughness: 0.55,
    metalness: 0,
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

      const side = sideFor(box);
      const mesh = new THREE.Mesh(geometry, material);

      if (side === "body") {
        mesh.position.z = -EXTRUDE_DEPTH / 2;
        model.add(mesh);
        continue;
      }

      const hingeX = side === "left" ? box.max.x : box.min.x;
      const hingeY = (box.min.y + box.max.y) / 2;
      geometry.translate(-hingeX, -hingeY, -EXTRUDE_DEPTH / 2);
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, hingeY, 0);
      pivot.add(mesh);
      model.add(pivot);
      wings.push({ pivot, side });
    }
  }

  // SVG y grows downward.
  model.scale.y = -1;

  const fitted = new THREE.Group();
  fitted.add(model);
  const bounds = new THREE.Box3().setFromObject(fitted);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  const size = bounds.getSize(new THREE.Vector3());
  // 1.74 puts the longer axis at 87% of the view, inside the static PNG's
  // 6% transparent margin. The flight clamp still uses the flyer's box,
  // so the wings stay inside the circle.
  fitted.scale.setScalar((VIEW_HALF * 1.74) / Math.max(size.x, size.y, 0.001));

  return { object: fitted, wings };
}

function ExtrudedButterfly({
  pointerRef,
}: Pick<HeroSceneProps, "pointerRef">) {
  const svg = useLoader(SVGLoader, BUTTERFLY_SRC);
  const built = useMemo(() => buildButterfly(svg), [svg]);
  const floatRef = useRef<THREE.Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const t = elapsed.current;
    const flap = Math.sin(t * 2.4) * 0.28;
    for (const wing of built.wings) {
      wing.pivot.rotation.y = wing.side === "left" ? flap : -flap;
    }
    const float = floatRef.current;
    if (!float) {
      return;
    }
    // The reserved circle owns the flight path. This group only flaps the wings.
    void pointerRef;
    float.position.set(0, 0, 0);
    float.rotation.set(0, 0, 0);
  });

  return (
    <group ref={floatRef}>
      <primitive object={built.object} />
    </group>
  );
}

export function ButterflyScene({ pointerRef, visible, awake }: HeroSceneProps) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={visible && awake ? "always" : "demand"}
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
        <ambientLight intensity={0.92} />
        <directionalLight position={[1.6, 2.4, 4]} intensity={0.85} />
        <directionalLight position={[-2, -0.5, 2]} intensity={0.28} />
        <AdaptiveDpr pixelated={false} />
        <Suspense fallback={null}>
          <ExtrudedButterfly pointerRef={pointerRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
