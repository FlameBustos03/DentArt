"use client";

import Image from "next/image";
import { brandButterflyFlat } from "@/lib/brandAssets";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

export interface ButterflyFallbackProps {
  className?: string;
}

/** Static brand butterfly. Used while WebGL starts and when motion is reduced. */
export function ButterflyFallback({ className }: ButterflyFallbackProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      className={cn("pointer-events-none relative h-full w-full", className)}
      aria-hidden="true"
    >
      <Image
        src={brandButterflyFlat}
        alt=""
        fill
        loading="lazy"
        className={cn("object-contain", !reducedMotion && "butterfly-flap")}
        sizes="340px"
      />
    </div>
  );
}
