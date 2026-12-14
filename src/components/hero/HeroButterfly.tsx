"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ButterflyFallback } from "@/components/hero/ButterflyFallback";
import { WebGLBoundary } from "@/components/hero/WebGLBoundary";
import { useHero3DEnabled } from "@/hooks/useHero3DEnabled";
import type { HeroSceneProps } from "@/components/hero/types";
import { cn } from "@/lib/utils";

const ButterflyScene = dynamic(
  () => import("@/components/hero/ButterflyScene").then((module) => module.ButterflyScene),
  { ssr: false, loading: () => <ButterflyFallback /> },
);

export interface HeroButterflyProps extends HeroSceneProps {
  className?: string;
}

export function HeroButterfly({ className, ...sceneProps }: HeroButterflyProps) {
  const mode = useHero3DEnabled();
  const [idle, setIdle] = useState(false);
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

  return (
    <div
      className={cn("pointer-events-none relative h-full w-full", className)}
      data-hero-3d={showCanvas ? "webgl" : "fallback"}
      aria-hidden="true"
    >
      {showCanvas ? (
        <WebGLBoundary fallback={<ButterflyFallback />}>
          <ButterflyScene {...sceneProps} />
        </WebGLBoundary>
      ) : (
        <ButterflyFallback />
      )}
    </div>
  );
}
