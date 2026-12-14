"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ButterflyFallback } from "@/components/hero/ButterflyFallback";
import { WebGLBoundary } from "@/components/hero/WebGLBoundary";
import { useHero3DEnabled } from "@/hooks/useHero3DEnabled";
import type { HeroSceneProps } from "@/components/hero/types";
import type { WingRigId } from "@/components/hero/wingRig";
import { cn } from "@/lib/utils";

const ButterflyScene = dynamic(
  () => import("@/components/hero/ButterflyScene").then((module) => module.ButterflyScene),
  { ssr: false, loading: () => <ButterflyFallback /> },
);

const FADE_MS = 200;

export interface HeroButterflyProps extends HeroSceneProps {
  className?: string;
  wingRig?: WingRigId;
}

export function HeroButterfly({ className, wingRig, ...sceneProps }: HeroButterflyProps) {
  const mode = useHero3DEnabled();
  const [idle, setIdle] = useState(false);
  const [fadeIn, setFadeIn] = useState(false);
  const [holdFallback, setHoldFallback] = useState(true);
  const showCanvas = mode === "webgl" && idle;

  useEffect(() => {
    const start = () => setIdle(true);
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      const id = idleWindow.requestIdleCallback(start, { timeout: 1500 });
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(start, 200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!showCanvas) {
      setFadeIn(false);
      setHoldFallback(true);
      return;
    }
    const frame = window.requestAnimationFrame(() => setFadeIn(true));
    const hide = window.setTimeout(() => setHoldFallback(false), FADE_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hide);
    };
  }, [showCanvas]);

  const fade = { transition: `opacity ${FADE_MS}ms linear` };

  return (
    <div
      className={cn("pointer-events-none relative h-full w-full", className)}
      data-hero-3d={showCanvas ? "webgl" : "fallback"}
    >
      {showCanvas ? (
        <div className="absolute inset-0" style={{ ...fade, opacity: fadeIn ? 1 : 0 }}>
          <WebGLBoundary fallback={<ButterflyFallback />}>
            <ButterflyScene {...sceneProps} wingRig={wingRig} />
          </WebGLBoundary>
        </div>
      ) : null}
      {holdFallback ? (
        <div
          className="absolute inset-0"
          style={{ ...fade, opacity: showCanvas && fadeIn ? 0 : 1 }}
        >
          <ButterflyFallback />
        </div>
      ) : null}
    </div>
  );
}
